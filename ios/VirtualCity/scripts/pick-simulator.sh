#!/usr/bin/env bash
# Prints "<udid> <iOS version>" for an iPhone simulator on the LOWEST installed iOS that is 17 or later
# (the app's minimum), creating one if the runtime has no iPhone yet. Used by .github/workflows/ios.yml.
set -euo pipefail
xcrun simctl list runtimes -j > /tmp/runtimes.json
xcrun simctl list devices available -j > /tmp/devices.json
xcrun simctl list devicetypes -j > /tmp/devicetypes.json
python3 - <<'PY'
import json, subprocess
rts = [r for r in json.load(open('/tmp/runtimes.json'))['runtimes']
       if r.get('isAvailable') and r.get('name', '').startswith('iOS') and int(r['version'].split('.')[0]) >= 17]
if not rts:
    raise SystemExit('No iOS 17+ simulator runtime installed')
rts.sort(key=lambda r: [int(x) for x in r['version'].split('.')])
rt = rts[0]
devs = [d for d in json.load(open('/tmp/devices.json'))['devices'].get(rt['identifier'], []) if d['name'].startswith('iPhone')]
if devs:
    udid = devs[0]['udid']
else:
    supported = [t['identifier'] for t in rt.get('supportedDeviceTypes', []) if t.get('name', '').startswith('iPhone')]
    if not supported:
        supported = [t['identifier'] for t in json.load(open('/tmp/devicetypes.json'))['devicetypes'] if t['name'].startswith('iPhone')]
    udid = subprocess.check_output(['xcrun', 'simctl', 'create', 'CI iPhone', supported[-1], rt['identifier']], text=True).strip()
print(udid, rt['version'])
PY
