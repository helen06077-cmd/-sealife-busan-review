import java.util.Properties

plugins { id("com.android.application") }

// 정식(release) 서명 열쇠: keys/release.properties (다른 사람에게 보내지 말 것. 잃어버리면 같은 앱으로 업데이트 설치가 안 된다)
val rel = Properties().apply { rootProject.file("keys/release.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) } }

android {
    namespace = "kr.adego.busan"
    compileSdk = 37
    defaultConfig {
        applicationId = "kr.adego.busan"
        minSdk = 26
        targetSdk = 37
        versionCode = 110
        versionName = "0.109.0"
    }
    signingConfigs {
        if (rel.isNotEmpty()) create("release") {
            storeFile = file(rel.getProperty("storeFile"))
            storePassword = rel.getProperty("storePassword")
            keyAlias = rel.getProperty("keyAlias")
            keyPassword = rel.getProperty("keyPassword")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            if (rel.isNotEmpty()) signingConfig = signingConfigs.getByName("release")
        }
    }
    // 사진·영상은 이미 압축돼 있다. 다시 압축하지 않아야 열 때 빠르다
    androidResources { noCompress += listOf("webp", "jpg", "png", "gif", "webm", "woff2") }
}
