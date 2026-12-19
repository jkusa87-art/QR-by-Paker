package io.github.jkusa87art.qr

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.core.content.FileProvider
import androidx.webkit.WebViewAssetLoader
import java.io.File
import java.util.Locale
import org.json.JSONObject

/** QR by Paker — zeskanuje i zrobi każdy kod. Interfejs to wspólny kod z folderu shared/ (WebView). */
class MainActivity : Activity() {

    private lateinit var web: WebView
    private lateinit var assistantSpeech: AssistantSpeech
    private var foreground = false
    // napisy w języku wybranym w interfejsie (do tego czasu: systemowym)
    private var texts: Context? = null
    private var pendingPerm: PermissionRequest? = null
    private var fileCb: ValueCallback<Array<Uri>>? = null

    private companion object {
        const val REQ_CAM = 11
        const val REQ_FILE = 12
        const val REQ_ASSISTANT_MIC = 13
        const val HOST = "appassets.androidplatform.net"
        val OK_SCHEME = Regex("^(https?|mailto|tel|sms|geo):", RegexOption.IGNORE_CASE)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.parseColor("#0F1420")
        window.navigationBarColor = Color.parseColor("#0F1420")

        web = WebView(this)
        web.setBackgroundColor(Color.parseColor("#0F1420"))
        setContentView(web)
        assistantSpeech = AssistantSpeech(this, {
            foreground && !isFinishing && !isDestroyed && web.url == "https://$HOST/assets/index.html"
        }, { id, event, value ->
            if (!isDestroyed && web.url == "https://$HOST/assets/index.html") {
                val args = listOf(id,event,value).joinToString(",") { JSONObject.quote(it) }
                web.evaluateJavascript("if(window.PakerAssistantSpeechEvent)window.PakerAssistantSpeechEvent($args);",null)
            }
        }, REQ_ASSISTANT_MIC)

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        val s = web.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.mediaPlaybackRequiresUserGesture = false
        s.allowFileAccess = false
        s.allowContentAccess = false

        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                loader.shouldInterceptRequest(request.url)

            // wszystko spoza aplikacji blokujemy (linki otwiera most openUrl)
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
                request.url.host != HOST
        }

        web.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    if (request.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) {
                        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                            request.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
                        } else {
                            pendingPerm = request
                            requestPermissions(arrayOf(Manifest.permission.CAMERA), REQ_CAM)
                        }
                    } else {
                        request.deny()
                    }
                }
            }

            override fun onShowFileChooser(
                webView: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams,
            ): Boolean {
                fileCb?.onReceiveValue(null)
                fileCb = callback
                return try {
                    startActivityForResult(params.createIntent(), REQ_FILE)
                    true
                } catch (e: Exception) {
                    fileCb = null
                    false
                }
            }
        }

        web.addJavascriptInterface(Bridge(), "PakerAndroid")
        if (savedInstanceState == null) web.loadUrl("https://$HOST/assets/index.html") else web.restoreState(savedInstanceState)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQ_CAM) {
            val r = pendingPerm
            pendingPerm = null
            if (r != null) {
                if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                    r.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
                } else {
                    r.deny()
                    toast(tr(R.string.no_camera))
                }
            }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_FILE) {
            fileCb?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
            fileCb = null
        }
    }

    override fun onResume() { super.onResume(); foreground = true }
    override fun onPause() { foreground = false; assistantSpeech.stopAll(); super.onPause() }

    override fun onDestroy() {
        assistantSpeech.stopAll()
        web.removeJavascriptInterface("PakerAndroid")
        web.destroy()
        super.onDestroy()
    }

    private fun tr(id: Int): String = (texts ?: this).getString(id)

    private fun toast(msg: String) = runOnUiThread { Toast.makeText(this, msg, Toast.LENGTH_SHORT).show() }

    private fun safeName(n: String) = n.replace(Regex("[^\\w.\\- ]"), "_").ifEmpty { "kod-qr.png" }

    private fun shareBytes(bytes: ByteArray, name: String, mime: String) {
        val dir = File(cacheDir, "share")
        dir.mkdirs()
        dir.listFiles()?.forEach { it.delete() }
        val f = File(dir, name)
        f.writeBytes(bytes)
        val uri = FileProvider.getUriForFile(this, "$packageName.files", f)
        val i = Intent(Intent.ACTION_SEND).apply {
            type = mime
            putExtra(Intent.EXTRA_STREAM, uri)
            clipData = ClipData.newRawUri(name, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        runOnUiThread { startActivity(Intent.createChooser(i, tr(R.string.share_title))) }
    }

    /** Most JS → Android (wywoływany z app.js jako window.PakerAndroid). */
    inner class Bridge {
        @JavascriptInterface
        fun assistantListen(id: String, lang: String) = runOnUiThread { assistantSpeech.listen(id,lang) }

        @JavascriptInterface
        fun assistantSpeak(id: String, lang: String, text: String) = runOnUiThread { assistantSpeech.speak(id,lang,text) }

        @JavascriptInterface
        fun assistantStop(id: String) = runOnUiThread { assistantSpeech.stop(id) }

        @JavascriptInterface
        fun saveFile(b64: String, name: String, mime: String): Boolean {
            return try {
                val bytes = Base64.decode(b64, Base64.DEFAULT)
                val safe = safeName(name)
                if (Build.VERSION.SDK_INT >= 29) {
                    val v = ContentValues().apply {
                        put(MediaStore.MediaColumns.DISPLAY_NAME, safe)
                        put(MediaStore.MediaColumns.MIME_TYPE, mime)
                        put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + if (packageName.endsWith(".assistantpilot")) "/QR by Paker AI TEST" else "/QR by Paker")
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v)
                    if (uri == null) { toast(tr(R.string.save_failed)); return false }
                    val out = contentResolver.openOutputStream(uri)
                    if (out == null) { toast(tr(R.string.save_failed)); return false }
                    out.use { it.write(bytes) }
                    toast(tr(R.string.saved))
                } else {
                    // Android 7–9: bez uprawnień do pamięci – pokazujemy menu udostępniania (można zapisać na dysku)
                    shareBytes(bytes, safe, mime)
                }
                true
            } catch (e: Exception) {
                toast(tr(R.string.save_failed))
                false
            }
        }

        @JavascriptInterface
        fun shareFile(b64: String, name: String, mime: String) {
            try {
                shareBytes(Base64.decode(b64, Base64.DEFAULT), safeName(name), mime)
            } catch (e: Exception) {
                toast(tr(R.string.share_failed))
            }
        }

        @JavascriptInterface
        fun openUrl(url: String) {
            if (!OK_SCHEME.containsMatchIn(url)) return
            runOnUiThread {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                } catch (e: ActivityNotFoundException) {
                    toast(tr(R.string.no_app))
                }
            }
        }

        @JavascriptInterface
        fun setLang(code: String) {
            val cfg = Configuration(resources.configuration)
            cfg.setLocale(Locale.forLanguageTag(code))
            texts = createConfigurationContext(cfg)
        }

        @JavascriptInterface
        fun copyText(text: String) {
            runOnUiThread {
                val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("QR by Paker", text))
            }
        }
    }
}
