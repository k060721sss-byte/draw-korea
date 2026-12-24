#!/bin/sh
# 사용법: OUT=작업폴더 sh make.sh → $OUT/confident.mp4
set -e;cd "$(dirname "$0")";: "${OUT:?OUT 필요}";export OUT;node render.js all
ffmpeg -v error -y -framerate 60 -i "$OUT/fr/%04d.jpg" -f s16le -ar 44100 -ac 2 -i "$OUT/a.pcm" -af "loudnorm=I=-15:TP=-1.5:LRA=11,aresample=44100" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset slow -crf 16 -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT/confident.mp4"
