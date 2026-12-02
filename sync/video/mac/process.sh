#!/bin/zsh
# 강의 영상 한 개 자동 보정:  도입부 컷 → 칠판 보정(⑥, 4K) → 목소리 크기 보정
#
#   process.sh 원본.mov 결과.mov [시작초]
#
# 시작초를 안 주면 소리로 찾는다(find_start.py). 원본은 읽기만 한다.
set -e
HERE=${0:A:h}
ROOT=${VIDEO_ROOT:-/Volumes/WD_BLACK/강의자동편집}
FF=/opt/homebrew/bin/ffmpeg
PATH=/opt/homebrew/bin:$PATH
IN=$1; OUT=$2
START=${3:-$($ROOT/venv/bin/python $HERE/../find_start.py "$IN")}
TMP=${OUT:r}.video-only.mov

echo "시작 지점: ${START}초"
T0=$(date +%s)
$ROOT/bin/boardfix "$IN" "$TMP" --cubes $ROOT/cubes --start $START
T1=$(date +%s)
# 소리: 같은 지점부터, 유튜브 권장 크기(-16 LUFS)로
$FF -hide_banner -loglevel error -y -i "$TMP" -ss $START -i "$IN" -map 0:v -map 1:a \
    -c:v copy -tag:v hvc1 -af "loudnorm=I=-16:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 192k \
    -shortest -movflags +faststart "$OUT"
T2=$(date +%s)
rm -f "$TMP"
echo "영상 $((T1-T0))초 + 소리 $((T2-T1))초 = 모두 $((T2-T0))초"
