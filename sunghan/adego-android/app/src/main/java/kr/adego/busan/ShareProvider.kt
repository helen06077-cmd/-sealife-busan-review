package kr.adego.busan

import android.content.ContentProvider
import android.content.ContentValues
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import java.io.File
import java.io.FileNotFoundException

/** 공유하려고 만든 그림(cache/share 안의 png)만 다른 앱이 읽게 해 준다.
 *  v100: 기록장 '사진 찍기'에서 카메라 앱이 사진을 써 넣을 파일(cache/cam/adego-cam-숫자.jpg)만 쓰기를 허락한다. 다른 파일은 막는다. */
class ShareProvider : ContentProvider() {
    private fun file(u: Uri): File {
        val name = u.lastPathSegment ?: throw FileNotFoundException()
        val dir = when {
            name.matches(Regex("adego-\\d+\\.png")) -> "share"
            name.matches(Regex("adego-cam-\\d+\\.jpg")) -> "cam"
            else -> throw FileNotFoundException(name)
        }
        return File(File(context!!.cacheDir, dir), name).takeIf { it.isFile } ?: throw FileNotFoundException(name)
    }
    private fun cam(u: Uri) = u.lastPathSegment.orEmpty().startsWith("adego-cam-")

    override fun onCreate() = true
    override fun getType(u: Uri) = if (cam(u)) "image/jpeg" else "image/png"
    override fun openFile(u: Uri, mode: String): ParcelFileDescriptor {
        if (mode == "r") return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY)
        if (!cam(u)) throw SecurityException("read only")
        return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.parseMode(mode))   // 카메라 사진 자리만 쓰기
    }

    override fun query(u: Uri, p: Array<out String>?, s: String?, a: Array<out String>?, o: String?): Cursor {
        val f = file(u)
        return MatrixCursor(arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)).apply { addRow(arrayOf<Any>(f.name, f.length())) }
    }

    override fun insert(u: Uri, v: ContentValues?): Uri? = null
    override fun delete(u: Uri, s: String?, a: Array<out String>?) = 0
    override fun update(u: Uri, v: ContentValues?, s: String?, a: Array<out String>?) = 0
}
