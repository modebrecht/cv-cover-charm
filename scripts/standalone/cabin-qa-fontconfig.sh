#!/usr/bin/env bash
# QA only: compare native DOCX geometry with the same open font as Web.
# Does not edit Word files, install fonts system-wide, or certify Trebuchet MS.
set -euo pipefail
if [ "$#" -lt 2 ]; then
  echo "Usage: $0 path/to/packaged/fonts command [args...]" >&2
  exit 2
fi
fonts="$(realpath "$1")"
shift
test -f "$fonts/Cabin-Regular.ttf"
test -f "$fonts/Cabin-Bold.ttf"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir "$work/cache"
python3 - "$fonts" "$work" <<'PY'
from pathlib import Path
from xml.sax.saxutils import escape
import sys
fonts, work = map(escape, sys.argv[1:])
Path(sys.argv[2], "fonts.conf").write_text(f'''<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
<include>/etc/fonts/fonts.conf</include>
<dir>{fonts}</dir>
<cachedir>{work}/cache</cachedir>
<match target="pattern"><test name="family" compare="eq"><string>Trebuchet MS</string></test><edit name="family" mode="prepend" binding="strong"><string>Cabin</string></edit></match>
</fontconfig>
''', encoding="utf-8")
PY
export FONTCONFIG_FILE="$work/fonts.conf"
fc-match 'Trebuchet MS' | grep -q 'Cabin' || { echo "Cabin QA substitute unavailable" >&2; exit 1; }
"$@"
