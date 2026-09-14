#!/bin/sh
# Copy-paste helper for the eddychang.com forms endpoint (Apps Script).
#
#   sh paste.sh          list the paste set
#   sh paste.sh code     put Code.gs on the clipboard -> Cmd+V into Code.gs
#
# The clipboard route is the reliable one on the Mac: no opening a file, no
# select-all, no half-copied paste.

set -e
cd "$(dirname "$0")"

KEYS="code"
name_for() {
  case "$1" in
    code) echo "Code.gs" ;;
    *)    echo "" ;;
  esac
}

# ---- one file to the clipboard -------------------------------------------
if [ $# -gt 0 ]; then
  f=$(name_for "$1")
  if [ -z "$f" ]; then
    echo "Unknown file '$1'. Use one of: $KEYS"
    exit 1
  fi
  if [ ! -f "$f" ]; then echo "Missing $(pwd)/$f"; exit 1; fi
  pbcopy < "$f"
  echo "Copied $f  ($(wc -l < "$f" | tr -d ' ') lines)"
  echo "Now: Apps Script editor -> $f -> Cmd+A, Cmd+V, Cmd+S"
  exit 0
fi

# ---- no argument: show what's available ----------------------------------
echo "Paste set"
echo "---------"
printf '%-14s %7s  %s\n' FILE LINES "COPY IT"
for k in $KEYS; do
  f=$(name_for "$k")
  [ -f "$f" ] || continue
  printf '%-14s %7s  sh paste.sh %s\n' "$f" "$(wc -l < "$f" | tr -d ' ')" "$k"
done
echo
echo "After pasting: Deploy -> Manage deployments -> pencil -> New version -> Deploy."
