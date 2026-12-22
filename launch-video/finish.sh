#!/bin/bash
# Joins out/silent.mp4 and out/mix.wav
cd "$(dirname "$0")"
ffmpeg -y -loglevel error -i out/silent.mp4 -i out/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart out/tagalong-launch.mp4
