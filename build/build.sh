#!/bin/bash
# Сборка APK без Gradle: aapt2 → javac → d8 → zipalign → apksigner
# Путь к SDK можно задать переменной ANDROID_SDK.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="$ROOT/app"
OUT="$ROOT/build/out"
NAME="${1:-Repet11.apk}"
APK_OUT="$ROOT/build/$NAME"
SDK="${ANDROID_SDK:-/tmp/tools/android-sdk/sdk}"
BT="$SDK/build-tools/34.0.0"
PLATFORM="$SDK/platforms/android-34/android.jar"

if [[ ! -d "$APP/assets/www" ]]; then
  echo "Не найдены веб-исходники приложения: $APP/assets/www" >&2
  exit 1
fi
if [[ ! -x "$BT/aapt2" || ! -f "$PLATFORM" ]]; then
  echo "Android SDK не найден или неполный: $SDK" >&2
  echo "Задайте ANDROID_SDK или подготовьте build-tools 34.0.0 и platform android-34." >&2
  exit 1
fi

if [[ -n "${JAVA_HOME:-}" && -d "$JAVA_HOME" ]]; then
  export PATH="$JAVA_HOME/bin:$PATH"
elif [[ -d /usr/lib/jvm/java-21-openjdk-amd64 ]]; then
  export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
  export PATH="$JAVA_HOME/bin:$PATH"
fi

VC=$(grep -o 'android:versionCode="[0-9]*"' "$APP/AndroidManifest.xml" | grep -o '[0-9]*')
VN=$(grep -o 'android:versionName="[0-9.]*"' "$APP/AndroidManifest.xml" | grep -o '[0-9.]*')
echo "Сборка $NAME — versionCode $VC, versionName $VN"

rm -rf "$OUT" && mkdir -p "$OUT/compiled" "$OUT/classes" "$OUT/dex" "$OUT/apk" "$OUT/gen"
"$BT/aapt2" compile --dir "$APP/res" -o "$OUT/compiled/res.zip"
"$BT/aapt2" link -o "$OUT/apk/base.apk" -I "$PLATFORM" \
  --manifest "$APP/AndroidManifest.xml" --java "$OUT/gen" \
  -A "$APP/assets" --min-sdk-version 24 --target-sdk-version 34 \
  --version-code "$VC" --version-name "$VN" "$OUT/compiled/res.zip"

if ! javac -nowarn -encoding UTF-8 -source 8 -target 8 -bootclasspath "$PLATFORM" -d "$OUT/classes" \
  $(find "$APP/src" "$OUT/gen" -name '*.java') >"$OUT/javac.log" 2>&1; then
  cat "$OUT/javac.log" >&2
  exit 1
fi
grep -v 'bootstrap class path' "$OUT/javac.log" || true

mapfile -t CLASS_FILES < <(find "$OUT/classes" -name '*.class' -print)
if [[ ${#CLASS_FILES[@]} -eq 0 ]]; then
  echo "Java compilation produced no class files" >&2
  exit 1
fi
"$BT/d8" --release --min-api 24 --lib "$PLATFORM" --output "$OUT/dex" "${CLASS_FILES[@]}"

cp "$OUT/apk/base.apk" "$OUT/apk/withdex.apk"
(cd "$OUT/dex" && zip -q -X "$OUT/apk/withdex.apk" classes.dex)
"$BT/zipalign" -f -p 4 "$OUT/apk/withdex.apk" "$OUT/apk/aligned.apk"

KS="$ROOT/build/release.keystore"
if [[ ! -f "$KS" ]]; then
  keytool -genkeypair -keystore "$KS" -alias repet11 -storepass repet1111 -keypass repet1111 \
    -keyalg RSA -keysize 2048 -validity 10950 -dname "CN=Repet 11, O=Repet, C=RU" 2>/dev/null
fi
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:repet1111 --key-pass pass:repet1111 \
  --v1-signing-enabled true --v2-signing-enabled true \
  --out "$APK_OUT" "$OUT/apk/aligned.apk"
"$BT/apksigner" verify --print-certs "$APK_OUT" | head -2
echo "--- состав APK:"
unzip -l "$APK_OUT" | grep -E 'assets/www|classes.dex'
ls -lh "$APK_OUT"
