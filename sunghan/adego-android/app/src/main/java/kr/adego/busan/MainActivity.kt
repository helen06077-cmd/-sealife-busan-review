package kr.adego.busan

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.util.Base64
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.Toast
import android.window.OnBackInvokedDispatcher
import java.io.ByteArrayInputStream
import java.io.File
import java.io.IOException

/** 앱 안에 든 화면(assets/www)을 보여 주고, 위치 권한 · 뒤로 가기 · 공유 · 바깥 링크를 휴대폰에 맞게 잇는다. */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private var cover: ImageView? = null
    private var ready = false
    private val geo = mutableListOf<Pair<String, GeolocationPermissions.Callback>>()
    private var denied = 0L
    private var inset = intArrayOf(0, 0)
    private var pick: ValueCallback<Array<Uri>>? = null   // 기록장 사진 고르기(카메라 · 앨범)를 기다리는 화면
    private var shot: Uri? = null                        // 카메라가 사진을 써 넣을 곳(cache/cam)

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(saved: Bundle?) {
        super.onCreate(saved)
        web = WebView(this)
        web.setBackgroundColor(getColor(R.color.sky))
        web.isVerticalScrollBarEnabled = false
        web.overScrollMode = View.OVER_SCROLL_NEVER
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mediaPlaybackRequiresUserGesture = false
            textZoom = 100
        }
        web.webViewClient = Client()
        web.webChromeClient = Chrome()
        web.addJavascriptInterface(Bridge(), "AdeApp")
        val root = FrameLayout(this)
        root.setBackgroundColor(getColor(R.color.sky))
        root.addView(web)
        setContentView(root)
        edgeToEdge(root)

        // 화면이 준비될 때까지 시작 그림으로 덮어 둔다(하얀 빈 화면이 깜빡이지 않게)
        cover = ImageView(this).apply {
            setBackgroundColor(getColor(R.color.sky))
            setImageResource(R.drawable.ic_fg)
            scaleType = ImageView.ScaleType.CENTER_INSIDE
            isClickable = true
        }
        root.addView(cover)
        cover?.postDelayed({ uncover() }, 15_000)
        if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT) { back() }
        }
        web.loadUrl(HOME)
    }

    /** 상태 표시줄 · 내비게이션 바 크기를 화면(CSS 변수)에 알려 주고, 자판이 뜨면 그만큼 줄인다. */
    private fun edgeToEdge(root: View) {
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            root.setOnApplyWindowInsetsListener { v, i ->
                val bar = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                val kb = i.getInsets(WindowInsets.Type.ime()).bottom
                v.setPadding(bar.left, 0, bar.right, kb)
                inset = intArrayOf(bar.top, if (kb > 0) 0 else bar.bottom)
                sendInsets()
                WindowInsets.CONSUMED
            }
        } else {
            @Suppress("DEPRECATION")
            root.fitsSystemWindows = true
        }
        if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
    }

    private fun sendInsets() {
        val d = resources.displayMetrics.density
        web.evaluateJavascript(
            "document.documentElement&&(s=>{s.setProperty('--sa-top','${inset[0] / d}px');s.setProperty('--sa-bottom','${inset[1] / d}px');dispatchEvent(new Event('resize'))})(document.documentElement.style)", null)
    }

    private fun uncover() {
        val c = cover ?: return
        cover = null
        c.animate().alpha(0f).setDuration(180).withEndAction { (c.parent as? FrameLayout)?.removeView(c) }
    }

    private fun back() {
        if (!ready) { moveTaskToBack(true); return }
        web.evaluateJavascript("window.appBack?appBack():false") { if (it != "true") moveTaskToBack(true) }
    }

    @Deprecated("안드로이드 12 이하에서만 불린다")
    override fun onBackPressed() = back()

    /** 공유할 그림을 앱 캐시에 쓰고, 다른 앱이 읽을 수 있는 주소(content://)를 돌려준다. */
    private fun cacheImage(b64: String): Uri {
        val dir = File(cacheDir, "share").apply { mkdirs() }
        dir.listFiles()?.forEach { it.delete() }
        val f = File(dir, "adego-${System.currentTimeMillis()}.png")
        f.writeBytes(Base64.decode(b64, Base64.DEFAULT))
        return Uri.parse("content://$packageName.share/${f.name}")
    }

    private inner class Bridge {
        @JavascriptInterface fun ready() { runOnUiThread { ready = true; sendInsets(); web.postDelayed({ uncover() }, 80) } }

        /** 처음 화면의 '나가시겠어요?'에서 '네' → 앱을 닫는다 */
        @JavascriptInterface fun exit() = runOnUiThread { finishAndRemoveTask() }

        /** light = 밝은 바탕이라 상태 표시줄 글자를 검게 */
        @JavascriptInterface fun bars(light: Boolean) = runOnUiThread {
            if (Build.VERSION.SDK_INT >= 30) {
                val s = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                val n = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                window.insetsController?.setSystemBarsAppearance((if (light) s else 0) or n, s or n)
            }
        }

        /** 휴대폰 공유 창(카카오톡 · 문자 · 인스타그램 등) */
        @JavascriptInterface fun share(title: String, text: String) = runOnUiThread {
            val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, title).putExtra(Intent.EXTRA_TEXT, text)
            startActivity(Intent.createChooser(i, title))
        }

        /** 그림(PNG, base64)을 공유 창으로 보낸다 */
        @JavascriptInterface fun shareImage(b64: String, title: String) {
            val u = try { cacheImage(b64) } catch (e: Exception) { return }
            runOnUiThread {
                // ClipData까지 달아야 공유 창(미리보기)과 받는 앱 모두 그림을 읽을 수 있다
                val i = Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, u)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                i.clipData = ClipData.newRawUri(title, u)
                startActivity(Intent.createChooser(i, title))
            }
        }

        /** 그림(PNG, base64)을 사진첩(Pictures/어데GO)에 저장한다. 성공하면 true */
        @JavascriptInterface fun saveImage(b64: String, name: String): Boolean {
            if (Build.VERSION.SDK_INT < 29) return false
            return try {
                val v = ContentValues().apply {
                    put(MediaStore.Images.Media.DISPLAY_NAME, name)
                    put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                    put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/AdeGO")
                }
                val u = contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v) ?: return false
                contentResolver.openOutputStream(u)?.use { it.write(Base64.decode(b64, Base64.DEFAULT)) }
                true
            } catch (e: Exception) { false }
        }
    }

    private inner class Client : WebViewClient() {
        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? {
            if (r.url.host != HOST) return null
            val path = r.url.path.orEmpty().trimStart('/').ifEmpty { "index.html" }
            val type = TYPES[path.substringAfterLast('.')]
            return try {
                if (type == null || ".." in path) throw IOException(path)
                val input = assets.open("www/$path")
                val range = r.requestHeaders["Range"]
                if (type == "video/webm" && range != null) {
                    // 영상 되감기(반복 재생)에 필요한 부분 요청
                    val all = input.use { it.readBytes() }
                    val (a, b) = range.removePrefix("bytes=").split("-").let { it[0].toIntOrNull() to it.getOrNull(1)?.toIntOrNull() }
                    val from = (a ?: 0).coerceIn(0, all.size - 1)
                    val to = (b ?: (all.size - 1)).coerceIn(from, all.size - 1)
                    WebResourceResponse(type, null, 206, "Partial Content",
                        mapOf("Content-Range" to "bytes $from-$to/${all.size}", "Accept-Ranges" to "bytes", "Content-Length" to "${to - from + 1}"),
                        ByteArrayInputStream(all, from, to - from + 1))
                } else WebResourceResponse(type, if (type.startsWith("text/")) "utf-8" else null, 200, "OK",
                    mapOf("Cache-Control" to "max-age=31536000"), input)
            } catch (e: IOException) {
                WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), ByteArrayInputStream(ByteArray(0)))
            }
        }

        /** 앱 화면이 아닌 주소(카카오맵 · 인스타그램 · 전화 등)는 해당 앱이나 브라우저로 연다. */
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
            if (r.url.host == HOST) return false
            if (r.url.scheme !in setOf("https", "http", "tel", "geo", "mailto", "kakaomap", "nmap")) return true
            val action = if (r.url.scheme == "tel") Intent.ACTION_DIAL else Intent.ACTION_VIEW
            try { startActivity(Intent(action, r.url).addCategory(Intent.CATEGORY_DEFAULT)) }
            catch (e: ActivityNotFoundException) { Toast.makeText(this@MainActivity, r.url.toString(), Toast.LENGTH_LONG).show() }
            return true
        }

        /** 메모리가 모자라 화면이 죽으면 앱이 꺼지는 대신 다시 연다(일정 · 기록은 저장돼 있다). */
        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { recreate(); return true }
    }

    private inner class Chrome : WebChromeClient() {
        override fun onGeolocationPermissionsShowPrompt(origin: String, cb: GeolocationPermissions.Callback) {
            if (Uri.parse(origin).host != HOST) { cb.invoke(origin, false, false); return }
            if (hasLocation()) { cb.invoke(origin, true, false); return }
            // 화면이 위치를 거의 동시에 두 번 물어서 권한 창이 두 번 떴다 → 묻는 중이면 같이 기다리고, 방금 거절했으면 다시 묻지 않는다
            if (System.currentTimeMillis() - denied < 3000) { cb.invoke(origin, false, false); return }
            val first = geo.isEmpty()
            geo.add(origin to cb)
            if (first) requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), 1)
        }

        /** v100 기록장 사진: 📸 사진 찍기(capture) → 카메라 앱, 🖼️ 앨범에서 고르기 → 사진 고르는 창. 고른 사진은 화면이 JPEG로 다시 그린다(GPS 등 EXIF 지움). */
        override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
            pick?.onReceiveValue(null); pick = cb; shot = null
            val intent = if (params.isCaptureEnabled) {
                val dir = File(cacheDir, "cam").apply { mkdirs(); listFiles()?.forEach { it.delete() } }
                val f = File(dir, "adego-cam-${System.currentTimeMillis()}.jpg").apply { createNewFile() }
                shot = Uri.parse("content://$packageName.share/${f.name}")
                Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, shot)
                    .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    .apply { clipData = ClipData.newRawUri("", shot) }
            } else Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE)
            return try { startActivityForResult(intent, PICK); true }
            catch (e: ActivityNotFoundException) { pick = null; cb.onReceiveValue(null); Toast.makeText(this@MainActivity, "사진 앱을 찾지 못했어요", Toast.LENGTH_SHORT).show(); true }
        }
    }

    @Deprecated("Activity 결과")
    override fun onActivityResult(code: Int, res: Int, data: Intent?) {
        if (code != PICK) { super.onActivityResult(code, res, data); return }
        val cb = pick ?: return; pick = null
        val got: Array<Uri>? = if (res != RESULT_OK) null
            else shot?.let { u -> File(File(cacheDir, "cam"), u.lastPathSegment ?: "").takeIf { it.length() > 0 }?.let { arrayOf(u) } }
                ?: data?.data?.let { arrayOf(it) }
        cb.onReceiveValue(got)
    }

    private fun hasLocation() = checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

    override fun onRequestPermissionsResult(code: Int, p: Array<out String>, r: IntArray) {
        super.onRequestPermissionsResult(code, p, r)
        val ok = hasLocation()
        if (!ok) denied = System.currentTimeMillis()
        geo.forEach { (o, cb) -> cb.invoke(o, ok, false) }
        geo.clear()
    }

    override fun onPause() { web.onPause(); super.onPause() }
    override fun onResume() { super.onResume(); web.onResume() }
    override fun onDestroy() { web.destroy(); super.onDestroy() }

    private companion object {
        const val PICK = 7
        const val HOST = "appassets.androidplatform.net" // 구글이 앱 안 파일용으로 비워 둔 주소(https라 위치 기능이 된다)
        const val HOME = "https://$HOST/index.html"
        val TYPES = mapOf("html" to "text/html", "jpg" to "image/jpeg", "webp" to "image/webp", "png" to "image/png", "gif" to "image/gif",
            "webm" to "video/webm", "woff2" to "font/woff2", "js" to "text/javascript", "css" to "text/css")
    }
}
