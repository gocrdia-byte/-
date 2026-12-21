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
        ru(c, { "Громада_ID": "hromada_id", "Установа": "name", "Категорія": "cat", "Телефон": "phone", Email: "email", "Примітка": "note", "Район": "district", "Рівень": "level" }));
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
      return { data, offline: false };
    } catch (e) { return oldData(); }
  };
  loadNews_ = async () => { try { return await all("news"); } catch (e) { return []; } };
  loadFamily_ = async () => { try { return (await all("family_forms")).map(x => ({ name: x.name, desc: x.description || "", note: x.note || "" })); } catch (e) { return null; } };

  const preview = new URLSearchParams(location.search).has("preview");
  const bar = document.body.appendChild(document.createElement("marquee"));
  const view = document.getElementById("view");
  const top = document.createElement("div"), bottom = document.createElement("div");
  view.before(top); view.after(bottom);
  const base = TABS.slice(), origRender = renderTabs, q = s => document.querySelector(s);
  const defaults = [q(".ttl .t").innerHTML, q(".ttl .s").textContent, q(".tile img")?.src];
  let cfg = {};
  const safe = u => /^(https?:|tel:|mailto:|data:image\/)/i.test(u || "") ? u : "";
  function block(b) {
    const el = (t, p) => Object.assign(document.createElement(t), p);
    if (b.type === "heading") return el("h2", { textContent: b.text || "" });
    if (b.type === "image") return el("img", { src: safe(b.url), alt: b.text || "", style: "width:100%;border-radius:10px;display:block;margin:8px 0" });
    if (b.type === "button") return el("a", { className: "btn", textContent: b.text || "", href: safe(b.url), target: "_blank", rel: "noopener", style: "display:block;text-align:center;margin:8px 0" });
    return el("div", { className: b.type === "card" ? "card" : "", textContent: b.text || "", style: "white-space:pre-wrap;margin:8px 0" });
  }
  function blocks() {
    const list = state.docId ? [] : (cfg.blocks || []).filter(b => b.tab === state.tab);
    for (const [box, pos] of [[top, "top"], [bottom, "bottom"]]) {
      box.style.padding = list.length ? "0 16px" : "0";
      box.replaceChildren(...list.filter(b => (b.pos || "bottom") === pos).map(block));
    }
    if (String(state.tab).startsWith("c_")) queueMicrotask(() => view.replaceChildren());
  }
  renderTabs = () => { origRender(); blocks(); };
  async function apply(v) {
    cfg = v;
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
      (up ? ";position:sticky;top:0;border-bottom-width:3px" : ";position:fixed;bottom:0;border-top-width:3px");
    if (up) document.body.prepend(bar); else document.body.append(bar);
    document.body.style.paddingBottom = show && !up ? "44px" : "";
    renderTabs();
  }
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
