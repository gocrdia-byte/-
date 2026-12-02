// ===== РОЗДІЛ «ПОВІДОМЛЕННЯ ПРО НАСИЛЬСТВО» =====
// Дані заповнюються і зберігаються тільки в пам’яті телефона під час роботи.
// Після відправки дані очищаються. Журналу в застосунку немає.

// Постійні адресати (однакові для всієї країни або області). Адреси вносяться після уточнення.
const FIXED_RECIPIENTS = [
  { name: "Державна служба України у справах дітей", email: "info@dsusd.gov.ua" },
  { name: "Головне управління Національної соціальної сервісної служби у Дніпропетровській області", email: "info@dp.nssu.gov.ua" }
];

// Адреса таблиці-журналу (Google Apps Script). Порожній рядок — журнал не веде.
const LOG_URL = "https://script.google.com/macros/s/AKfycbxicWVVk5lTVFuIXfFFpyInc8Yh50j4MLUmV2kcCIEetPewfQn5Tmty413CIHyE4H1H/exec";

const CONSENT = [
  "Я розумію, що Система не надсилає підготовлений документ жодному органу і що я маю подати його самостійно.",
  "Я розумію, що підготовка документа в Системі не є зверненням до органу та не гарантує вжиття заходів.",
  "Я розумію, що дані, які я вношу до документа, залишаються на моєму пристрої, а Громадська спілка «ЦЕНТР СУСПІЛЬНИХ ІНІЦІАТИВ» їх не отримує.",
  "Мені відомо, що за завідомо неправдиве повідомлення про вчинення кримінального правопорушення передбачена відповідальність згідно зі статтею 383 Кримінального кодексу України.",
  "Я не буду оприлюднювати документ і персональні дані дитини у відкритому доступі.",
  "У разі безпосередньої небезпеки для дитини я негайно зателефоную за номерами екстреної допомоги."
];

const CAT_POLICE = "Поліція";
const CAT_SERVICE = "Служба у справах дітей";
const CAT_OTHER = ["Освіта", "Соціальний захист", "Охорона здоров’я", "Інші суб’єкти"];

const CHILD_STATUS = ["Дитина з інвалідністю", "Дитина-сирота", "Дитина, позбавлена батьківського піклування"];
const SIGNS = ["Тілесні ушкодження", "Страх, уникання контакту", "Розповіді про образи або тиск"];
const MEASURES = [
  "Поінформовано відповідальну особу закладу",
  "Поінформовано батьків або інших законних представників",
  "Поінформовано службу у справах дітей",
  "Поінформовано уповноважений підрозділ Національної поліції"
];

const SCENARIOS = {
  A: { title: "Насильство виявлено в закладі, установі чи організації", short: "У закладі" },
  B: { title: "Насильство виявлено поза закладом", short: "Поза закладом" }
};

let FS = freshState();
function freshState() {
  return { view: "menu", scenario: null, pick: "region", regionId: null, hromadaId: null,
           instId: "", instOther: "", district: "", values: {}, error: "", stage1Done: false, stage2Done: false, consent: [] };
}

// Стилі розділу додаються з цього файлу
(function addFormsStyles() {
  const css = `
    .fld{margin:12px 0}
    .fl-label{display:block;font-weight:600;font-size:14px;color:#2A0051;margin-bottom:4px}
    .fin{width:100%;border:1px solid #E3DAF2;border-radius:8px;padding:10px;font:14px Montserrat,system-ui,sans-serif;background:#fff;color:#1A1208}
    textarea.fin{min-height:110px;resize:vertical}
    .chk{display:block;font-size:14px;margin:6px 0;line-height:1.4}
    .chk input{transform:scale(1.2);margin-right:8px}
    button.btn{width:100%;border:0;font:600 15px Montserrat,system-ui,sans-serif;cursor:pointer;display:block;text-align:center;background:#2A0051;color:#fff;border-radius:10px;padding:12px;margin:12px 0}
    button.btn.ghost{background:#EADCFF;color:#2A0051}
    .doc{background:#fff;border:1px solid #E3DAF2;border-radius:6px;padding:18px;font-size:13px;line-height:1.5;color:#000;margin:10px 0}
    .doc h3{font-size:14px;text-align:center;margin:14px 0}
    .doc h4{font-size:13px;margin:14px 0 4px}
    .doc .ref{font-size:10px;text-align:right;color:#444}
    .doc .inst{border-bottom:1px solid #000;text-align:center;padding:4px 0;margin-top:10px}
    .doc .cap{text-align:center;font-size:10px;color:#444}
    .doc .dl{margin:3px 0}
    .doc .dv{font-weight:600}
    .err{background:#FFF6F7;border:1px solid #F6D0D4;border-radius:10px;padding:10px 12px;margin:10px 0;font-size:13.5px;color:#B0202A}
    .stage{border-left:4px solid #6E3FB3;background:#F3EEFA;border-radius:10px;padding:12px 14px;margin:12px 0}
    .stage b{color:#2A0051}
    .stage small{display:block;font-size:13px;color:#5E5673;margin-top:4px;line-height:1.45}
    .sc{background:#fff;border:1px solid #E3DAF2;border-left:4px solid #6E3FB3;border-radius:12px;padding:14px 16px;margin:9px 0;cursor:pointer}
    .sc b{display:block;font-size:15px}
    .sc small{display:block;color:#5E5673;font-size:13px;margin-top:4px;line-height:1.45}
  `;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.append(st);
})();

// ----- допоміжні -----
function fsHromadaCtx() {
  if (!DATA || !FS.hromadaId) return null;
  for (const r of DATA.regions) {
    const g = r.hromady.find(x => x.id === FS.hromadaId);
    if (g) return { region: r, hromada: g };
  }
  return null;
}
// Контакти громади: загальні (без району) + контакти обраного району міста
function fsContacts(cats) {
  const ctx = fsHromadaCtx();
  if (!ctx) return [];
  return ctx.hromada.contacts.filter(c => cats.includes(c.cat) && (!c.district || c.district === FS.district));
}
// Заклади для вибору в етапі 2: усі контакти громади (і району, якщо обрано),
// крім поліції та служби у справах дітей. Категорія не відсікає заклад.
function fsInstitutions() {
  const ctx = fsHromadaCtx();
  if (!ctx) return [];
  return ctx.hromada.contacts.filter(c =>
    c.cat !== CAT_POLICE && c.cat !== CAT_SERVICE &&
    (!c.district || c.district === FS.district));
}
function fsDistricts() {
  const ctx = fsHromadaCtx();
  if (!ctx) return [];
  return [...new Set(ctx.hromada.contacts.map(c => c.district).filter(Boolean))];
}
function fsInstitutionName() {
  if (FS.instId === "other") return FS.instOther.trim();
  const c = fsInstitutions().find(x => x.name === FS.instId);
  return c ? c.name : "";
}
function fsInstitutionEmail() {
  if (FS.instId === "other") return "";
  const c = fsInstitutions().find(x => x.name === FS.instId);
  return c ? (c.email || "") : "";
}
function fsVal(x) { return (x && String(x).trim()) || "________________"; }
function fsLine(label, value) {
  return h("div", { class: "dl" }, label + ": ", h("span", { class: "dv" }, value));
}
function fsChecks(k, opts) {
  const v = FS.values;
  const sel = v[k] || [];
  const rows = opts.map(o => h("div", { class: "dl" }, (sel.includes(o) ? "[X] " : "[  ] ") + o));
  if (v[k + "_other"]) rows.push(h("div", { class: "dl" }, "[X] Інше: " + v[k + "_other"]));
  return rows;
}
function fsName(a, b, c) {
  return [a, b, c].filter(x => x && String(x).trim()).join(" ") || "________________";
}
function fsAddrRows(list) {
  return list.map(r => h("div", { class: "dl" }, r.name + " — " + (r.email || "адресу уточнюється")));
}
function fsRecipientsStage1() {
  const police = fsContacts([CAT_POLICE]).map(c => ({ name: c.name, email: c.email }));
  const service = fsContacts([CAT_SERVICE]).map(c => ({ name: c.name, email: c.email }));
  return [...police, ...service, ...FIXED_RECIPIENTS];
}

// Спільна частина даних для обох документів
function fsBody() {
  const v = FS.values;
  return [
    h("h4", {}, "1. Інформація про дитину"),
    fsLine("Прізвище, ім’я, по батькові", fsName(v.child_last, v.child_first, v.child_mid)),
    fsLine("Вік дитини", fsVal(v.child_age)),
    h("div", { class: "dl" }, "Соціальний статус:"),
    ...fsChecks("child_status", CHILD_STATUS),
    h("h4", {}, "2. Особа, яка повідомляє"),
    fsLine("Прізвище, ім’я, по батькові", fsName(v.rep_last, v.rep_first, v.rep_mid)),
    fsLine("Найменування посади", fsVal(v.rep_pos)),
    fsLine("Контактний телефон", fsVal(v.rep_phone)),
    h("h4", {}, "3. Опис ситуації"),
    h("div", { class: "dl" }, fsVal(v.desc)),
    h("h4", {}, "4. Ознаки насильства / поведінка дитини"),
    ...fsChecks("signs", SIGNS),
    h("h4", {}, "5. Вжиті заходи"),
    ...fsChecks("measures", MEASURES)
  ];
}

// Документ етапу 1: лист до поліції, служби і двох постійних адресатів
function fsDoc1() {
  const v = FS.values;
  const ctx = fsHromadaCtx();
  return h("div", { class: "doc", id: "fs-doc1" },
    h("div", { class: "ref" }, "Етап 1. Повідомлення органам"),
    h("div", { class: "dl" }, "Кому:"),
    ...fsAddrRows(fsRecipientsStage1()),
    h("h3", {}, "ПОВІДОМЛЕННЯ про виявлений випадок насильства або жорстокого поводження з дитиною"),
    fsLine("Дата події або виявлення", fsVal(v.event_date)),
    fsLine("Громада", ctx ? ctx.hromada.name : "________________"),
    ...(FS.district ? [fsLine("Район міста", FS.district)] : []),
    fsLine("Місце виявлення", FS.scenario === "A"
      ? "у закладі, установі чи організації: " + fsVal(fsInstitutionName())
      : "поза закладом"),
    ...fsBody(),
    h("div", { class: "dl", style: "margin-top:20px" }, "Підпис: ______________   Дата: ____________")
  );
}

// Документ етапу 2: типова форма для закладу, де виявлено насильство (лише сценарій А)
function fsDoc2() {
  const v = FS.values;
  const inst = fsInstitutionName();
  return h("div", { class: "doc", id: "fs-doc2" },
    h("div", { class: "ref" }, "Додаток 1 до Типової програми (постанова КМУ № 658)"),
    h("div", { class: "inst" }, fsVal(inst)),
    h("div", { class: "cap" }, "(найменування закладу, установи, організації, де виявлено насильство)"),
    h("h3", {}, "ТИПОВА ФОРМА первинного повідомлення про підозру на випадок насильства щодо дитини"),
    fsLine("Дата події або виявлення", fsVal(v.event_date)),
    ...fsBody(),
    h("div", { class: "dl", style: "margin-top:20px" }, "Підпис: ______________   Дата: ____________")
  );
}

// ----- PDF і відправка -----
// Завантаження зовнішньої бібліотеки за потреби
function fsLoadScript(url, ready) {
  return new Promise((resolve, reject) => {
    if (ready()) return resolve();
    const sc = document.createElement("script");
    sc.src = url;
    sc.onload = () => ready() ? resolve() : reject(new Error("бібліотека PDF не ініціалізувалась"));
    sc.onerror = () => reject(new Error("не вдалося завантажити бібліотеку PDF, перевірте інтернет"));
    document.head.append(sc);
  });
}

// Створення PDF з тексту документа. Українські літери — через вбудований шрифт DejaVu.
async function fsMakePdf(node) {
  await fsLoadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js", () => !!(window.jspdf && window.jspdf.jsPDF));
  const fr = await fetch("fonts/DejaVuSans.ttf");
  if (!fr.ok) throw new Error("не знайдено файл шрифту fonts/DejaVuSans.ttf");
  const bytes = new Uint8Array(await fr.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.addFileToVFS("DejaVuSans.ttf", btoa(bin));
  doc.addFont("DejaVuSans.ttf", "DejaVu", "normal");
  doc.setFont("DejaVu", "normal");

  const LEFT = 15, WIDTH = 180, BOTTOM = 280;
  let y = 18;
  const write = (text, size, center) => {
    doc.setFontSize(size);
    const lh = size * 0.36 + 1.8;
    for (const ln of doc.splitTextToSize(text, WIDTH)) {
      if (y > BOTTOM) { doc.addPage(); doc.setFont("DejaVu", "normal"); doc.setFontSize(size); y = 18; }
      if (center) doc.text(ln, 105, y, { align: "center" }); else doc.text(ln, LEFT, y);
      y += lh;
    }
    y += 1.5;
  };

  for (const el of node.children) {
    const t = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (!t) continue;
    const cls = el.className || "";
    if (el.tagName === "H3") write(t, 12, true);
    else if (el.tagName === "H4") write(t, 10.5, false);
    else if (cls.includes("ref") || cls.includes("cap")) write(t, 8.5, false);
    else write(t, 10, false);
  }

  return doc.output("datauristring").split(",")[1];
}

async function fsShare(base64, name, title) {
  const C = window.Capacitor;
  if (C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Filesystem && C.Plugins.Share) {
    await C.Plugins.Filesystem.writeFile({ path: name, data: base64, directory: "CACHE" });
    const { uri } = await C.Plugins.Filesystem.getUri({ path: name, directory: "CACHE" });
    await C.Plugins.Share.share({ title: title, text: title, files: [uri], dialogTitle: "Надіслати поштою" });
    return "shared";
  }
  const a = document.createElement("a");
  a.href = "data:application/pdf;base64," + base64;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  return "downloaded";
}
async function fsSendStage(n) {
  FS.error = "";
  try {
    const node = document.getElementById(n === 1 ? "fs-doc1" : "fs-doc2");
    const chars = (node.textContent || "").replace(/\s+/g, "").length;
    const base64 = await fsMakePdf(node);
    const kb = Math.round(base64.length * 0.75 / 1024);
    FS.info = "Діагностика: у документі " + chars + " символів, розмір PDF " + kb + " КБ.";
    const name = (n === 1 ? "Етап1_повідомлення_" : "Етап2_заклад_") + Date.now() + ".pdf";
    await fsShare(base64, name, n === 1 ? "Повідомлення про насильство щодо дитини" : "Повідомлення закладу");
    if (n === 1) FS.stage1Done = true; else FS.stage2Done = true;
  } catch (e) {
    FS.error = "Не вдалося сформувати документ: " + (e.message || e) + ". Спробуйте ще раз.";
  }
  render();
}
function fsFinish() {
  FS = freshState();
  render();
}

// ----- перевірка полів -----
function fsFieldsSpec() {
  return [
    { title: "Дата та обставини", fields: [
      { k: "event_date", label: "Дата події або виявлення", type: "text", req: true, hint: "у форматі ДД.ММ.РРРР" }
    ]},
    { title: "1. Інформація про дитину", fields: [
      { k: "child_last", label: "Прізвище", type: "text" },
      { k: "child_first", label: "Ім’я", type: "text" },
      { k: "child_mid", label: "По батькові (за наявності)", type: "text" },
      { k: "child_age", label: "Вік дитини", type: "text" },
      { k: "child_status", label: "Соціальний статус (за потреби)", type: "checks", opts: CHILD_STATUS }
    ]},
    { title: "2. Особа, яка повідомляє", fields: [
      { k: "rep_last", label: "Прізвище", type: "text", req: true },
      { k: "rep_first", label: "Ім’я", type: "text", req: true },
      { k: "rep_mid", label: "По батькові (за наявності)", type: "text" },
      { k: "rep_pos", label: "Найменування посади", type: "text", req: true },
      { k: "rep_phone", label: "Контактний телефон", type: "text", req: true }
    ]},
    { title: "3. Опис і ознаки", fields: [
      { k: "desc", label: "Опис ситуації", type: "area", req: true,
        hint: "Максимально докладно: що сталося, коли, де, хто був присутній" },
      { k: "signs", label: "Ознаки насильства / поведінка дитини", type: "checks", opts: SIGNS }
    ]},
    { title: "4. Вжиті заходи", fields: [
      { k: "measures", label: "Заходи на момент заповнення", type: "checks", opts: MEASURES }
    ]}
  ];
}
function fsMissing() {
  const miss = [];
  if (!FS.hromadaId) miss.push("громада");
  if (fsDistricts().length && !FS.district) miss.push("район міста");
  if (FS.scenario === "A") {
    if (!FS.instId) miss.push("заклад, де виявлено насильство");
    if (FS.instId === "other" && !FS.instOther.trim()) miss.push("назва закладу");
  }
  for (const s of fsFieldsSpec()) for (const f of s.fields) {
    if (f.req && !String(FS.values[f.k] || "").trim()) miss.push(f.label);
  }
  return miss;
}

// ----- інтерфейс -----
function fsField(f) {
  const v = FS.values;
  const wrap = h("div", { class: "fld" });
  wrap.append(h("label", { class: "fl-label" }, f.label + (f.req ? " *" : "")));
  if (f.hint) wrap.append(h("div", { class: "note", style: "margin:2px 4px 6px" }, f.hint));
  if (f.type === "checks") {
    const cur = v[f.k] || [];
    for (const opt of f.opts) {
      const cb = h("input", { type: "checkbox" });
      cb.checked = cur.includes(opt);
      cb.onchange = () => {
        const set = new Set(FS.values[f.k] || []);
        cb.checked ? set.add(opt) : set.delete(opt);
        FS.values[f.k] = [...set];
      };
      wrap.append(h("label", { class: "chk" }, cb, opt));
    }
    const other = h("input", { type: "text", class: "fin", placeholder: "Інше (за потреби)" });
    other.value = v[f.k + "_other"] || "";
    other.oninput = () => { FS.values[f.k + "_other"] = other.value; };
    wrap.append(other);
  } else if (f.type === "area") {
    const ta = h("textarea", { class: "fin", rows: "5" });
    ta.value = v[f.k] || "";
    ta.oninput = () => { FS.values[f.k] = ta.value; };
    wrap.append(ta);
  } else {
    const inp = h("input", { type: "text", class: "fin" });
    inp.value = v[f.k] || "";
    inp.oninput = () => { FS.values[f.k] = inp.value; };
    wrap.append(inp);
  }
  return wrap;
}

function fsDistrictBlock(districts) {
  const sel = h("select", { class: "fin" });
  sel.append(h("option", { value: "" }, "— оберіть район міста —"));
  for (const d of districts) sel.append(h("option", { value: d }, d));
  sel.value = FS.district;
  sel.onchange = () => { FS.district = sel.value; FS.instId = ""; render(); };
  return h("div", { class: "fld" },
    h("label", { class: "fl-label" }, "Район міста *"),
    h("div", { class: "note", style: "margin:2px 4px 6px" }, "У цій громаді є районний поділ. Оберіть район, щоб підтягнулися поліція, служба і заклади району."),
    sel);
}

function fsInstitutionBlock() {
  const list = fsInstitutions();
  const sel = h("select", { class: "fin" });
  sel.append(h("option", { value: "" }, "— оберіть заклад зі списку —"));
  for (const c of list) sel.append(h("option", { value: c.name }, c.name));
  sel.append(h("option", { value: "other" }, "Відсутній у переліку (введу назву)"));
  sel.value = FS.instId;
  sel.onchange = () => { FS.instId = sel.value; render(); };
  const block = h("div", { class: "fld" },
    h("label", { class: "fl-label" }, "Заклад, установа або організація, де виявлено насильство *"),
    h("div", { class: "note", style: "margin:2px 4px 6px" },
      list.length ? "Оберіть зі списку громади або вкажіть свій варіант." : "Для цієї громади заклади ще не внесені. Вкажіть назву вручну."),
    sel);
  if (FS.instId === "other" || !list.length) {
    if (!list.length) FS.instId = "other";
    const inp = h("input", { type: "text", class: "fin", placeholder: "Повна назва закладу" });
    inp.value = FS.instOther;
    inp.oninput = () => { FS.instOther = inp.value; };
    block.append(inp);
  }
  return block;
}

function fsNote() {
  return h("div", { class: "stage" },
    h("b", {}, "Головне: повідомити поліцію та службу у справах дітей громади."),
    h("small", {}, "Одночасно формується повідомлення Державній службі у справах дітей і Головному управлінню Нацсоцслужби. Якщо контактів закладу немає або вони невідомі, це не зупиняє головне повідомлення. Його достатньо."));
}

function fsMenuView(v) {
  v.replaceChildren(
    h("h2", {}, "Повідомлення про насильство"),
    fsNote(),
    h("div", { class: "sc", onclick: () => { FS = freshState(); FS.scenario = "A"; FS.view = "region"; render(); } },
      h("b", {}, SCENARIOS.A.title), h("small", {}, "Два етапи: спочатку поліція, служба і органи, потім заклад, де виявлено насильство.")),
    h("div", { class: "sc", onclick: () => { FS = freshState(); FS.scenario = "B"; FS.view = "region"; render(); } },
      h("b", {}, SCENARIOS.B.title), h("small", {}, "Один лист: поліція, служба у справах дітей, Держдіти та Нацсоцслужба.")),
    h("p", { class: "note" }, "Дані, які ви вносите, зберігаються тільки на цьому телефоні під час роботи і видаляються після відправки.")
  );
}

function fsRegionView(v) {
  if (!DATA || !DATA.regions.length) {
    v.replaceChildren(h("p", { class: "status" }, "Дані громад ще не завантажені. Перевірте інтернет і відкрийте застосунок ще раз."));
    return;
  }
  if (FS.pick === "region") {
    v.replaceChildren(
      h("p", { class: "crumb" }, h("a", { onclick: () => { FS = freshState(); render(); } }, "← Меню"), " / " + SCENARIOS[FS.scenario].short),
      h("h2", {}, "Оберіть район"),
      ...DATA.regions.map(r => h("div", { class: "sc", onclick: () => { FS.regionId = r.id; FS.pick = "hromada"; render(); } }, h("b", {}, r.name))));
    return;
  }
  const r = DATA.regions.find(x => x.id === FS.regionId);
  v.replaceChildren(
    h("p", { class: "crumb" },
      h("a", { onclick: () => { FS = freshState(); render(); } }, "← Меню"), " / ",
      h("a", { onclick: () => { FS.pick = "region"; render(); } }, "Райони"), " / " + r.name),
    h("h2", {}, "Оберіть громаду"),
    ...r.hromady.map(g => h("div", { class: "sc", onclick: () => { FS.hromadaId = g.id; FS.district = ""; FS.instId = ""; FS.view = "form"; render(); } }, h("b", {}, g.name))));
}

function fsConsentBlock() {
  const box = h("div", { class: "stage" }, h("b", {}, "Підтвердіть кожен пункт"));
  CONSENT.forEach((t, i) => {
    const cb = h("input", { type: "checkbox" });
    cb.checked = FS.consent.includes(i);
    cb.onchange = () => {
      const set = new Set(FS.consent);
      cb.checked ? set.add(i) : set.delete(i);
      FS.consent = [...set];
      render();
    };
    box.append(h("label", { class: "chk" }, cb, (i + 1) + ". " + t));
  });
  box.append(h("small", {}, "Кнопка «Продовжити» активна лише після відмітки всіх пунктів. Факт відмітки фіксується анонімно: дата і час, без ваших персональних даних."));
  return box;
}

async function fsLog() {
  if (!LOG_URL) return;
  try {
    await fetch(LOG_URL, { method: "POST", mode: "no-cors",
      body: JSON.stringify({ ts: new Date().toISOString(), scenario: FS.scenario, consent: CONSENT.length, version: "1.0" }) });
  } catch (e) { /* журнал не повинен блокувати роботу */ }
}

function fsFormView(v) {
  const ctx = fsHromadaCtx();
  const spec = fsFieldsSpec();
  const allChecked = FS.consent.length === CONSENT.length;
  v.replaceChildren(
    h("p", { class: "crumb" },
      h("a", { onclick: () => { FS.view = "region"; FS.pick = "hromada"; render(); } }, "← Громада"), " / " + (ctx ? ctx.hromada.name : "")),
    h("h2", {}, SCENARIOS[FS.scenario].title),
    fsNote(),
    FS.error ? h("div", { class: "err" }, FS.error) : "",
    ...(fsDistricts().length ? [fsDistrictBlock(fsDistricts())] : []),
    ...(FS.scenario === "A" ? [fsInstitutionBlock()] : []),
    ...spec.map(s => h("div", {}, h("h3", {}, s.title), ...s.fields.map(fsField))),
    fsConsentBlock(),
    h("button", { class: "btn", style: allChecked ? "" : "opacity:.5", onclick: async () => {
      const miss = fsMissing();
      if (miss.length) { FS.error = "Заповніть обов’язкові поля: " + miss.join(", "); render(); return; }
      if (!allChecked) { FS.error = "Підтвердіть усі пункти, щоб продовжити."; render(); return; }
      FS.error = "";
      await fsLog();
      FS.view = "preview"; render();
    }}, "Продовжити")
  );
}

function fsPreviewView(v) {
  const ctx = fsHromadaCtx();
  const isA = FS.scenario === "A";
  const stage1Recipients = fsRecipientsStage1();
  const kids = [
    h("p", { class: "crumb" }, h("a", { onclick: () => { FS.view = "form"; render(); } }, "← Редагувати"), " / Перегляд"),
    h("h2", {}, "Перегляд документів"),
    fsNote(),
    h("div", { class: "stage" },
      h("b", {}, "Що далі"),
      h("small", {}, "1. Перевірте документ. Потім натисніть «Сформувати PDF і надіслати»."),
      h("small", {}, "2. Підпишіть документ одним зі способів: роздрукуйте, підпишіть і сфотографуйте або відскануйте; або підпишіть електронним ключем на сайті Центрального засвідчувального органу (czo.gov.ua/sign): натисніть «Підписати документ», оберіть спосіб підписання, завантажте файл, підпишіть і збережіть; або підпишіть через Дію (diia.gov.ua/services/pidpisannya-dokumentiv)."),
      h("small", {}, "3. Надішліть підписаний файл на адреси з етапів вище з офіційної пошти закладу.")),
    FS.info ? h("div", { class: "note" }, FS.info) : "",
    FS.error ? h("div", { class: "err" }, FS.error) : "",
    h("div", { class: "stage" },
      h("b", {}, "Етап 1. Поліція, служба та органи"),
      h("small", {}, "Громада: " + (ctx ? ctx.hromada.name : "")),
      ...fsAddrRows(stage1Recipients)),
    fsDoc1(),
    FS.stage1Done
      ? h("div", { class: "note" }, "Етап 1 передано до пошти.")
      : h("button", { class: "btn", onclick: () => fsSendStage(1) }, "Сформувати PDF етапу 1 і надіслати"),
  ];
  if (isA) {
    const inst = fsInstitutionName();
    const email = fsInstitutionEmail();
    kids.push(
      h("div", { class: "stage" },
        h("b", {}, "Етап 2. Заклад, де виявлено насильство"),
        h("small", {}, inst || "Назву закладу не вказано"),
        h("small", {}, "Адреса закладу: " + (email || "не внесена, надішліть за наявними контактами або зверніться до служби у справах дітей"))),
      fsDoc2(),
      FS.stage2Done
        ? h("div", { class: "note" }, "Етап 2 передано до пошти.")
        : (FS.stage1Done
            ? h("button", { class: "btn", onclick: () => fsSendStage(2) }, "Сформувати PDF етапу 2 і надіслати")
            : h("p", { class: "note" }, "Етап 2 стає доступним після відправки етапу 1.")));
  }
  kids.push(
    (FS.stage1Done && (!isA || FS.stage2Done))
      ? h("button", { class: "btn", onclick: fsFinish }, "Завершити і очистити дані")
      : "",
    h("button", { class: "btn ghost", onclick: () => { FS.view = "form"; render(); } }, "Внести зміни"));
  v.replaceChildren(...kids);
}

function formsView() {
  const v = document.getElementById("view");
  if (FS.view === "menu") return fsMenuView(v);
  if (FS.view === "region") return fsRegionView(v);
  if (FS.view === "form") return fsFormView(v);
  if (FS.view === "preview") return fsPreviewView(v);
  return fsMenuView(v);
}

window.formsView = formsView;
