#!/usr/bin/env python3
"""Private preview: every product, with small photos packed 100 to a file (the live site loads photos from the stores)."""
import json, pathlib, subprocess, io, hashlib
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / "preview"; TMP = ROOT / "thumbs"; TMP.mkdir(exist_ok=True)
COVER = {"tshirts","shirts","hoodies","jackets","jeans","pants","shorts","eastern","waistcoats","suits","fabric"}
W, H = 240, 300
name = lambda x: TMP / (hashlib.md5(x["m"].encode()).hexdigest() + ".webp")
def one(x):
    f = name(x)
    if f.exists(): return
    for _ in range(2):
        r = subprocess.run(["curl","-sfL","-m","25",f"{x['m']}?width=320"], capture_output=True)
        try: im = Image.open(io.BytesIO(r.stdout)).convert("RGBA"); break
        except Exception: im = None
    if im is None: return
    bg = Image.new("RGBA", im.size, "white"); bg.alpha_composite(im); im = bg.convert("RGB")
    k = (max if x["c"] in COVER else min)(W/im.width, H/im.height); w, h = max(1, round(im.width*k)), max(1, round(im.height*k))
    im = im.resize((w, h), Image.LANCZOS); cell = Image.new("RGB", (W, H), im.getpixel((min(3, w-1), min(3, h-1))))
    cell.paste(im, ((W-w)//2, 0 if h > H else (H-h)//2)); cell.save(f, "WEBP", quality=52, method=3)
def batch(L):
    with ThreadPoolExecutor(12) as t: list(t.map(one, L))
def sheet(job):
    i, files = job; S = Image.new("RGB", (10*W, 10*H))
    for j, f in enumerate(files): S.paste(Image.open(f), (j%10*W, j//10*H))
    S.save(OUT / f"p/{i}.webp", "WEBP", quality=55, method=3)
if __name__ == "__main__":
    P = json.load(open(ROOT / "site/products.json")); todo = [x for x in P if not name(x).exists()]
    print(len(P), "products", len(todo), "photos to get", flush=True)
    with ProcessPoolExecutor(4) as ex:
        for i, _ in enumerate(ex.map(batch, [todo[i:i+200] for i in range(0, len(todo), 200)])):
            if i % 15 == 0: print("photos", (i+1)*200, flush=True)
    (OUT / "p").mkdir(parents=True, exist_ok=True); [f.unlink() for f in (OUT / "p").iterdir()]
    keep = [x for x in P if name(x).exists()]; n = 100; out = []
    with ProcessPoolExecutor(4) as ex: list(ex.map(sheet, [(a//n, [str(name(x)) for x in keep[a:a+n]]) for a in range(0, len(keep), n)]))
    for i, x in enumerate(keep): x = dict(x); x.pop("m"); x["g"] = [i//n, i%n]; out.append(x)
    (OUT / "products.json").write_text("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in out) + "\n]")
    m = json.load(open(ROOT / "site/meta.json")); m[0]["shown"] = m[0]["total"] = len(out); (OUT / "meta.json").write_text(json.dumps(m))
    for f in ("index.html","style.css","app.js"): (OUT / f).write_bytes((ROOT / "site" / f).read_bytes())
    print(len(out), "items", (len(out)+n-1)//n, "packs", sum(f.stat().st_size for f in (OUT / "p").iterdir())//2**20, "MB")
