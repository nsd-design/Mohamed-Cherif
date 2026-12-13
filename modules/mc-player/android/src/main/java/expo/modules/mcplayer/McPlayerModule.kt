package expo.modules.mcplayer

import android.content.ComponentName
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Base64
import androidx.core.os.bundleOf
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.HttpDataSource
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import com.google.common.util.concurrent.ListenableFuture
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class OptionsChargement : Record {
  @Field var prayerId: String = ""
  @Field var manifestUri: String = ""
  @Field var titre: String = ""
  @Field var artiste: String = ""
  @Field var artworkUri: String? = null
  @Field var positionSec: Double = 0.0
  @Field var vitesse: Double = 1.0
}

@UnstableApi
class McPlayerModule : Module() {
  private val principal = Handler(Looper.getMainLooper())
  private var controleur: ListenableFuture<MediaController>? = null
  private var tic: Runnable? = null

  private val contexte get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val ecouteur = object : Player.Listener {
    override fun onPlaybackStateChanged(playbackState: Int) = emettreEtat()
    override fun onIsPlayingChanged(isPlaying: Boolean) {
      emettreEtat()
      if (isPlaying) demarrerTic() else arreterTic()
    }
    override fun onPlayerError(error: PlaybackException) {
      sendEvent("onEtat", bundleOf("statut" to "erreur", "erreur" to codeErreur(error)))
    }
  }

  override fun definition() = ModuleDefinition {
    Name("McPlayer")
    Events("onEtat", "onProgression", "onCleRequise")

    OnCreate {
      McKeyStore.surCleRequise = { prayerId, keyId ->
        sendEvent("onCleRequise", bundleOf("prayerId" to prayerId, "keyId" to keyId))
      }
    }

    OnDestroy {
      McKeyStore.surCleRequise = null
      principal.post {
        arreterTic()
        McPlayerHolder.existant()?.removeListener(ecouteur)
        controleur?.let { MediaController.releaseFuture(it) }
        controleur = null
      }
    }

    Function("fournirCle") { prayerId: String, keyId: String, cleBase64: String ->
      val cle = Base64.decode(cleBase64, Base64.NO_WRAP)
      try {
        McKeyStore.fournir(prayerId, keyId, cle)
      } finally {
        cle.fill(0)
      }
    }

    Function("effacerCles") { McKeyStore.effacer() }

    AsyncFunction("charger") { options: OptionsChargement, promise: Promise ->
      val lecteur = McPlayerHolder.obtenir(contexte)
      lecteur.removeListener(ecouteur)
      lecteur.addListener(ecouteur)
      connecterSession()
      val metadonnees = MediaMetadata.Builder()
        .setTitle(options.titre)
        .setArtist(options.artiste)
        .apply { options.artworkUri?.let { setArtworkUri(Uri.parse(it)) } }
        .build()
      val element = MediaItem.Builder()
        .setMediaId(options.prayerId)
        .setUri(options.manifestUri)
        .setMimeType(MimeTypes.APPLICATION_M3U8)
        .setMediaMetadata(metadonnees)
        .build()
      lecteur.setMediaItem(element, (options.positionSec * 1000).toLong().coerceAtLeast(0))
      lecteur.playbackParameters = PlaybackParameters(options.vitesse.toFloat())
      lecteur.prepare()
      lecteur.play()
      promise.resolve(null)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("lire") { McPlayerHolder.existant()?.play(); Unit }.runOnQueue(Queues.MAIN)
    AsyncFunction("pause") { McPlayerHolder.existant()?.pause(); emettreProgression(); Unit }.runOnQueue(Queues.MAIN)

    AsyncFunction("allerA") { positionSec: Double ->
      McPlayerHolder.existant()?.seekTo((positionSec * 1000).toLong().coerceAtLeast(0))
      emettreProgression()
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("sauter") { deltaSec: Double ->
      McPlayerHolder.existant()?.let { p ->
        val duree = if (p.duration > 0) p.duration else Long.MAX_VALUE
        p.seekTo((p.currentPosition + (deltaSec * 1000).toLong()).coerceIn(0, duree))
      }
      emettreProgression()
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("definirVitesse") { vitesse: Double ->
      McPlayerHolder.existant()?.playbackParameters = PlaybackParameters(vitesse.toFloat())
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("arreter") {
      arreterTic()
      McPlayerHolder.existant()?.let {
        it.stop()
        it.clearMediaItems()
      }
      McKeyStore.effacer()
      controleur?.let { MediaController.releaseFuture(it) }
      controleur = null
      sendEvent("onEtat", bundleOf("statut" to "inactif"))
    }.runOnQueue(Queues.MAIN)
  }

  /** Se connecter au service lie la session média : notification et lecture en arrière-plan. */
  private fun connecterSession() {
    if (controleur != null) return
    val jeton = SessionToken(contexte, ComponentName(contexte, McPlaybackService::class.java))
    controleur = MediaController.Builder(contexte, jeton).buildAsync()
  }

  private fun emettreEtat() {
    val p = McPlayerHolder.existant() ?: return
    val statut = when {
      p.playerError != null -> return
      p.playbackState == Player.STATE_BUFFERING -> "chargement"
      p.playbackState == Player.STATE_ENDED -> "fin"
      p.playbackState == Player.STATE_IDLE -> "inactif"
      p.isPlaying -> "lecture"
      else -> "pause"
    }
    sendEvent("onEtat", bundleOf("statut" to statut))
    emettreProgression()
  }

  private fun emettreProgression() {
    val p = McPlayerHolder.existant() ?: return
    val duree = if (p.duration > 0) p.duration / 1000.0 else 0.0
    sendEvent("onProgression", bundleOf("positionSec" to p.currentPosition / 1000.0, "dureeSec" to duree))
  }

  private fun demarrerTic() {
    arreterTic()
    val r = object : Runnable {
      override fun run() {
        emettreProgression()
        principal.postDelayed(this, 1000)
      }
    }
    tic = r
    principal.postDelayed(r, 1000)
  }

  private fun arreterTic() {
    tic?.let { principal.removeCallbacks(it) }
    tic = null
  }

  private fun codeErreur(e: PlaybackException): String {
    var cause: Throwable? = e
    while (cause != null) {
      if (cause is CleIndisponibleException) return "cle-indisponible"
      if (cause is HttpDataSource.InvalidResponseCodeException && cause.responseCode == 403) return "forbidden"
      cause = cause.cause
    }
    return when (e.errorCode) {
      PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_FAILED,
      PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_TIMEOUT -> "reseau"
      else -> "lecture"
    }
  }
}
