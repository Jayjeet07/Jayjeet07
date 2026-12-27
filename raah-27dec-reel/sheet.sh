#!/bin/bash
# contact sheet of the last stills
cd "$(dirname "$0")"; ffmpeg -y -loglevel error -i out/tmp/stills/%04d.jpg -vf "scale=300:-1,tile=${1:-6x4}" -frames:v 1 out/tmp/sheet.jpg
