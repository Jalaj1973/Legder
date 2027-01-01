#!/usr/bin/env bash
# Run from apps/mobile/android after bundleRelease and split assembleRelease.
set -euo pipefail
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
jar="$out/bundletool.jar"
curl --fail --silent --show-error --location --retry 3 -o "$jar" https://github.com/google/bundletool/releases/download/1.18.3/bundletool-all-1.18.3.jar
echo "a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29  $jar" | shasum -a 256 -c -
java -jar "$jar" build-apks --bundle=app/build/outputs/bundle/release/app-release.aab --output="$out/app.apks" \
  --ks=app/debug.keystore --ks-key-alias=androiddebugkey --ks-pass=pass:android --key-pass=pass:android
for abi in arm64-v8a armeabi-v7a x86_64; do
  apk="app/build/outputs/apk/release/app-$abi-release.apk"
  python3 ../scripts/check-brand.py "$apk"
  echo "$abi APK bytes: $(wc -c < "$apk")"
  python3 - "$apk" "$abi" <<'PY'
import sys,zipfile
with zipfile.ZipFile(sys.argv[1]) as apk:
    files = apk.namelist()
    assert {f.split('/')[1] for f in files if f.startswith('lib/')} == {sys.argv[2]}
    for lib in ('libcrypto.so', 'libexpo-sqlite.so', 'libmlkit_google_ocr_pipeline.so'):
        assert 'lib/' + sys.argv[2] + '/' + lib in files, lib
    assert not any('/'+s+'/' in f for f in files for s in ('Hani_ctc','Jpan_ctc','Kore_ctc'))
PY
  printf '{"supportedAbis":["%s"],"supportedLocales":["en-IN","hi-IN"],"screenDensity":420,"sdkVersion":35}' "$abi" > "$out/device.json"
  java -jar "$jar" get-size total --apks="$out/app.apks" --device-spec="$out/device.json"
done
