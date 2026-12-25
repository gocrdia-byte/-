// Дані з Supabase. Якщо не налаштовано або таблиці порожні, працює стара Google Таблиця.
(() => {
  if (!window.supabase || !CFG.url) return;
  const db = supabase.createClient(CFG.url, CFG.key), KEY = "bezpechne_settings";
  const all = async t => { let o = []; for (let i = 0;; i += 1000) { const { data, error } = await db.from(t).select("*").order("id").range(i, i + 999); if (error) throw error; o.push(...data); if (data.length < 1000) return o; } };
  const ru = (rows, map) => rows.map(r => Object.fromEntries(Object.entries(map).map(([k, c]) => [k, r[c] || ""])));
  const oldData = loadData;
  loadData = async () => {
    try {
      const [n, r, hr, c] = await Promise.all(["npa", "regions", "hromady", "contacts"].map(all));
      const data = buildData(ru(n, { "Сфера": "topic", "Назва": "title", "Номер": "number", "Посилання": "url" }), ru(r, { ID: "id", "Назва": "name" }),
        ru(hr, { ID: "id", "Район_ID": "region_id", "Назва": "name" }),
        ru(c, { "Громада_ID": "hromada_id", "Установа": "name", "Категорія": "cat", "Телефон": "phone", Email: "email", "Примітка": "note", "Район": "district", "Рівень": "level", "Адреса": "address" }));
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
      return { data, offline: false };
    } catch (e) { return oldData(); }
  };
  loadNews_ = async () => { try { return await all("news"); } catch (e) { return []; } };
  loadFamily_ = async () => { try { return (await all("family_forms")).map(x => ({ name: x.name, desc: x.description || "", note: x.note || "" })); } catch (e) { return null; } };

  const preview = new URLSearchParams(location.search).has("preview");
  const q = s => document.querySelector(s);
  const bar = document.body.appendChild(document.createElement("marquee"));
  const view = document.getElementById("view");
  const top = document.createElement("div"), bottom = document.createElement("div");
  const foot = document.createElement("div"); foot.className = "zone-foot";
  view.before(top); view.after(bottom); q("footer.legal").append(foot);
  const base = TABS.slice(), origRender = renderTabs;
  const defaults = [q(".ttl .t").innerHTML, q(".ttl .s").textContent, q(".tile img")?.src];
  let cfg = {};
  const safe = u => /^(https?:|tel:|mailto:|data:image\/)/i.test(u || "") ? u : "";
  function block(b) {
    const el = (t, p) => Object.assign(document.createElement(t), p);
    if (b.type === "partner") {
      const a = el("a", { target: "_blank", rel: "noopener", style: "display:block;text-decoration:none;color:#2B0B6F;font-weight:700" });
      if (safe(b.url)) a.href = b.url;
      const src = b.img?.startsWith("partners/") ? b.img : safe(b.img);
      if (src) a.append(el("img", { src, alt: b.text || "", style: "max-width:100%;height:auto;background:#fff;border-radius:10px" }));
      a.append(el("div", { textContent: b.text || "" }));
      return a;
    }
    if (b.type === "heading") return el("h2", { textContent: b.text || "" });
    if (b.type === "image") return el("img", { src: safe(b.img || b.url), alt: b.text || "", style: "width:100%;border-radius:10px;display:block;margin:8px 0" });
    if (b.type === "button") return el("a", { className: "btn", textContent: b.text || "", href: safe(b.url), target: "_blank", rel: "noopener", style: "display:block;text-align:center;margin:8px 0" });
    return el("div", { className: b.type === "card" ? "card" : "", textContent: b.text || "", style: "white-space:pre-wrap;margin:8px 0" });
  }
  function item(b) {
    const box = document.createElement("div"), side = b.align || "center";
    box.style.cssText = "box-sizing:border-box;padding:4px;width:" + (b.w || 100) + "%;text-align:" + side +
      ";margin-left:" + (side === "left" ? "0" : "auto") + ";margin-right:" + (side === "right" ? "0" : "auto");
    box.append(block(b));
    if (preview) {
      const i = cfg.blocks.indexOf(b);
      box.dataset.i = i; box.draggable = true; box.style.cursor = "move"; box.style.outline = "1px dashed #6A3FD1";
      box.firstChild.style.pointerEvents = "none";
      box.ondragstart = e => e.dataTransfer.setData("text", String(i));
      box.onclick = () => parent.postMessage({ select: i }, location.origin);
    }
    return box;
  }
  const screen = () => [state.tab, state.region, state.hromada, state.district, state.cat, state.chapter, state.algRole, state.npaTopic, state.oblast || ""].filter(Boolean).join("/");
  function blocks() {
    const list = state.docId ? [] : (cfg.blocks || []).filter(b => (b.tab === state.tab || b.tab === "*") && (!b.screen || b.screen === screen()));
    for (const [zone, pos] of [[top, "top"], [bottom, "bottom"], [foot, "footer"]]) {
      const own = list.filter(b => (b.pos || "bottom") === pos);
      zone.style.cssText = "display:flex;flex-wrap:wrap;align-items:center" + (pos !== "footer" && own.length ? ";padding:0 16px" : "") +
        (preview ? ";min-height:44px;border:2px dashed #FF5B7F;margin:4px" : "");
      zone.replaceChildren(...own.map(item));
      if (pos === "footer" && own.some(b => b.type === "partner")) {
        const t = document.createElement("div"); t.textContent = cfg.partnersTitle || ""; t.style.cssText = "width:100%;font-weight:700;color:#2B0B6F";
        zone.prepend(t);
      }
      if (preview) {
        zone.ondragover = e => e.preventDefault();
        zone.ondrop = e => {
          e.preventDefault();
          const r = zone.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, target = e.target.closest("[data-i]");
          parent.postMessage({ move: { from: +e.dataTransfer.getData("text"), before: target ? +target.dataset.i : null, pos, align: x < 0.33 ? "left" : x > 0.67 ? "right" : "center" } }, location.origin);
        };
      }
    }
    if (String(state.tab).startsWith("c_")) queueMicrotask(() => view.replaceChildren());
  }
  renderTabs = () => { origRender(); blocks(); };
  // Свої тексти з конструктора: cfg.texts[оригінал] = новий ("" — прибрати)
  function texts() {
    const w = document.createTreeWalker(view, NodeFilter.SHOW_TEXT), found = [];
    for (let n; (n = w.nextNode());) {
      const p = n.parentElement;
      if (p.closest("option,textarea,svg,[data-own],.card:has(a.call)")) continue;
      n.orig ??= n.nodeValue;
      const key = n.orig.trim();
      if (!/\p{L}|\d/u.test(key)) continue;
      found.push(key);
      const own = (cfg.texts || {})[key], next = own === undefined ? n.orig : own;
      if (n.nodeValue !== next) n.nodeValue = next;
      if (own === "") { p.style.display = "none"; p.dataset.off = 1; }
      else if (p.dataset.off) { p.style.display = ""; delete p.dataset.off; }
    }
    return [...new Set(found)];
  }
  // Повідомляє конструктору, який екран відкрито на телефоні
  function report() {
    const found = texts();
    if (!preview) return;
    const { tab, region, hromada, district, cat } = state;
    const at = { tab, texts: found, screen: screen(), title: view.querySelector("h2")?.textContent || "" };
    if (tab === "sub" && DATA && !state.oblast && !cat) {
      at.key = pageKey();
      const g = DATA.regions.flatMap(r => r.hromady).find(x => x.id === hromada);
      if (g) {
        const pool = g.contacts.filter(c => district ? inDistrict(c, district) : !dl(c.district).length);
        const all = [...new Set([...(g.city || []), ...((structOf().subdistricts || {})[g.id] || []), ...g.contacts.flatMap(c => dl(c.district))])];
        at.hid = g.id;
        at.subs = district ? [] : all;
        at.cats = [...MAIN_CATS, ...(!district && subdistricts(g).length ? ["__districts"] : FOLDER_CATS)];
        at.empty = at.cats.filter(c => c !== "__districts" && !pool.some(x => subCat(x) === c));
      }
    }
    parent.postMessage({ at }, location.origin);
  }
  new MutationObserver(() => queueMicrotask(report)).observe(view, { childList: true, subtree: true });
  async function apply(v) {
    cfg = v;
    window.APP_STRUCT = v.structure || {};
    if (q(".partners")) q(".partners").style.display = v.seeded ? "none" : "";
    q(".tile").parentElement.style.flexDirection = v.logoSide === "right" ? "row-reverse" : "";
    bar.setAttribute("scrollamount", v.tickerSpeed || 6);
    const list = v.tabs ? v.tabs.filter(t => t.on).map(t => { const b = base.find(x => x[0] === t.id); return (b || t.id.startsWith("c_")) && [t.id, t.label, (b || base[4])[2]]; }).filter(Boolean) : base;
    TABS.splice(0, TABS.length, ...list);
    if (v.title) q(".ttl .t").textContent = v.title; else q(".ttl .t").innerHTML = defaults[0];
    q(".ttl .s").textContent = v.subtitle || defaults[1];
    if (q(".tile img")) q(".tile img").src = v.logo || defaults[2];
    let text = v.ticker;
    if (!text) text = (await loadNews_().catch(() => [])).map(n => n.title).join("   •   ");
    bar.textContent = text || "";
    const show = v.tickerOn !== false && !!text, up = v.tickerPos === "top";
    bar.style.cssText = "background:#2B0B6F;color:#fff;padding:7px 0;left:0;right:0;z-index:50;border:0 solid #FF5B7F;display:" + (show ? "block" : "none") +
      (up ? ";position:sticky;top:0;border-bottom-width:3px" : ";position:fixed;border-top-width:3px");
    if (up) document.body.prepend(bar); else document.body.append(bar);
    document.body.style.paddingBottom = show && !up ? "44px" : "";
    renderTabs();
    placeTicker();
    if (state.tab === "sub" && typeof render === "function") render();
    report();
  }
  // Нижня стрічка стає НАД меню вкладок (телефон), а на широкому екрані — біля нижнього краю
  function placeTicker() {
    if (bar.style.position !== "fixed") return;
    const t = document.getElementById("tabs"), over = getComputedStyle(t).position === "fixed";
    bar.style.bottom = (over ? t.offsetHeight : 0) + "px";
    bar.style.paddingBottom = over ? "7px" : "calc(7px + env(safe-area-inset-bottom, 0px))";
  }
  addEventListener("resize", placeTicker);
  new ResizeObserver(placeTicker).observe(document.getElementById("tabs"));
  async function refresh() {
    if (preview) return;
    let v;
    try { const { data, error } = await db.from("app_settings").select("value").eq("id", "app").single(); if (error) throw error; v = data.value; localStorage.setItem(KEY, JSON.stringify(v)); }
    catch (e) { v = JSON.parse(localStorage.getItem(KEY) || "{}"); }
    await apply(v);
  }
  if (preview) {
    addEventListener("message", async e => {
      if (e.origin !== location.origin || !e.data?.draft) return;
      if (state.tab !== e.data.tab) { state.tab = e.data.tab; state.docId = null; render(); }
      await apply(e.data.draft);
    });
    parent.postMessage("ready", location.origin);
  }
  refresh();
  let timer;
  db.channel("content").on("postgres_changes", { event: "*", schema: "public" }, () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      NEWS_CACHE = null; FAMILY_CACHE = null;
      DATA = (await loadData()).data;
      await refresh();
      // не перемальовуємо, поки людина заповнює документ
      if (state.tab !== "forms" && !state.docId) render();
    }, 1500);
  }).subscribe();
})();
