"""批量重生成示例缩略图：Edge 无头截图 run.html?bare=1，再裁成 480x270 webp。

用法（需先在仓库根起静态服务，默认 127.0.0.1:8132）：
    py docs/tools/gen-thumbs.py [group] [--force]
不带 --force 时，只补缺失或 20 分钟以前生成的缩略图。
"""
import json
import os
import subprocess
import sys
import time

from PIL import Image

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
BASE = "http://127.0.0.1:8132/docs/run.html?tag={tag}&preview=1&bare=1"
PROFILE = os.path.join(os.environ.get("TEMP", "."), "edge-thumb-prof-%d" % int(time.time()))
TMP = os.path.join(os.environ.get("TEMP", "."), "vislite-thumb.png")
FRESH = 20 * 60


def shot(tag, budget=6000):
    if os.path.exists(TMP):
        os.remove(TMP)
    url = BASE.format(tag=tag)
    args = [
        EDGE, "--headless", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
        "--no-first-run", "--disable-extensions", "--user-data-dir=" + PROFILE,
        "--window-size=1280,720", "--virtual-time-budget=%d" % budget,
        "--screenshot=" + TMP, url,
    ]
    try:
        subprocess.run(args, timeout=40, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except subprocess.TimeoutExpired:
        subprocess.run(["taskkill", "/IM", "msedge.exe", "/F"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(1)
        return False
    return os.path.exists(TMP)


def is_blank(path):
    """缩略图几乎没有非白像素，视为没画出来（动画/数据没就绪）"""
    im = Image.open(path).convert("L").crop((0, 40, 480, 270))
    hist = im.histogram()
    total = sum(hist)
    return total > 0 and sum(hist[:235]) / total < 0.012


def convert(src, dst):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    th = int(w * 9 / 16)
    if h > th:
        top = max(0, (h - th) // 2)
        im = im.crop((0, top, w, top + th))
    im = im.resize((480, 270), Image.LANCZOS)
    im.save(dst, "WEBP", quality=86)


def main():
    argv = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv
    only = argv[0] if argv else None
    with open("docs/data/examples.json", encoding="utf-8") as f:
        items = json.load(f)

    done = skip = fail = 0
    for it in items:
        if only and it["group"] != only:
            continue
        tag = it["tag"]
        dst = os.path.join("docs", it["thumb"].lstrip("./"))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        if not force and os.path.exists(dst) and time.time() - os.path.getmtime(dst) < FRESH:
            skip += 1
            continue
        if shot(tag):
            convert(TMP, dst)
            tries = 0
            while is_blank(dst) and tries < 2:
                tries += 1
                print("retry", tag, flush=True)
                if not shot(tag, budget=10000):
                    break
                convert(TMP, dst)
            done += 1
            print("ok", tag, flush=True)
        else:
            fail += 1
            print("fail", tag, flush=True)
    print("done=%d skip=%d fail=%d" % (done, skip, fail))


if __name__ == "__main__":
    main()
