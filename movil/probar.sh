#!/usr/bin/env bash
# Instala umbra-prueba.apk en un emulador de Android y comprueba el juego con probar.mjs.
set -euo pipefail
SDK=$ANDROID_HOME; export PATH="$SDK/platform-tools:$SDK/emulator:$SDK/cmdline-tools/latest/bin:$PATH"
[ -e /dev/kvm ] && sudo chmod 666 /dev/kvm
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME" # avdmanager y emulator no buscan en la misma carpeta por defecto
IMG='system-images;android-35;google_apis;x86_64'
(yes 2> /dev/null || true) | sdkmanager --install "$IMG" emulator platform-tools > /dev/null
echo no | avdmanager create avd -n umbra -k "$IMG" -d pixel_6 --force
mkdir -p prueba
emulator -avd umbra -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect > prueba/emulador.log 2>&1 &
trap 'timeout 20 adb logcat -d > prueba/logcat.txt || true; timeout 20 adb emu kill || true; tail -5 prueba/emulador.log' EXIT
timeout 240 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'
timeout 120 adb install umbra-prueba.apk
node probar.mjs
