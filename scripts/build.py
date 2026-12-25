#!/usr/bin/env python3
"""Turn raw/ store lists into one clean site/products.json."""
import json, re, random, pathlib, collections, sys, datetime
ROOT = pathlib.Path(__file__).resolve().parent.parent
def order(P, seed=5):
    rng = random.Random(seed); P = P[:]; rng.shuffle(P)
    def rotate(L, key):
        g = collections.OrderedDict()
        for x in L: g.setdefault(x[key], []).append(x)
        out = []; Q = list(g.values()); i = 0
        while len(out) < len(L):
            out += [q[i] for q in Q if i < len(q)]; i += 1
        return out
    cats = collections.OrderedDict((c, []) for c in ORDER)
    for x in P: cats[x["c"]].append(x)
    cats = {c: rotate(L, "b") for c, L in cats.items()}
    good = lambda x: x.get("k") or x["c"] in ("fragrances", "watches")
    front, ids, brands = [], set(), set()
    def add(x):
        if x["i"] not in ids: ids.add(x["i"]); front.append(x); brands.add(x["b"])
    for r in range(8):
        for c, L in cats.items():
            if c == "accessories" and r > 2 or c == "fabric" and r > 1: continue
            L2 = [x for x in L if x["i"] not in ids and good(x)]
            new = [x for x in L2 if x["b"] not in brands]
            if L2: add((new or L2)[0])
    for x in P:
        if x["b"] not in brands: add(x)
    sale = [x for x in P if x.get("w") and .4 <= 1 - x["p"] / x["w"] <= .75 and good(x) and x["c"] not in ("accessories", "fabric")]
    for x in rotate(sale, "b")[:200 - len(front)]: add(x)
    return front + [x for L in cats.values() for x in L if x["i"] not in ids]
ORDER = "tshirts shirts hoodies jackets jeans pants shorts eastern waistcoats suits fabric shoes watches fragrances accessories".split()
R = lambda s: re.compile(s, re.I)
SHOP = {"www.ndure.com":"shoes","servis.pk":"shoes","www.borjan.com.pk":None,"www.hushpuppies.com.pk":"shoes","www.urbansole.com.pk":"shoes",
 "en-pk.svestonwatches.com":"watches","timecheck.pk":"watches","timeporium.com":"watches","beater.pk":"watches","ecasiocentre.pk":"watches","lubachi.com":"watches",
 "scentsnstories.pk":"fragrances"}
SKIP = R(r"\bwom[ae]n|ladies|\bgirl|female|couple hero|\bboys?\b|\bkids?\b|infant|toddler|underwear|\bvests?\b|boxer|brief\b|trunk\b|shoe (care|cream|clean|brush|spray|shine|tree|horn)|cleaner|renovator|suede spray|sleepwear|night ?suit|loungewear|thermal|co-?ord set shirt|polish|insole|gift ?card|bundle|sample set|\btester|air fresh|perfume wax|lawn|\bdupatta|3 ?-?(pcs?|piece)s? unstitched|unstitched 3|bedsheet|\bear ?buds|charger|key ?chain|shaving|beard|shampoo|face ?wash|pocket perfume|watch box|strap only|suit cover|hanger|donation|test product")
RULES = [ # first match wins; tested on "title type"
 ("fragrances", R(r"perfume|fragrance|\battar|eau de|\bedp\b|\bedt\b|cologne|body (mist|spray)|deodorant")),
 ("accessories", R(r"\bsocks?\b|wallet|\bbelts?\b|\bcaps?\b|cufflink|cuff link|\bties?\b|bow ?tie|tie set|pocket square|scar(f|ves)|muffler|shawl|glove|sunglass|bag\b|bags\b|backpack|beanie|bracelet|\brings?\b|lapel|brooch|suspender|card holder|necklace|stole|accessor|\bhat\b|tie pin|chain")),
 ("watches", R(r"\bwatch(es)?\b")),
 ("shoes", R(r"shoe|sneaker|loafer|moccas|moccs|chappal|peshawari|sandal|slipper|\bslides?\b|slider|flip ?flop|\bboots?\b|slip ?-?on|lace ?-?up|trainers|oxford shoe|oxfords\b|derby|footwear|\bclogs?\b")),
 ("waistcoats", R(r"waist ?-?coat")),
 ("fabric", R(r"unstitched|\bfabric\b|ready to stitch|suiting")),
 ("eastern", R(r"pay?jama|pyjama|kurta|kameez|shalwar|qameez|jubba|sherwani|prince coat|kurti")),
 ("suits", R(r"blazer|tuxedo|(2|3|two|three|02|03)[ -]*(pcs?|piece)[ a-z]*suit|casual coat|formal suit|^suits?\b|\bsuits$|dress coat|coat pant")),
 ("jackets", R(r"jacket|\bcoat|parka|puffer|outerwear|bomber|gilet|windbreaker|shacket|overcoat|trench")),
 ("hoodies", R(r"hood|sweat ?-?shirt|sweater|cardigan|pullover|fleece top|mock ?neck|turtle|knitwear|\bjumper|zipper upper|\bupper\b")),
 ("jeans", R(r"jeans?\b|denim(?! (shirt|jacket))")),
 ("shorts", R(r"\bshorts?\b(?![ -]*sleeve)|bermuda")),
 ("pants", R(r"trouser|\bpants?\b|chino|jogger|cargo|\bbottoms?\b|pajama|pyjama|tights|culotte")),
 ("tshirts", R(r"t ?-?shirt|\btees?\b|polo|henley|tank|round neck|crew ?neck|jersey|activewear|\bknit\b")),
 ("shirts", R(r"shirt|woven|button down|oxford")),
]
COL = [("black","black|noir|jet"),("white","off ?-?white|white|ivory|cream|ecru|milk"),("grey","gr[ea]y|charcoal|silver|slate|ash|gunmetal|steel"),
 ("navy","navy|midnight"),("blue","blue|indigo|aqua|teal|turquoise|cobalt|denim|ferozi|sky"),("olive","olive|khakhi green|army|military|sage"),
 ("green","green|mint|emerald|pista"),("brown","brown|coffee|chocolate|camel|mustard|rust|tan|cognac|copper|mocha|espresso|walnut"),
 ("beige","beige|khaki|sand|stone|skin|fawn|taupe|oatmeal|biscuit"),("maroon","maroon|burgundy|wine|plum|mehroon"),("red","red|crimson"),
 ("pink","pink|peach|rose|salmon|coral"),("purple","purple|lilac|lavender|mauve|violet"),("yellow","yellow|lemon|gold(en)?"),("orange","orange")]
COL = [(n, R(r"\b(%s)\b" % p)) for n, p in COL]
def colour(*texts):
    for t in texts:
        best = None
        for n, r in COL:
            m = r.search(t or "")
            if m and (best is None or m.start() < best[0]): best = (m.start(), n)
        if best: return best[1]
    return ""
SIZE = R(r"^(xxs|xs|s|m|l|xl|xxl|2xl|3xl|small|medium|large|x-large|xx-large|x-small|\d{2}(\.5)?)\b")
NORM = {"small":"S","medium":"M","large":"L","x-large":"XL","xx-large":"XXL","2xl":"XXL","3xl":"3XL","x-small":"XS"}
def sizes(p):
    idx = next((i for i, o in enumerate(p.get("options", [])) if "size" in o["name"].lower()), None)
    out = []
    if idx is None: return out
    for v in p["variants"]:
        if not v.get("available"): continue
        s = (v.get(f"option{idx+1}") or "").strip(); m = SIZE.match(s)
        if m:
            s = m.group(1).lower(); s = NORM.get(s, s.upper())
            if s not in out: out.append(s)
    return out[:14]
def occasions(c, t, price):
    t = t.lower(); o = set(); has = lambda s: re.search(s, t)
    if c == "tshirts":
        if has("active|sport|dry|training|gym|muscle|performance|quick"): o |= {"gym"}
        else:
            o |= {"casual","university"}
            if has("polo") and not has("graphic|print|rugby"): o |= {"office"}
            elif has("basic|plain"): o |= {"gym"}
    elif c == "shirts": o |= {"office"} if has("formal|dress shirt|business") else {"casual","university"} | ({"office"} if has("oxford|plain|button") else set())
    elif c == "jeans": o |= {"casual","university"}
    elif c == "shorts": o |= {"casual"} if has("denim|jort|chino|cargo|linen") else {"casual","gym"}
    elif c == "pants":
        if has("jogger|track|active|sweat ?pant|fleece|terry"): o |= {"gym","university","casual"}
        elif has("formal|dress|tailored|suit"): o |= {"office","wedding"}
        elif has("chino|cotton pant|smart"): o |= {"office","casual","university"}
        else: o |= {"casual","university"}
    elif c == "hoodies": o |= {"office","casual","university"} if has("sweater|v-neck|cardigan|turtle") else {"casual","university"}
    elif c == "jackets": o |= {"casual","university"}
    elif c == "suits": o |= {"office","wedding"}
    elif c == "eastern":
        fancy = has("embroid|jacquard|sherwani|prince|silk|ceremon|formal|festive|luxury|velvet") and not has("semi")
        o |= {"eid"} | ({"wedding"} if fancy else {"casual"})
    elif c == "waistcoats": o |= {"wedding","eid"}
    elif c == "shoes":
        if has("peshawari|chappal"): o |= {"eid","wedding","casual"}
        elif has("sneaker|sport|athlei|running|trainer|jogger|walk"): o |= {"university","casual"} | ({"gym"} if has("sport|athlei|running|trainer|jogger|walk") else set())
        elif has("sandal"): o |= {"eid","casual"}
        elif has("slide|slipper|flip|clog"): o |= {"casual"}
        elif has("formal|dress|oxford|derby|lace|brogue"): o |= {"office","wedding"}
        elif has("moc|loafer|slip"): o |= {"office","casual","eid"}
        else: o |= {"casual","university"}
    elif c == "watches":
        if has(r"digital|sport|g-shock|smart|\bf-?91|\bws-|\bae-|\bw-\d|\bga-|\bgw|\bdw-|\bmcw|\bhda|\baeq"): o |= {"gym","university","casual"}
        else: o |= {"office","casual","wedding","eid"}
    elif c == "fragrances": o |= {"casual","eid","wedding","office","university"}
    return sorted(o)
def nice(s):
    s = re.sub(r"\s+", " ", re.sub(r"[®™]", "", s)).strip(" -|")
    s = re.sub(r"\s*-?\s*\(?\b(?=[A-Z0-9/-]*\d)(?=[A-Z0-9/-]*[A-Z])[A-Z0-9]{2,}[A-Z0-9/-]{4,}\)?$", "", s).strip(" -|(") or s
    s = re.sub(r"\b0(\d) Pcs", r"\1 Piece", s, flags=re.I)
    if s.isupper() and " " in s: s = s.title().replace("T-Shirt", "T-shirt").replace("'S", "'s")
    return s[:80]
GENERIC = R(r"^(unstitched|ready to wear|.*stitched (suit|cotton kurta shalwar)|kameez shalwar|men|regular fit .* suits|styling suits)$")
def convert(d):
    out = []
    for p in d["products"]:
        title, typ = p["title"], p.get("product_type") or ""
        text = f"{title} {typ}"; tags = p.get("tags") or []
        tags = tags if isinstance(tags, list) else tags.split(",")
        host = d["host"]
        if SKIP.search(text): continue
        if host in ("mtjonline.com",) and not R(r"\bmen|kameez|kurta|perfume|fragrance|waist|cap").search(text): continue
        vs = [v for v in p["variants"] if v.get("available") and float(v["price"] or 0) >= 150]
        if not vs or not p.get("images"): continue
        if host == "www.junaidjamshed.com" and len(vs) and R(r"\bset\b").search(title): continue
        c = SHOP.get(host) or next((n for n, r in RULES if r.search(title)), None) or next((n for n, r in RULES if r.search(typ)), None)
        if SHOP.get(host) == "shoes" and RULES[1][1].search(text) and not RULES[3][1].search(text): c = "accessories"
        if host == "saya.pk": c = "fabric" if "unstitched" in title.lower() else (c if c in ("waistcoats","shirts","tshirts","pants") else "eastern")
        if host == "www.alkaramstudio.com" and not c or c == "fabric" and "ready to wear" in title.lower(): c = "eastern"
        if host == "www.gulahmedshop.com" and typ == "Men" and R(r"suits?$").search(title.strip()): c = "eastern"
        if host == "www.gulahmedshop.com" and c == "eastern" and any("unstitched" in t.lower() for t in tags) and not p["options"][0]["name"].lower().startswith("men"): c = "fabric"
        if c == "waistcoats" and R(r"kameez|shalwar|kurta|waistcoat suit").search(title): c = "eastern"
        if host == "zellbury.com" and not c and R(r"cotton suit|wash & wear suit").search(title): c = "fabric"
        if not c: 
            REJ[d["brand"]] += 1; EX.setdefault(d["brand"], []).append(title); continue
        v = vs[0]; price = round(float(v["price"])); was = round(float(v.get("compare_at_price") or 0))
        fi = v.get("featured_image") or {}
        img = (fi.get("src") or p["images"][0]["src"]).split("?")[0]
        ci = next((i for i, o in enumerate(p.get("options", [])) if "colo" in o["name"].lower()), None)
        cv = v.get(f"option{ci+1}") if ci is not None else ""
        k = colour(cv, title, p["handle"].replace("-", " "), *[t for t in tags if len(t) < 20][:12]) if c != "fragrances" else ""
        if c in ("shoes","eastern","jackets","suits") and price < {"shoes":600,"eastern":1000,"jackets":1500,"suits":4000}[c]: continue
        name = nice(title)
        if GENERIC.match(name) and typ and typ.lower() not in ("men","solid","salt",""): name = nice(typ).title()
        if k and c in ("eastern","fabric","shoes") and not colour(name): name = f"{k.title()} {name}"
        brand = d["brand"]
        if c == "watches" and host in ("ecasiocentre.pk","lubachi.com","timeporium.com") and " " not in title.strip():
            name = f"{(p.get('vendor') or 'Casio').title() if (p.get('vendor') or '').lower() in ('casio','citizen','seiko','q&q') else 'Casio'} {title.strip()}"
        # is this eastern item a full suit (top and bottom)?
        full = 1 if (c == "eastern" and R(r"suit|shalwar|(kurta|kameez).*(pay?jama|pyjama|trouser)").search(text)) or (c == "suits" and R(r"suit").search(title)) else 0
        it = dict(i=f"{p['id']}", b=brand, n=name, p=price, c=c, u=f"https://{host}/products/{p['handle']}?variant={v['id']}", m=img, o=occasions(c, text + " " + (" ".join(tags) if c in ("watches","eastern") else ""), price))
        if was > price: it["w"] = was
        if k: it["k"] = k
        s = sizes(p) if c not in ("watches","fragrances","accessories","fabric") else []
        if s: it["s"] = s
        if full: it["f"] = 1
        out.append(it)
    return out
REJ = collections.Counter(); EX = {}
if __name__ == "__main__":
    allp = []; seen = set()
    for f in sorted((ROOT / "raw").glob("*.json")):
        for it in convert(json.loads(f.read_text())):
            if it["m"] in seen: continue
            seen.add(it["m"]); allp.append(it)
    if len(allp) < 3000: sys.exit("Too few products, keeping the old list")
    allp = order(allp)
    (ROOT / "site").mkdir(exist_ok=True)
    (ROOT / "site/products.json").write_text("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in allp) + "\n]")
    n = len(allp); (ROOT / "site/meta.json").write_text(json.dumps([{"updated": datetime.date.today().isoformat(), "total": n, "shown": n, "stores": len({x["b"] for x in allp})}]))
    print(len(allp), collections.Counter(x["c"] for x in allp).most_common())
    print("occasions", collections.Counter(o for x in allp for o in x["o"]))
    print("no colour", collections.Counter(x["c"] for x in allp if "k" not in x))
    print("rejected", {b: (n, EX[b][:7]) for b, n in REJ.most_common()})
