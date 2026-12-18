#!/bin/bash
# Android SDK вне рабочей папки (чтобы не раздувать снапшот). При необходимости скачивает заново.
set -e
SDK_ROOT=${ANDROID_SDK:-/tmp/tools/android-sdk/sdk}
if [ ! -x "$SDK_ROOT/build-tools/34.0.0/aapt2" ]; then
  export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64
  mkdir -p /tmp/tools/dl && cd /tmp/tools/dl
  curl -sL -o clt.zip https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip
  unzip -q -o clt.zip
  yes | ./cmdline-tools/bin/sdkmanager --sdk_root="$SDK_ROOT" "platform-tools" "platforms;android-34" "build-tools;34.0.0" > /dev/null
  echo "SDK установлен в $SDK_ROOT"
fi
echo "SDK: $SDK_ROOT"
