#!/bin/sh
# Success rate per level, computed in parallel. Usage: sh test/curve.sh [levels] [slips] [runs per core]. ONLY=65,75 in front plays just these levels.
cd "$(dirname "$0")/.."
T=$(mktemp -d)
for s in $(seq 1 $(nproc)); do RAW=1 timeout 90 node test/bot.js ${3:-3} ${1:-50} ${2:-0} $((s*100)) > $T/$s & done; wait
cat $T/* | awk '{w[$1]+=$2;n[$1]+=$3;m[$1]+=$4*$3} END{for(i in w) printf "%d %d%% (%.0f moves)\n",i,100*w[i]/n[i],m[i]/n[i]}' | sort -n | paste -sd'|' | sed 's/|/ | /g'
rm -r $T
