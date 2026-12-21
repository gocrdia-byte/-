// Дані з Supabase. Якщо не налаштовано або таблиці порожні, працює стара Google Таблиця.
(() => {
  if (!window.supabase || !CFG.url) return;
  const db = supabase.createClient(CFG.url, CFG.key), KEY = "bezpechne_settings";
  const all = async t => { let o = []; for (let i = 0;; i += 1000) { const { data, error } = await db.from(t).select("*").order("id").range(i, i + 999); if (error) throw error; o.push(...data); if (data.length < 1000) return o; } };
  const ru = (rows, map) => rows.map(r => Object.fromEntries(Object.entries(map).map(([k, c]) => [k, r[c] || ""])));
  const oldData = loadData, oldNews = loadNews_, oldFamily = loadFamily_;
  loadData = async () => {
    try {
      const [n, r, hr, c] = await Promise.all(["npa", "regions", "hromady", "contacts"].map(all));
      if (!c.length || !r.length || !hr.length || !n.length) return oldData();
      const data = buildData(ru(n, { "Сфера": "topic", "Назва": "title", "Номер": "number", "Посилання": "url" }), ru(r, { ID: "id", "Назва": "name" }),
        ru(hr, { ID: "id", "Район_ID": "region_id", "Назва": "name" }),
        ru(c, { "Громада_ID": "hromada_id", "Установа": "name", "Категорія": "cat", "Телефон": "phone", Email: "email", "Примітка": "note", "Район": "district", "Рівень": "level" }));
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
      return { data, offline: false };
    } catch (e) { return oldData(); }
  };
  loadNews_ = async () => { try { const d = await all("news"); if (d.length) return d; } catch (e) {} return oldNews(); };
  loadFamily_ = async () => { try { const d = await all("family_forms"); if (d.length) return d.map(x => ({ name: x.name, desc: x.description || "", note: x.note || "" })); } catch (e) {} return oldFamily(); };

  const bar = document.body.appendChild(document.createElement("marquee"));
  bar.style.cssText = "position:fixed;left:0;right:0;bottom:0;background:#2B0B6F;color:#fff;padding:7px 0;border-top:3px solid #FF5B7F;z-index:50;display:none";
  const base = TABS.slice();
  function apply(v) {
    if (v.tabs) TABS.splice(0, TABS.length, ...v.tabs.filter(t => t.on).map(t => { const b = base.find(x => x[0] === t.id); return b && [t.id, t.label, b[2]]; }).filter(Boolean));
    const q = s => document.querySelector(s);
    if (v.title) q(".ttl .t").textContent = v.title;
    if (v.subtitle) q(".ttl .s").textContent = v.subtitle;
    if (v.logo && q(".tile img")) q(".tile img").src = v.logo;
    renderTabs();
  }
  async function refresh() {
    let v = {};
    try { const { data, error } = await db.from("app_settings").select("value").eq("id", "app").single(); if (error) throw error; v = data.value; localStorage.setItem(KEY, JSON.stringify(v)); }
    catch (e) { v = JSON.parse(localStorage.getItem(KEY) || "{}"); }
    apply(v);
    let text = v.ticker;
    if (!text) text = (await loadNews_().catch(() => [])).map(n => n.title).join("   •   ");
    bar.textContent = text || "";
    bar.style.display = v.tickerOn !== false && text ? "block" : "none";
    document.body.style.paddingBottom = bar.style.display === "none" ? "" : "44px";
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
