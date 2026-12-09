#!/bin/zsh
set -eu
cd "${0:A:h}"
export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
app="${1:-$PWD/dist/GradeCrew-Korrekturlabor.app}"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources/web"
cp web/index.html web/style.css web/app.js web/essay-contract.js web/ocr-memory.js "$app/Contents/Resources/web/"
cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>PaperLab</string>
<key>CFBundleIdentifier</key><string>de.gradecrew.korrekturlabor.local</string>
<key>CFBundleName</key><string>GradeCrew Korrekturlabor</string>
<key>CFBundleDisplayName</key><string>GradeCrew Korrekturlabor</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>0.2.0</string>
<key>CFBundleVersion</key><string>2</string>
<key>LSMinimumSystemVersion</key><string>26.0</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
/usr/bin/xcrun swiftc -target "$(uname -m)-apple-macos26.0" -module-cache-path "${TMPDIR:-/tmp}/gradecrew-paper-module-cache" -O -parse-as-library PaperEngine.swift PaperOutput.swift PaperOCR.swift PaperLab.swift -o "$app/Contents/MacOS/PaperLab"
/usr/bin/codesign --force --sign - "$app"
