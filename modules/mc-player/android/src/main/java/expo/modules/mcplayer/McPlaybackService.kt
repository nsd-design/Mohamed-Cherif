package expo.modules.mcplayer

import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.session.CommandButton
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import com.google.common.collect.ImmutableList

/**
 * Service de lecture : notification + écran verrouillé + arrière-plan.
 * Contrôles : lecture/pause, ±15 s, barre de progression. Pas de piste précédente/suivante,
 * ni aléatoire ni répétition (ce sont des prêches).
 */
@UnstableApi
class McPlaybackService : MediaSessionService() {
  private var session: MediaSession? = null

  private val boutons: ImmutableList<CommandButton> = ImmutableList.of(
    CommandButton.Builder(CommandButton.ICON_SKIP_BACK_15)
      .setPlayerCommand(Player.COMMAND_SEEK_BACK)
      .setDisplayName("-15 s")
      .build(),
    CommandButton.Builder(CommandButton.ICON_SKIP_FORWARD_15)
      .setPlayerCommand(Player.COMMAND_SEEK_FORWARD)
      .setDisplayName("+15 s")
      .build(),
  )

  override fun onCreate() {
    super.onCreate()
    val lecteur = McPlayerHolder.obtenir(this)
    session = MediaSession.Builder(this, lecteur)
      .setId("mc-player")
      .setCallback(object : MediaSession.Callback {
        override fun onConnect(session: MediaSession, controller: MediaSession.ControllerInfo): MediaSession.ConnectionResult {
          val commandes = MediaSession.ConnectionResult.DEFAULT_PLAYER_COMMANDS.buildUpon()
            .remove(Player.COMMAND_SEEK_TO_PREVIOUS)
            .remove(Player.COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM)
            .remove(Player.COMMAND_SEEK_TO_NEXT)
            .remove(Player.COMMAND_SEEK_TO_NEXT_MEDIA_ITEM)
            .remove(Player.COMMAND_SET_SHUFFLE_MODE)
            .remove(Player.COMMAND_SET_REPEAT_MODE)
            .build()
          return MediaSession.ConnectionResult.AcceptedResultBuilder(session)
            .setAvailablePlayerCommands(commandes)
            .setCustomLayout(boutons)
            .build()
        }
      })
      .build()
  }

  override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? = session

  override fun onTaskRemoved(rootIntent: android.content.Intent?) {
    val lecteur = session?.player
    if (lecteur == null || !lecteur.playWhenReady || lecteur.mediaItemCount == 0) {
      stopSelf()
    }
  }

  override fun onDestroy() {
    session?.run {
      release()
    }
    session = null
    McPlayerHolder.liberer()
    super.onDestroy()
  }
}
