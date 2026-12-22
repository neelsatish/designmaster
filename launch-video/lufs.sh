#!/bin/bash
# momentary loudness every 0.5 s, plus the summary
ffmpeg -hide_banner -i "$1" -af ebur128=peak=true -f null - > /tmp/l.txt 2>&1
grep -o "t: [0-9.]* .*M: *[-0-9.]*" /tmp/l.txt | sed -E 's/t: ([0-9.]+).*M: *(.*)/\1:\2/' | awk 'NR%5==0' | tr '\n' ' '; tail -12 /tmp/l.txt | grep -E "I:|LRA:|Peak:"
