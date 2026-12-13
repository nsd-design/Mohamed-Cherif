import AVFoundation
import ExpoModulesCore
import MediaPlayer

struct OptionsChargement: Record {
  @Field var prayerId: String = ""
  @Field var manifestUri: String = ""
  @Field var titre: String = ""
  @Field var artiste: String = ""
  @Field var artworkUri: String?
  @Field var positionSec: Double = 0
  @Field var vitesse: Double = 1
}

/// Clés AES-128 en MÉMOIRE uniquement (jamais écrites, jamais journalisées).
final class McKeyStore {
  static let partage = McKeyStore()
  private var cles: [String: Data] = [:]
  private let condition = NSCondition()
  var surCleRequise: ((String, String) -> Void)?

  func fournir(_ prayerId: String, _ keyId: String, _ cle: Data) {
    condition.lock()
    cles["\(prayerId)/\(keyId)"] = cle
    condition.broadcast()
    condition.unlock()
  }

  func obtenir(_ prayerId: String, _ keyId: String, attente: TimeInterval) -> Data? {
    let id = "\(prayerId)/\(keyId)"
    condition.lock()
    defer { condition.unlock() }
    if let cle = cles[id] { return cle }
    surCleRequise?(prayerId, keyId)
    let limite = Date().addingTimeInterval(attente)
    while cles[id] == nil {
      if !condition.wait(until: limite) { break }
    }
    return cles[id]
  }

  func effacer() {
    condition.lock()
    cles.removeAll()
    condition.unlock()
  }
}

/// Intercepte `mckey://{prayerId}/{keyId}` : AVPlayer ne télécharge jamais la clé, on la fournit.
final class McKeyLoader: NSObject, AVAssetResourceLoaderDelegate {
  static let schema = "mckey"
  let file = DispatchQueue(label: "mc-player.cles")

  func resourceLoader(
    _ resourceLoader: AVAssetResourceLoader,
    shouldWaitForLoadingOfRequestedResource loadingRequest: AVAssetResourceLoadingRequest
  ) -> Bool {
    guard let url = loadingRequest.request.url, url.scheme == McKeyLoader.schema,
          let prayerId = url.host, url.pathComponents.count == 2 else { return false }
    let keyId = url.pathComponents[1]
    file.async {
      guard let cle = McKeyStore.partage.obtenir(prayerId, keyId, attente: 10) else {
        loadingRequest.finishLoading(with: NSError(domain: "mc-player", code: 1, userInfo: [NSLocalizedDescriptionKey: "cle-indisponible"]))
        return
      }
      loadingRequest.contentInformationRequest?.contentType = AVStreamingKeyDeliveryContentKeyType
      loadingRequest.contentInformationRequest?.contentLength = Int64(cle.count)
      loadingRequest.contentInformationRequest?.isByteRangeAccessSupported = true
      loadingRequest.dataRequest?.respond(with: cle)
      loadingRequest.finishLoading()
    }
    return true
  }
}

public class McPlayerModule: Module {
  private var lecteur: AVPlayer?
  private let chargeurCles = McKeyLoader()
  private var observateurTemps: Any?
  private var observateurFin: NSObjectProtocol?
  private var observations: [NSKeyValueObservation] = []
  private var vitesse: Float = 1
  private var titre = ""
  private var artiste = ""

  public func definition() -> ModuleDefinition {
    Name("McPlayer")
    Events("onEtat", "onProgression", "onCleRequise")

    OnCreate {
      McKeyStore.partage.surCleRequise = { [weak self] prayerId, keyId in
        self?.sendEvent("onCleRequise", ["prayerId": prayerId, "keyId": keyId])
      }
      self.configurerCommandes()
    }

    OnDestroy {
      McKeyStore.partage.surCleRequise = nil
      self.liberer()
    }

    Function("fournirCle") { (prayerId: String, keyId: String, cleBase64: String) in
      guard let cle = Data(base64Encoded: cleBase64), cle.count == 16 else {
        throw Exception(name: "CleInvalide", description: "Clé AES-128 invalide")
      }
      McKeyStore.partage.fournir(prayerId, keyId, cle)
    }

    Function("effacerCles") { McKeyStore.partage.effacer() }

    AsyncFunction("charger") { (options: OptionsChargement) in
      guard let url = URL(string: options.manifestUri) else {
        throw Exception(name: "UrlInvalide", description: "URL de manifeste invalide")
      }
      try AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
      try AVAudioSession.sharedInstance().setActive(true)
      self.liberer()
      let asset = AVURLAsset(url: url)
      asset.resourceLoader.setDelegate(self.chargeurCles, queue: self.chargeurCles.file)
      let element = AVPlayerItem(asset: asset)
      let lecteur = AVPlayer(playerItem: element)
      lecteur.automaticallyWaitsToMinimizeStalling = true
      self.lecteur = lecteur
      self.vitesse = Float(options.vitesse)
      self.titre = options.titre
      self.artiste = options.artiste
      self.observer(lecteur, element)
      let debut = CMTime(seconds: max(0, options.positionSec), preferredTimescale: 600)
      await lecteur.seek(to: debut)
      lecteur.playImmediately(atRate: self.vitesse)
      self.majInfosLecture()
    }.runOnQueue(.main)

    AsyncFunction("lire") { self.lecteur?.playImmediately(atRate: self.vitesse); self.majInfosLecture() }.runOnQueue(.main)
    AsyncFunction("pause") { self.lecteur?.pause(); self.emettreProgression(); self.majInfosLecture() }.runOnQueue(.main)
    AsyncFunction("allerA") { (positionSec: Double) in self.aller(a: positionSec) }.runOnQueue(.main)
    AsyncFunction("sauter") { (deltaSec: Double) in
      guard let lecteur = self.lecteur else { return }
      self.aller(a: lecteur.currentTime().seconds + deltaSec)
    }.runOnQueue(.main)
    AsyncFunction("definirVitesse") { (v: Double) in
      self.vitesse = Float(v)
      if self.lecteur?.timeControlStatus == .playing { self.lecteur?.rate = self.vitesse }
      self.majInfosLecture()
    }.runOnQueue(.main)
    AsyncFunction("arreter") {
      self.liberer()
      McKeyStore.partage.effacer()
      MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
      self.sendEvent("onEtat", ["statut": "inactif"])
    }.runOnQueue(.main)
  }

  private func aller(a secondes: Double) {
    guard let lecteur = lecteur else { return }
    let duree = lecteur.currentItem?.duration.seconds ?? .infinity
    let cible = min(max(0, secondes), duree.isFinite ? duree : secondes)
    lecteur.seek(to: CMTime(seconds: cible, preferredTimescale: 600)) { _ in
      self.emettreProgression()
      self.majInfosLecture()
    }
  }

  private func observer(_ lecteur: AVPlayer, _ element: AVPlayerItem) {
    observations.append(lecteur.observe(\.timeControlStatus) { [weak self] p, _ in
      let statut: String
      switch p.timeControlStatus {
      case .playing: statut = "lecture"
      case .waitingToPlayAtSpecifiedRate: statut = "chargement"
      default: statut = "pause"
      }
      self?.sendEvent("onEtat", ["statut": statut])
    })
    observations.append(element.observe(\.status) { [weak self] item, _ in
      if item.status == .failed {
        self?.sendEvent("onEtat", ["statut": "erreur", "erreur": McPlayerModule.code(item.error)])
      }
    })
    observateurFin = NotificationCenter.default.addObserver(forName: .AVPlayerItemDidPlayToEndTime, object: element, queue: .main) { [weak self] _ in
      self?.sendEvent("onEtat", ["statut": "fin"])
    }
    observateurTemps = lecteur.addPeriodicTimeObserver(forInterval: CMTime(seconds: 1, preferredTimescale: 600), queue: .main) { [weak self] _ in
      self?.emettreProgression()
    }
  }

  private static func code(_ erreur: Error?) -> String {
    let ns = erreur as NSError?
    if ns?.localizedDescription == "cle-indisponible" { return "cle-indisponible" }
    if let sous = ns?.userInfo[NSUnderlyingErrorKey] as? NSError, sous.code == 403 || sous.code == -12660 { return "forbidden" }
    if ns?.domain == NSURLErrorDomain { return "reseau" }
    return "lecture"
  }

  private func emettreProgression() {
    guard let lecteur = lecteur else { return }
    let duree = lecteur.currentItem?.duration.seconds ?? 0
    sendEvent("onProgression", [
      "positionSec": max(0, lecteur.currentTime().seconds),
      "dureeSec": duree.isFinite ? duree : 0,
    ])
  }

  private func majInfosLecture() {
    guard let lecteur = lecteur else { return }
    let duree = lecteur.currentItem?.duration.seconds ?? 0
    MPNowPlayingInfoCenter.default().nowPlayingInfo = [
      MPMediaItemPropertyTitle: titre,
      MPMediaItemPropertyArtist: artiste,
      MPMediaItemPropertyPlaybackDuration: duree.isFinite ? duree : 0,
      MPNowPlayingInfoPropertyElapsedPlaybackTime: lecteur.currentTime().seconds,
      MPNowPlayingInfoPropertyPlaybackRate: lecteur.timeControlStatus == .playing ? vitesse : 0,
    ]
  }

  /// Écran verrouillé / centre de contrôle : lecture/pause, ±15 s, position. Pas de piste suivante.
  private func configurerCommandes() {
    let centre = MPRemoteCommandCenter.shared()
    centre.nextTrackCommand.isEnabled = false
    centre.previousTrackCommand.isEnabled = false
    centre.skipBackwardCommand.preferredIntervals = [15]
    centre.skipForwardCommand.preferredIntervals = [15]
    centre.playCommand.addTarget { [weak self] _ in
      self?.lecteur?.playImmediately(atRate: self?.vitesse ?? 1); self?.majInfosLecture(); return .success
    }
    centre.pauseCommand.addTarget { [weak self] _ in
      self?.lecteur?.pause(); self?.majInfosLecture(); return .success
    }
    centre.skipBackwardCommand.addTarget { [weak self] _ in
      guard let l = self?.lecteur else { return .noActionableNowPlayingItem }
      self?.aller(a: l.currentTime().seconds - 15); return .success
    }
    centre.skipForwardCommand.addTarget { [weak self] _ in
      guard let l = self?.lecteur else { return .noActionableNowPlayingItem }
      self?.aller(a: l.currentTime().seconds + 15); return .success
    }
    centre.changePlaybackPositionCommand.addTarget { [weak self] evt in
      guard let e = evt as? MPChangePlaybackPositionCommandEvent else { return .commandFailed }
      self?.aller(a: e.positionTime); return .success
    }
  }

  private func liberer() {
    if let o = observateurTemps { lecteur?.removeTimeObserver(o) }
    observateurTemps = nil
    observations.forEach { $0.invalidate() }
    observations.removeAll()
    if let o = observateurFin { NotificationCenter.default.removeObserver(o) }
    observateurFin = nil
    lecteur?.pause()
    lecteur = nil
  }
}
