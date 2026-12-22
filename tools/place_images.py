# -*- coding: utf-8 -*-
"""Figmaから書き出した画像を、サイトの images フォルダに振り分けます。
使い方: python3 tools/place_images.py  書き出したフォルダ
  web_w06_012.jpg → images/work06/web_w06_012.jpg
  web_card_03.jpg → images/card-03.jpg
"""
import sys, os, re, shutil
src = sys.argv[1]
for root, _, files in os.walk(src):
    for f in files:
        m = re.match(r'web_w(\d\d)_\d+\.(jpg|png)$', f); c = re.match(r'web_card_(\d\d)\.jpg$', f)
        if m: dst = f"images-{1 if int(m.group(1))<=5 else int(m.group(1))-4}/work{m.group(1)}/{f}"
        elif c: dst = f'images-1/card-{c.group(1)}.jpg'
        else: continue
        os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy(os.path.join(root, f), dst); print(dst)
