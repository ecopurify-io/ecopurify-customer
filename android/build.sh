#!/bin/bash
# Usage: ANDROID_HOME=... KEYSTORE=... KEYPASS=... ./build.sh out.apk   (the signing key is never kept in GitHub)
set -e; cd "$(dirname "$0")"; T=$ANDROID_HOME/build-tools/35.0.1; J=$ANDROID_HOME/platforms/android-35/android.jar; rm -rf b; mkdir -p b/gen b/cls
$T/aapt2 compile --dir res -o b/res.zip
$T/aapt2 link -o b/a.apk -I $J --manifest AndroidManifest.xml --java b/gen b/res.zip
javac -nowarn --release 11 -cp $J -d b/cls $(find src b/gen -name '*.java') 2>&1 | grep -v -e '^Picked' -e '^Note' || true
$T/d8 --release --min-api 24 --lib $J --output b $(find b/cls -name '*.class')
(cd b && zip -qj a.apk classes.dex); $T/zipalign -f 4 b/a.apk b/z.apk
$T/apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out "$1" b/z.apk; rm -rf b "$1.idsig"
