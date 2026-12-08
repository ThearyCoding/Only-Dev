package pl.hasoft.better_player

import android.app.Activity
import android.view.WindowManager
import io.flutter.embedding.engine.plugins.FlutterPlugin
import io.flutter.embedding.engine.plugins.FlutterPlugin.FlutterPluginBinding
import io.flutter.embedding.engine.plugins.activity.ActivityAware
import io.flutter.embedding.engine.plugins.activity.ActivityPluginBinding
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel
import io.flutter.plugin.common.MethodChannel.MethodCallHandler
import io.flutter.plugin.common.MethodChannel.Result
import io.flutter.view.TextureRegistry
import pl.hasoft.better_player.BetterPlayerCache.releaseCache

class BetterPlayerPlugin : FlutterPlugin, ActivityAware, MethodCallHandler {
    private var activity: Activity? = null
    private var channel: MethodChannel? = null
    private var engineTextureRegistry: TextureRegistry? = null

    override fun onAttachedToEngine(binding: FlutterPluginBinding) {
        // Only Dev patch: the registry is a static shared by every engine.
        // Upstream let the LAST engine win, so a headless engine started after
        // the UI one (firebase_messaging's background isolate, WorkManager...)
        // took it over: every video then rendered into a texture of that
        // invisible engine and stayed black (audio and clock still ran).
        // Keep the first engine's registry here; the engine that owns the
        // Activity claims it in onAttachedToActivity.
        engineTextureRegistry = binding.textureRegistry
        if (BetterPlayerApi.textureRegistry == null) {
            BetterPlayerApi.textureRegistry = binding.textureRegistry
        }
        channel = MethodChannel(binding.binaryMessenger, "better_player_android")
        channel?.setMethodCallHandler(this)
    }

    override fun onDetachedFromEngine(binding: FlutterPluginBinding) {
        if (BetterPlayerApi.textureRegistry === binding.textureRegistry) {
            BetterPlayerApi.textureRegistry = null
        }
        engineTextureRegistry = null
        channel?.setMethodCallHandler(null)
        channel = null
        BetterPlayerApi.disposePlayers(binding.textureRegistry)
        releaseCache()
    }

    override fun onAttachedToActivity(binding: ActivityPluginBinding) {
        activity = binding.activity
        BetterPlayerApi.activity = binding.activity
        claimTextureRegistry()
    }

    /** The engine showing the Activity is the one whose textures are visible. */
    private fun claimTextureRegistry() {
        engineTextureRegistry?.let { BetterPlayerApi.textureRegistry = it }
    }

    override fun onDetachedFromActivityForConfigChanges() {
        activity = null
        BetterPlayerApi.activity = null
    }

    override fun onReattachedToActivityForConfigChanges(binding: ActivityPluginBinding) {
        activity = binding.activity
        BetterPlayerApi.activity = binding.activity
        claimTextureRegistry()
    }

    override fun onDetachedFromActivity() {
        activity = null
        BetterPlayerApi.activity = null
    }

    override fun onMethodCall(call: MethodCall, result: Result) {
        when (call.method) {
            "setScreenCaptureProtection" -> {
                val enabled = call.argument<Boolean>("enabled") ?: false
                BetterPlayerApi.setScreenCaptureProtection(enabled)
                result.success(null)
            }
            else -> result.notImplemented()
        }
    }

    companion object {
        private const val TAG = "BetterPlayerPlugin"
        const val URL_PARAMETER = "url"
        const val FILE_PATH_PARAMETER = "filePath"
        const val PRE_CACHE_SIZE_PARAMETER = "preCacheSize"
        const val MAX_CACHE_SIZE_PARAMETER = "maxCacheSize"
        const val MAX_CACHE_FILE_SIZE_PARAMETER = "maxCacheFileSize"
        const val CACHE_KEY_PARAMETER = "cacheKey"
        const val HEADER_PARAMETER = "header_"
    }
}
