#!/bin/bash
# sheet.sh t,t,... [samples] [cols]  → out/sheet.jpg, a contact sheet of stills
rm -f out/still-*.jpg; NODE_PATH=$(npm root -g) node render.mjs still "$1" "${2:-6}" .5 2>&1 | grep -E "ERR|rror"
n=$(ls out/still-*.jpg | wc -l); c=${3:-3}; ffmpeg -y -loglevel error -pattern_type glob -i 'out/still-*.jpg' -vf "scale=640:-1,tile=${c}x$(( (n+c-1)/c ))" -frames:v 1 out/sheet.jpg
