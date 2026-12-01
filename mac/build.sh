#!/bin/bash
# يبني تطبيق ماك (Intel و Apple Silicon) من الواجهة نفسها ويضعه في ملف dmg
set -euo pipefail
APP="build/dmg/إيقاع الشعر.app"
rm -rf build && mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/web"
swiftc -O -target arm64-apple-macos11 mac/main.swift -o build/iqaa-arm64
swiftc -O -target x86_64-apple-macos11 mac/main.swift -o build/iqaa-x64
lipo -create build/iqaa-arm64 build/iqaa-x64 -output "$APP/Contents/MacOS/IqaaAlshier"
cp mac/Info.plist "$APP/Contents/Info.plist"
cp -R app/src/main/assets/. "$APP/Contents/Resources/web/"
ICON=build/AppIcon.iconset; mkdir -p "$ICON"
for s in 16 32 128 256 512; do
  sips -z $s $s mac/icon.png --out "$ICON/icon_${s}x${s}.png" >/dev/null
  d=$((s*2)); sips -z $d $d mac/icon.png --out "$ICON/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$ICON" -o "$APP/Contents/Resources/AppIcon.icns"
codesign --force --deep -s - "$APP"
ln -s /Applications build/dmg/Applications
hdiutil create -volname "إيقاع الشعر" -srcfolder build/dmg -ov -format UDZO iqaa-alshier-mac.dmg
