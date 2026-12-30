"""Помічник, етап 1 (без ШІ): знаходить сайти громад і порівнює контакти."""
import json, os, re, sys, time, pathlib, requests
from urllib.parse import urljoin, urlparse
from bs4 import BeautifulSoup
from ddgs import DDGS

HERE = pathlib.Path(__file__).parent
if os.environ.get("AI_TOKEN"):  # запуск на GitHub: адреса й публічний ключ із config.js
    cfg = (HERE.parent / "www" / "config.js").read_text(encoding="utf-8")
    S = {"url": re.search(r"https://[a-z0-9]+\.supabase\.co", cfg).group(),
         "key": re.search(r"""["'](sb_publishable_[^"']+|eyJ[^"']+)["']""", cfg).group(1),
         "token": os.environ["AI_TOKEN"].strip()}
else:
    S = json.loads((HERE / "settings.json").read_text(encoding="utf-8-sig"))
LOG = []

def say(*a):
    LOG.append(" ".join(str(x) for x in a))
    print(LOG[-1], flush=True)
H = {"apikey": S["key"]}
PHONE = re.compile(r"(?<!\d)(?:\+?38)?[\s(\-]*0(?:[\s()\-]*\d){9}(?!\d)")
MAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
KINDS = {"дітей": r"служб\w* у справах дітей", "поліц": r"поліц\w*"}

def api(path, body=None):
    u = f'{S["url"]}/rest/v1/{path}'
    r = requests.get(u, headers=H, timeout=30) if body is None else requests.post(u, headers=H, json=body, timeout=30)
    r.raise_for_status()
    return r.json() if r.text else None

def rpc(name, **kw):
    return api("rpc/" + name, {"t": S["token"], **kw})

def digits(s):
    return re.sub(r"\D", "", s)[-10:]

def page(url):
    r = requests.get(url, timeout=20, headers={"User-Agent": "CSI-helper (public data check)"})
    r.raise_for_status()
    if "html" not in r.headers.get("content-type", ""):
        return None
    return BeautifulSoup(r.content, "html.parser")

def official(url):
    return (urlparse(url).hostname or "").endswith(".gov.ua")

def find_site(name):
    for x in DDGS().text(f"{name} громада офіційний сайт Дніпропетровська область", region="ua-uk", max_results=8):
        url, title = x["href"], x["title"]
        if official(url):
            root = "{0.scheme}://{0.netloc}/".format(urlparse(url))
            stem = name.split()[0][:5].lower()
            return root, title, stem in title.lower() and ("громад" in title.lower() or "рада" in title.lower())

def crawl(root):
    seen, queue, out = set(), [root], []
    while queue and len(seen) < 12:
        url = queue.pop(0)
        if url in seen:
            continue
        seen.add(url)
        try:
            soup = page(url)
        except requests.RequestException:
            continue
        if not soup:
            continue
        for a in soup.find_all("a", href=True):
            link = urljoin(url, a["href"]).split("#")[0]
            if urlparse(link).netloc == urlparse(root).netloc and re.search(r"контакт|служб|дітей|поліц|структур", a.get_text(" "), re.I):
                queue.append(link)
        out.append((url, soup.get_text(" ", strip=True)))
        time.sleep(1)
    return out

def compare(contact, pages):
    label = f'{contact.get("cat") or ""} {contact.get("name") or ""}'.lower()
    kind = next((rx for k, rx in KINDS.items() if k in label), None)
    if not kind:
        return []
    found = []
    everything = " ".join(t for _, t in pages)
    for field, rx, norm in (("phone", PHONE, digits), ("email", MAIL, str.lower)):
        old = contact.get(field) or ""
        known = [norm(v) for v in rx.findall(old)]
        present = {norm(v) for v in rx.findall(everything)}
        if any(k in present for k in known):
            continue  # наші дані досі є на сайті
        options = {}
        for url, text in pages:
            for m in re.finditer(kind, text, re.I):
                part = text[m.start():m.start() + 300]
                v = rx.search(part)
                if v:
                    options.setdefault(norm(v.group()), (v.group().strip(), url, part))
        for new, url, part in list(options.values())[:2]:
            found.append((field, old, new, url, part))
    return found

def main():
    if "--scheduled" in sys.argv and not rpc("ai_due"):
        return print("Ще не час")
    names = {g["id"]: g["name"] for g in api("hromady?select=id,name")}
    contacts = api("contacts?select=id,hromada_id,name,cat,phone,email&limit=5000")
    sources = {s["hromada_id"]: s for s in rpc("ai_list_sources")}
    for hid, name in names.items():
        try:
            src = sources.get(hid)
            if not src:
                hit = find_site(name)
                if not hit:
                    say("Сайт не знайдено:", name)
                    continue
                url, title, sure = hit
                rpc("ai_save_source", hid=hid, u=url, ttl=title, sure=sure)
                src = {"url": url, "confirmed": sure or None}
                time.sleep(3)
            if src["confirmed"] is not True or not official(src["url"]):
                say(name, "— сайт не підтверджено" if src["confirmed"] is None else "— сайт відхилено")
                continue
            pages = crawl(src["url"])
            count = 0
            for c in contacts:
                if c["hromada_id"] == hid:
                    for field, old, new, url, part in compare(c, pages):
                        rpc("ai_propose", cid=c["id"], f=field, o=old, n=new, u=url, s=part)
                        count += 1
            say(f"{name}: сторінок {len(pages)}, розбіжностей {count}")
        except Exception as e:
            say(name, "— помилка:", e)
        rpc("ai_report", txt="\n".join(LOG[::-1]))
    rpc("ai_report", txt="Завершено.\n" + "\n".join(LOG))

if __name__ == "__main__":
    main()
