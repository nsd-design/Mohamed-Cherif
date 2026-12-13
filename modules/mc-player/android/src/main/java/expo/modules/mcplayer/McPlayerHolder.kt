package expo.modules.mcplayer

import android.content.Context
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.hls.HlsMediaSource

/** Lecteur unique partagé entre le module Expo et le service de session média. */
@UnstableApi
object McPlayerHolder {
  const val SAUT_MS = 15_000L

  @Volatile private var lecteur: ExoPlayer? = null

  /** À appeler sur le thread principal. */
  fun obtenir(context: Context): ExoPlayer {
    lecteur?.let { return it }
    val http = DefaultHttpDataSource.Factory()
      .setAllowCrossProtocolRedirects(true)
      .setConnectTimeoutMs(15_000)
      .setReadTimeoutMs(20_000)
    val sources = McKeyDataSource.Factory(DefaultDataSource.Factory(context.applicationContext, http))
    val nouveau = ExoPlayer.Builder(context.applicationContext)
      .setMediaSourceFactory(HlsMediaSource.Factory(sources).setAllowChunklessPreparation(true))
      .setAudioAttributes(
        AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_SPEECH).build(),
        true,
      )
      .setHandleAudioBecomingNoisy(true)
      .setWakeMode(C.WAKE_MODE_NETWORK)
      .setSeekBackIncrementMs(SAUT_MS)
      .setSeekForwardIncrementMs(SAUT_MS)
      .build()
    lecteur = nouveau
    return nouveau
  }

  fun existant(): ExoPlayer? = lecteur

  fun liberer() {
    lecteur?.release()
    lecteur = null
    McKeyStore.effacer()
  }
}
