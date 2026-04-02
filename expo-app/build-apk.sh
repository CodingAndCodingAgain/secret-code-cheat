#!/usr/bin/env bash
set -euo pipefail

export JAVA_HOME="/usr/lib/jvm/java-17-openjdk"
export ANDROID_HOME="$HOME/.android"
export ANDROID_SDK_ROOT="$HOME/.android"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"

echo "Using JDK: $(java -version 2>&1 | head -1)"

cd "$(dirname "$0")"

rm -rf android

npx expo prebuild --platform android --no-install 2>/dev/null || true

# Inject largeHeap into AndroidManifest (expo-build-properties doesn't apply it)
sed -i 's/android:allowBackup="true"/android:largeHeap="true" android:allowBackup="true"/' android/app/src/main/AndroidManifest.xml

cd android
./gradlew assembleRelease

APK_PATH="app/build/outputs/apk/release/app-release.apk"
if [ -f "$APK_PATH" ]; then
  echo ""
  echo "APK built: $(pwd)/$APK_PATH"
else
  echo "Build finished but APK not found at expected path."
fi
