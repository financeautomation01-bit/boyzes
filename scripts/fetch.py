#!/usr/bin/env python3
"""Download men's products from each store's public product list into raw/."""
import json, subprocess, time, pathlib
from concurrent.futures import ThreadPoolExecutor
ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / "raw"; RAW.mkdir(exist_ok=True)
# host: (brand name, [men's collections], pages of 250 per collection)
STORES = {
 "outfitters.com.pk": ("Outfitters", ["men-view-all-collection"], 14),
 "breakout.com.pk": ("Breakout", ["men"], 14),
 "engine.com.pk": ("Engine", ["men", "mens-collection"], 14),
 "furorjeans.com": ("Furor", ["men"], 14),
 "charcoal.com.pk": ("Charcoal", ["all"], 14),
 "monark.com.pk": ("Monark", ["all"], 14),
 "royaltag.com.pk": ("Royal Tag", ["all"], 14),
 "diners.com.pk": ("Diners", ["diners-men", "men-western"], 14),
 "zellbury.com": ("Zellbury", ["men", "men-west-collection", "men-unstitched"], 14),
 "www.junaidjamshed.com": ("J. Junaid Jamshed", ["mens-stitched", "mens-unstitched", "fragrances-for-men"], 14),
 "www.gulahmedshop.com": ("Gul Ahmed", ["mens-clothes-eastern", "salt-western-wear-men", "men-winter-apparel"], 14),
 "www.bonanzasatrangi.com": ("Bonanza Satrangi", ["men", "mens-winter"], 14),
 "edenrobe.com": ("Edenrobe", ["men"], 14),
 "www.alkaramstudio.com": ("Alkaram", ["man", "men-rtw", "men-western", "men-winter-fabric"], 14),
 "saya.pk": ("Saya", ["mens-wear-stitched-unstitched-kurta-pyjama-kameez-shalwar-collection-162834677834", "mens-western-wear-436532576488"], 14),
 "mtjonline.com": ("MTJ", ["mens-kameez-shalwar", "man", "men-ready-to-wear", "mens-perfumes-1"], 14),
 "www.ndure.com": ("Ndure", ["men-all-shoes"], 14),
 "servis.pk": ("Servis", ["men"], 14),
 "www.borjan.com.pk": ("Borjan", ["all-men-footwear", "men-shoes", "men-accessories"], 14),
 "www.hushpuppies.com.pk": ("Hush Puppies", ["men", "men-under-10000"], 14),
 "www.urbansole.com.pk": ("Urbansole", ["men"], 14),
 "en-pk.svestonwatches.com": ("Sveston", ["men-watch-79", "mens-wrist-watches", "men-watches"], 14),
 "timecheck.pk": ("Time Check", ["mens-watches"], 14),
 "timeporium.com": ("Timeporium", ["men-watches"], 14),
 "beater.pk": ("Beater", ["men"], 14),
 "ecasiocentre.pk": ("Ecasio Centre", ["casio-men-watches"], 14),
 "lubachi.com": ("Lubachi", ["men-watches"], 14),
 "scentsnstories.pk": ("Scents N Stories", ["perfumes-for-men"], 14),
}
def get(u):
    for i in range(3):
        r = subprocess.run(["curl", "-sL", "-m", "60", "-w", "\n%{http_code}", u], capture_output=True)
        body, _, code = r.stdout.rpartition(b"\n")
        if code == b"200":
            try: return json.loads(body)
            except ValueError: return None
        if code == b"404": return None
        time.sleep(4 * (i + 1))
    return None
def store(item):
    host, (name, cols, pages) = item
    seen = {}
    for col in cols:
        for pg in range(1, pages + 1):
            d = get(f"https://{host}/collections/{col}/products.json?limit=250&page={pg}")
            ps = (d or {}).get("products", [])
            for p in ps:
                p["_col"] = col; p.pop("body_html", None); seen.setdefault(p["id"], p)
            if len(ps) < 250: break
            time.sleep(.5)
    f = RAW / f"{host}.json"
    if seen or not f.exists():   # if a store fails today, keep yesterday's list
        f.write_text(json.dumps({"brand": name, "host": host, "products": list(seen.values())}))
    live = sum(any(v.get("available") for v in p["variants"]) for p in seen.values())
    print(f"{name}: {len(seen)} products, {live} in stock", flush=True)
if __name__ == "__main__":
    with ThreadPoolExecutor(10) as ex: list(ex.map(store, STORES.items()))
