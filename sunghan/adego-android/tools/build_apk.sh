#!/bin/bash
# 사용(Git Bash): tools/build_apk.sh "C:/.../busan-routes_초안_v97.html"  → 폰 설치용은 app/build/outputs/apk/release/app-release.apk (정식 서명)
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME="${JAVA_HOME:-C:/Program Files/Android/Android Studio/jbr}"
python -X utf8 tools/build_web.py "$1"
./gradlew assembleDebug assembleRelease -q --console=plain
ls -la app/build/outputs/apk/debug/app-debug.apk app/build/outputs/apk/release/app-release.apk
