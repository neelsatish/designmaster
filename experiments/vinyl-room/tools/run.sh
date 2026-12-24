#!/bin/bash
# run.sh <work> <view> <width> <samples> <passes> <out>
W=$1; shift
"/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup -P room.py -- $W "$@" 2>&1 | grep -E "PASS|rror|line |arm verts"
