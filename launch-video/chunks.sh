#!/bin/bash
# chunks.sh [start-end ...]  Final render in 2 s chunks, 3 at a time, then joins them. With arguments, only the chunks touching those seconds are redone.
cd "$(dirname "$0")"; export NODE_PATH=$(npm root -g) FPS=${FPS:-60}; END=36; mkdir -p out/final
if [ $# -gt 0 ]; then for r in "$@"; do for ((s=${r%-*}/2*2; s<${r#*-}; s+=2)); do rm -f out/final/$(printf %02d $s).mp4; done; done; fi
seq 0 2 $((END-2)) | xargs -P 3 -I{} bash -c 'f=out/final/$(printf %02d {}).mp4; [ -f $f ] || { ENTRY=film node render.mjs film {} $(({}+2)) $f.part.mp4 2>&1 | grep -E "ERR|rror"; mv $f.part.mp4 $f; }'
for f in out/final/??.mp4; do echo "file final/$(basename $f)"; done > out/final.txt
ffmpeg -y -loglevel error -f concat -i out/final.txt -c copy out/silent.mp4; date > out/final/done
