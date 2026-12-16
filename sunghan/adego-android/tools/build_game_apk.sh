#!/bin/bash
# 게임 층을 넣은 설치 파일 만들기(Git Bash): tools/build_game_apk.sh "C:/.../AdeGO_v107.apk"
# 기준 APK(게임 층 없음)의 앱 화면을 꺼내 → web/game을 얹고 → 정식 서명으로 빌드한다
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME="${JAVA_HOME:-C:/Program Files/Android/Android Studio/jbr}"
W=app/src/main/assets/www
python -I -X utf8 -c "
import sys,zipfile;z=zipfile.ZipFile(sys.argv[1])
for f in ('index.html','transfer-guide.html'): open(sys.argv[2]+'/'+f,'wb').write(z.read('assets/www/'+f))" "$1" "$W"
python -X utf8 tools/add_game.py www "$W/index.html"
./gradlew assembleDebug assembleRelease -q --console=plain
ls -la app/build/outputs/apk/release/app-release.apk
