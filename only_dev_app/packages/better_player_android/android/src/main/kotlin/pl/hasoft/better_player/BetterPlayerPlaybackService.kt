package pl.hasoft.better_player

import android.app.Notification
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.annotation.Keep

/**
 * Only Dev patch: a foreground service of type `mediaPlayback` that holds the
 * player's media notification while it plays.
 *
 * Upstream only posts the notification, so once the app is in the background
 * Android can freeze or kill the process and stop the audio. The service runs
 * while playback is ongoing. When playback pauses it leaves the foreground but
 * keeps the notification, so the user can resume from it.
 */
@Keep
class BetterPlayerPlaybackService : Service() {

    override fun onCreate() {
        super.onCreate()
        instance = this
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val notification = pendingNotification
        if (notification == null) {
            stopSelf()
            return START_NOT_STICKY
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(
                    pendingNotificationId,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                )
            } else {
                startForeground(pendingNotificationId, notification)
            }
        } catch (e: Exception) {
            Log.w(TAG, "startForeground failed: ${e.message}")
            stopSelf()
        }
        return START_NOT_STICKY
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        // The user swiped the app away: stop holding the process alive.
        leaveForeground(removeNotification = true)
        super.onTaskRemoved(rootIntent)
    }

    override fun onDestroy() {
        if (instance === this) instance = null
        super.onDestroy()
    }

    private fun leaveForeground(removeNotification: Boolean) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(
                if (removeNotification) STOP_FOREGROUND_REMOVE else STOP_FOREGROUND_DETACH
            )
        } else {
            @Suppress("DEPRECATION")
            stopForeground(removeNotification)
        }
        stopSelf()
    }

    companion object {
        private const val TAG = "BetterPlayerService"

        @Volatile
        private var instance: BetterPlayerPlaybackService? = null

        @Volatile
        private var pendingNotification: Notification? = null

        @Volatile
        private var pendingNotificationId = 0

        @Volatile
        private var owner: Any? = null

        /** Starts (or refreshes) the foreground service with [notification]. */
        fun start(context: Context, owner: Any, notificationId: Int, notification: Notification) {
            this.owner = owner
            pendingNotificationId = notificationId
            pendingNotification = notification
            val intent = Intent(context, BetterPlayerPlaybackService::class.java)
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            } catch (e: Exception) {
                // Android 12+ refuses to start a foreground service from the
                // background in some cases. Playback still works, it is only
                // less protected from being stopped by the system.
                Log.w(TAG, "Could not start playback service: ${e.message}")
            }
        }

        /**
         * Leaves the foreground. Keeps the notification unless
         * [removeNotification] is true. Ignored if [owner] did not start it.
         */
        fun stop(owner: Any, removeNotification: Boolean) {
            if (this.owner !== owner) return
            if (removeNotification) {
                this.owner = null
                pendingNotification = null
            }
            instance?.leaveForeground(removeNotification)
        }
    }
}
