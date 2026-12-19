#!/bin/zsh
set -eu
cd "${0:A:h}"
t=$(cd "$(mktemp -d)" && pwd -P)
app="$t/MeterCheck.app"
mkdir -p "$app/Contents/MacOS"
cat > "$app/Contents/Info.plist" <<PLIST
<plist version="1.0"><dict><key>CFBundleExecutable</key><string>MeterCheck</string><key>CFBundleIdentifier</key><string>local.lyp.MeterCheck</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>
PLIST
cat > "$t/app.swift" <<SWIFT
import AppKit
let app=NSApplication.shared
let marker=CommandLine.arguments.count>1 ? "second" : "first"
try Data(CommandLine.arguments.joined(separator:" ").utf8).write(to:URL(fileURLWithPath:"$t/"+marker))
DispatchQueue.main.asyncAfter(deadline:.now()+7){app.terminate(nil)}
app.run()
SWIFT
sed -e "s|/Applications/ChatGPT.app|$app|g;s|com.openai.codex|local.lyp.MeterCheck|g;s|/MacOS/ChatGPT|/MacOS/MeterCheck|g" Watch.swift > "$t/Watch.swift"
echo 'console.log("worker started")' > "$t/embed.mjs"
swiftc "$t/app.swift" -o "$app/Contents/MacOS/MeterCheck"
swiftc "$t/Watch.swift" -o "$t/watch"
"$t/watch" & observer=$!
trap 'kill "$observer" 2>/dev/null || true' EXIT
sleep 0.5
open -g "$app"
sleep 3
cat "$t"/first
echo
cat "$t"/second
echo
