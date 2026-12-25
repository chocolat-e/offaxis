#!/usr/bin/env bash
# Gom những file game cần vào _site. Tham số: mã phiên bản, gắn sau tên file để trình duyệt không trộn file cũ với file mới.
set -euo pipefail
v="${1:-dev}"
rm -rf _site && mkdir _site
cp -r index.html style.css js lib _site/
sed -i -E "s#(src|href)=\"((js|lib)/[^\"]+|style\.css)\"#\1=\"\2?v=$v\"#" _site/index.html
grep -c "?v=$v" _site/index.html
