#!/bin/sh
# Renders the lantern scene's backdrops (sky + scenery, dusk and night) with Blender and packs them
# into docs/plates/ (sky_*.jpg, scenery_*.webp). Slow: the scenery renders take a long while on the GPU.
# Intermediate PNGs go to tools/lampiony/out/ (git-ignored).
#   sh tools/lampiony/render_scenery2.sh
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
HERE="$(cd "$(dirname "$0")" && pwd)"
D="$(cygpath -w "$HERE")"
mkdir -p "$HERE/out"
O="$(cygpath -w "$HERE/out")"
for m in dusk night; do
  "$B" -b --factory-startup --python "$D\\castle2.py" -- $m sky "$O\\sky_$m.png" 0.25 16 2>&1 | grep -E "DONE|Traceback"
  "$B" -b --factory-startup --python "$D\\castle2.py" -- $m scenery "$O\\scenery_$m.png" 0.85 40 2>&1 | grep -E "DONE|Traceback"
done
python "$D\\pack.py"
echo ALLDONE
