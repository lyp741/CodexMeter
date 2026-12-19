#!/bin/zsh
set -eu
cd "${0:A:h}"
dir="$HOME/Library/Application Support/CodexMeter"
job=local.lyp.codexmeter
plist="$HOME/Library/LaunchAgents/$job.plist"
mkdir -p "$dir" "$HOME/Library/LaunchAgents"
/opt/homebrew/bin/node -e "if (Number(process.versions.node.split('.')[0]) < 24) throw Error('Node.js 24+ required')"
swiftc Watch.swift -o "$dir/Watch.new"
/opt/homebrew/bin/node --check embed.mjs
/opt/homebrew/bin/node --disable-warning=ExperimentalWarning test.mjs
launchctl bootout "gui/$UID/$job" 2>/dev/null || true
mv "$dir/Watch.new" "$dir/Watch"
cp embed.mjs usage.mjs bar.mjs "$dir"
python3 - "$plist" "$dir" "$job" <<'PY'
import plistlib,sys
_,path,folder,job=sys.argv
with open(path,'wb') as f:
 plistlib.dump(dict(Label=job,ProgramArguments=[folder+'/Watch'],RunAtLoad=True,KeepAlive=True,ThrottleInterval=15,LimitLoadToSessionType='Aqua'),f)
PY
launchctl bootstrap "gui/$UID" "$plist"
