#!/usr/bin/env python3
"""Figmaから書き出した画像を、サイトが読み込む名前に変えて assets/ に入れるスクリプト。

使い方:  python3 tools/rename_exports.py  書き出したフォルダ
"""
import sys, re, shutil, unicodedata
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
# Figmaのフレーム名 → サイト内のファイル名
FRAMES = {}
for w, (base, n) in enumerate([
    ("江戸川DUCKカヌークラブロゴ", 4), ("HA友達紹介カード", 3), ("キャリコンバナー", 4),
    ("HA掲示板ラベル", 3), ("名刺掲載用写真のレタッチ差し替え", 4), ("SNS運用", 5)], 1):
    for p in range(1, n + 1):
        FRAMES[f"{base}{p}"] = f"pages/w{w}-p{p}.jpg"
for p, name in enumerate(["黒板作品1", "黒板作品2", "チラシ1", "チラシ2"], 1):
    FRAMES[name] = f"pages/w7-p{p}.jpg"

def norm(s): return unicodedata.normalize("NFC", s)

def main(folder):
    src = Path(folder); done, seen = 0, set()
    for f in sorted(src.iterdir()):
        if not f.is_file(): continue
        stem = re.sub(r"@\d+x$", "", norm(f.stem))      # 「名前@2x」の「@2x」を外す
        dest = FRAMES.get(stem)
        if not dest: print("対象外:", f.name); continue
        if dest.endswith(".jpg") and f.suffix.lower() not in (".jpg", ".jpeg"):
            print("JPGで書き出してください:", f.name); continue
        shutil.copy(f, SITE / "assets" / dest); seen.add(stem); done += 1
        print("OK:", f.name, "->", "assets/" + dest)
    miss = [k for k in FRAMES if k not in seen]
    print(f"\n{done}枚コピーしました。")
    if miss: print("まだ入っていないもの:", "、".join(miss))

if __name__ == "__main__":
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
