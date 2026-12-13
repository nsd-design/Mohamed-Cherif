package expo.modules.mcplayer

import android.net.Uri
import androidx.media3.common.C
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.BaseDataSource
import androidx.media3.datasource.DataSource
import androidx.media3.datasource.DataSourceException
import androidx.media3.datasource.DataSpec
import androidx.media3.datasource.TransferListener
import androidx.media3.common.PlaybackException
import java.io.IOException

/** Levée quand la clé n'a pas été fournie à temps par le JS. */
class CleIndisponibleException : IOException("cle-indisponible")

/**
 * DataSource composite :
 *  - `mckey://{prayerId}/{keyId}` → 16 octets servis depuis [McKeyStore] (jamais de requête réseau) ;
 *  - tout le reste (URL signées http(s), `file://` hors ligne) → DataSource par défaut, SANS en-tête
 *    d'authentification : la signature de l'URL porte l'autorisation.
 */
@UnstableApi
class McKeyDataSource(private val amont: DataSource) : BaseDataSource(false) {
  private var cle: ByteArray? = null
  private var lecture = 0
  private var uri: Uri? = null
  private var surAmont = false

  override fun open(dataSpec: DataSpec): Long {
    uri = dataSpec.uri
    if (dataSpec.uri.scheme == SCHEMA) {
      transferInitializing(dataSpec)
      val prayerId = dataSpec.uri.host ?: throw DataSourceException(PlaybackException.ERROR_CODE_IO_UNSPECIFIED)
      val keyId = dataSpec.uri.pathSegments.singleOrNull() ?: throw DataSourceException(PlaybackException.ERROR_CODE_IO_UNSPECIFIED)
      cle = McKeyStore.obtenir(prayerId, keyId, ATTENTE_CLE_MS) ?: throw CleIndisponibleException()
      lecture = dataSpec.position.toInt()
      transferStarted(dataSpec)
      return (16 - lecture).toLong()
    }
    surAmont = true
    return amont.open(dataSpec)
  }

  override fun read(buffer: ByteArray, offset: Int, length: Int): Int {
    if (surAmont) return amont.read(buffer, offset, length)
    val octets = cle ?: return C.RESULT_END_OF_INPUT
    if (lecture >= octets.size) return C.RESULT_END_OF_INPUT
    val n = minOf(length, octets.size - lecture)
    System.arraycopy(octets, lecture, buffer, offset, n)
    lecture += n
    bytesTransferred(n)
    return n
  }

  override fun getUri(): Uri? = uri

  override fun close() {
    if (surAmont) {
      surAmont = false
      amont.close()
    } else if (cle != null) {
      cle?.fill(0)
      cle = null
      transferEnded()
    }
    uri = null
  }

  override fun addTransferListener(transferListener: TransferListener) {
    super.addTransferListener(transferListener)
    amont.addTransferListener(transferListener)
  }

  class Factory(private val amont: DataSource.Factory) : DataSource.Factory {
    override fun createDataSource(): DataSource = McKeyDataSource(amont.createDataSource())
  }

  companion object {
    const val SCHEMA = "mckey"
    const val ATTENTE_CLE_MS = 10_000L
  }
}
