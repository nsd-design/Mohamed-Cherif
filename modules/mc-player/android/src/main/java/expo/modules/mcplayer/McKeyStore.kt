package expo.modules.mcplayer

import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit
import java.util.concurrent.locks.ReentrantLock
import kotlin.concurrent.withLock

/**
 * Clés AES-128 en MÉMOIRE uniquement (jamais écrites sur disque, jamais journalisées).
 * Le cache hors ligne chiffré par l'appareil est géré côté JS (expo-secure-store) :
 * ici on ne garde que la clé de la session de lecture en cours.
 */
object McKeyStore {
  private val cles = ConcurrentHashMap<String, ByteArray>()
  private val verrou = ReentrantLock()
  private val disponible = verrou.newCondition()

  /** Appelé quand une clé manque : le module émet `onCleRequise` vers le JS. */
  @Volatile var surCleRequise: ((prayerId: String, keyId: String) -> Unit)? = null

  private fun id(prayerId: String, keyId: String) = "$prayerId/$keyId"

  fun fournir(prayerId: String, keyId: String, cle: ByteArray) {
    require(cle.size == 16) { "Clé AES-128 invalide" }
    verrou.withLock {
      cles[id(prayerId, keyId)] = cle
      disponible.signalAll()
    }
  }

  /** Renvoie la clé, en la réclamant au JS et en attendant au plus [attenteMs] si besoin. */
  fun obtenir(prayerId: String, keyId: String, attenteMs: Long): ByteArray? {
    cles[id(prayerId, keyId)]?.let { return it.copyOf() }
    surCleRequise?.invoke(prayerId, keyId)
    val limite = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(attenteMs)
    verrou.withLock {
      while (true) {
        cles[id(prayerId, keyId)]?.let { return it.copyOf() }
        val restant = limite - System.nanoTime()
        if (restant <= 0) return null
        disponible.awaitNanos(restant)
      }
    }
  }

  fun effacer() {
    verrou.withLock {
      cles.values.forEach { it.fill(0) }
      cles.clear()
    }
  }
}
