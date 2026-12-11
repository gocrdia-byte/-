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
const CAT_OTHER = ["Освіта", "Охорона здоров’я та реабілітація", "Соціальний захист", "Притулки та центри для постраждалих", "Інші суб’єкти"];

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
           instId: "", instOther: "", district: "", values: {}, error: "", stage1Done: false, stage2Done: false, consent: [], sentLetters: [], step: 0 };
}

// Стилі розділу додаються з цього файлу
(function addFormsStyles() {
  const css = `
    .fld{margin:12px 0}
    .fl-label{display:block;font-weight:600;font-size:14px;color:#2B0B6F;margin-bottom:4px}
    .fin{width:100%;border:1px solid #DCD6F0;border-radius:8px;padding:10px;font:14px Montserrat,system-ui,sans-serif;background:#fff;color:#1B1442}
    textarea.fin{min-height:110px;resize:vertical}
    .chk{display:block;font-size:14px;margin:6px 0;line-height:1.4}
    .chk input{transform:scale(1.2);margin-right:8px}
    button.btn{width:100%;border:0;font:600 15px Montserrat,system-ui,sans-serif;cursor:pointer;display:block;text-align:center;background:#2B0B6F;color:#fff;border-radius:10px;padding:12px;margin:12px 0}
    button.btn.ghost{background:#E8DFFF;color:#2B0B6F}
    .doc{background:#fff;border:1px solid #DCD6F0;border-radius:6px;padding:18px;font:13px "Times New Roman","Liberation Serif",serif;line-height:1.5;color:#000;margin:10px 0}
    .doc h3{font-size:14px;text-align:center;margin:14px 0}
    .doc h4{font-size:13px;margin:14px 0 4px}
    .doc .ref{font-size:10px;text-align:right;color:#444}
    .doc .inst{border-bottom:1px solid #000;text-align:center;padding:4px 0;margin-top:10px}
    .doc .cap{text-align:center;font-size:10px;color:#444}
    .doc .dl{margin:3px 0}
    .doc .dv{font-weight:600}
    .err{background:#FFF5F7;border:1px solid #F8C9D3;border-radius:10px;padding:10px 12px;margin:10px 0;font-size:13.5px;color:#B8325A}
    .stage{border-left:4px solid #6A3FD1;background:#F5F7FF;border-radius:10px;padding:12px 14px;margin:12px 0}
    .stage b{color:#2B0B6F}
    .stage small{display:block;font-size:13px;color:#5B5680;margin-top:4px;line-height:1.45}
    .sc{background:#fff;border:1px solid #DCD6F0;border-left:4px solid #6A3FD1;border-radius:12px;padding:14px 16px;margin:9px 0;cursor:pointer}
    .sc b{display:block;font-size:15px}
    .sc small{display:block;color:#5B5680;font-size:13px;margin-top:4px;line-height:1.45}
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
  return ctx.hromada.contacts.filter(c => cats.includes(groupOf(c.cat)) && (!c.district || c.district === FS.district));
}
// Заклади для вибору в етапі 2: усі контакти громади (і району, якщо обрано),
// крім поліції та служби у справах дітей. Категорія не відсікає заклад.
function fsInstitutions() {
  const ctx = fsHromadaCtx();
  if (!ctx) return [];
  return ctx.hromada.contacts.filter(c =>
    !["Поліція", "Служба у справах дітей", "Екстрене реагування"].includes(groupOf(c.cat)) &&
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
  const inst = FS.scenario === "A" && fsInstitutionName()
    ? [{ name: fsInstitutionName(), email: fsInstitutionEmail() }] : [];
  return [...police, ...service, ...inst];
}

// Етап 2: Держдіти, обласна служба у справах дітей ДОДА, нацсервіс
function fsRecipientsStage2() {
  const obl = (DATA && DATA.oblast ? DATA.oblast : []).find(c => /дітей/i.test(c.name) && !/Державн/i.test(c.name));
  const oblRec = { name: "Служба у справах дітей Дніпропетровської обласної державної адміністрації", email: obl && obl.email ? obl.email : "" };
  return [FIXED_RECIPIENTS[0], oblRec, FIXED_RECIPIENTS[1]];
}

// Документи: етап 1 (поліція, служба[, заклад]) і етап 2 (держ.органи), адресати по <= 4
function fsDocs() {
  const chunk = arr => { const out = []; for (let i = 0; i < arr.length; i += MAX_ADDRESSEES) out.push(arr.slice(i, i + MAX_ADDRESSEES)); return out; };
  const d1 = chunk(fsRecipientsStage1()).map((g, i) => ({ key: "s1-" + i, stage: 1, group: g }));
  const d2 = chunk(fsRecipientsStage2()).map((g, i) => ({ key: "s2-" + i, stage: 2, group: g }));
  return [...d1, ...d2];
}

// ===== РЕКВІЗИТИ АВТОРА (ДСТУ 4163:2020, розд. 4.4, 5.4, 5.6, 5.8) =====
const ORG = {
  nameCaps: "ГРОМАДСЬКА СПІЛКА «ЦЕНТР СУСПІЛЬНИХ ІНІЦІАТИВ»",
  address: "[вкажіть юридичну адресу]",
  phone: "+380 99 145 04 01",
  email: "ge.csi@ukr.net",
  edrpou: "46080244"
};
const MAX_ADDRESSEES = 4; // ДСТУ 4163:2020, розд. 5.15

function fsToday() {
  const d = new Date();
  const p = n => String(n).padStart(2, "0");
  return p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear();
}

// Спільне тіло документа: пункти анкети як абзаци
function fsBodySpec() {
  const v = FS.values;
  const chk = (k, opts) => {
    const sel = v[k] || [];
    const out = opts.map(o => ({ k: "p", t: (sel.includes(o) ? "[X] " : "[  ] ") + o, ind: 10 }));
    if (v[k + "_other"]) out.push({ k: "p", t: "[X] Інше: " + v[k + "_other"], ind: 10 });
    return out;
  };
  return [
    { k: "b", t: "1. Інформація про дитину" },
    { k: "p", t: "Прізвище, ім’я, по батькові: " + fsName(v.child_last, v.child_first, v.child_mid) },
    { k: "p", t: "Вік дитини: " + fsVal(v.child_age) },
    { k: "p", t: "Соціальний статус:" },
    ...chk("child_status", CHILD_STATUS),
    { k: "b", t: "2. Особа, яка повідомляє" },
    { k: "p", t: "Прізвище, ім’я, по батькові: " + fsName(v.rep_last, v.rep_first, v.rep_mid) },
    { k: "p", t: "Найменування посади: " + fsVal(v.rep_pos) },
    { k: "p", t: "Контактний телефон: " + fsVal(v.rep_phone) },
    { k: "b", t: "3. Опис ситуації" },
    { k: "p", t: fsVal(v.desc) },
    { k: "b", t: "4. Ознаки насильства / поведінка дитини" },
    ...chk("signs", SIGNS),
    { k: "b", t: "5. Вжиті заходи" },
    ...chk("measures", MEASURES)
  ];
}

// Адресати розбиті на листи по <= 4 адресати (ДСТУ 4163:2020, розд. 5.15)
function fsStage1Chunks() {
  const all = fsRecipientsStage1();
  const out = [];
  for (let i = 0; i < all.length; i += MAX_ADDRESSEES) out.push(all.slice(i, i + MAX_ADDRESSEES));
  return out;
}

// Звернення громадянина (Закон «Про звернення громадян»). Компактний макет: одна сторінка.
function fsAppealSpec(group, num, total, stage) {
  const v = FS.values;
  const ctx = fsHromadaCtx();
  const applicant = fsName(v.rep_last, v.rep_first, v.rep_mid);
  const place = FS.scenario === "A"
    ? "у закладі, установі чи організації: " + fsVal(fsInstitutionName())
    : "поза закладом";
  const signs = (v.signs || []).concat(v.signs_other ? [v.signs_other] : []).join("; ") || "не зазначено";
  const measures = (v.measures || []).concat(v.measures_other ? [v.measures_other] : []).join("; ") || "не зазначено";
  const addressees = group.map(c => c.name);
  const from = ["Від: " + applicant + ", " + fsVal(v.rep_addr) + ", тел. " + fsVal(v.rep_phone)];
  const lead = stage === 2
    ? "Копії звернень направлено до поліції та служби у справах дітей громади; повідомляю про виявлення ознак насильства щодо дитини."
    : "Повідомляю про виявлення ознак насильства щодо дитини.";
  return [
    { k: "at", lines: ["Кому:", ...addressees] },
    { k: "g", n: 1 },
    { k: "at", lines: from },
    { k: "g", n: 1 },
    { k: "c", t: "ЗВЕРНЕННЯ (ПОВІДОМЛЕННЯ) ГРОМАДЯНИНА", b: true, s: 12 },
    { k: "c", t: "про виявлення ознак насильства щодо дитини", s: 12 },
    { k: "g", n: 1 },
    { k: "p", t: lead + " Дата і час: " + fsVal(v.event_date) + "; місце: " + place + "." },
    { k: "p", t: "Громада: " + (ctx ? ctx.hromada.name : "____") + (FS.district ? ", район міста: " + FS.district : "") + ". Дитина: " + fsName(v.child_last, v.child_first, v.child_mid) + ", вік: " + fsVal(v.child_age) + "." },
    { k: "p", t: "Ознаки: " + signs + ". Вжиті заходи: " + measures + "." },
    { k: "p", t: "Опис ситуації: " + fsVal(v.desc) + "." },
    { k: "p", t: "Прошу вжити заходів відповідно до Порядку реагування на випадки насильства та жорстокого поводження з дітьми, затвердженого постановою Кабінету Міністрів України від 19.11.2025 № 1513, та повідомити мене про результат розгляду." },
    { k: "g", n: 1 },
    { k: "sigc", date: fsToday(), name: applicant }
  ];
}

// Документ етапу 2: первинне повідомлення для закладу (ДСТУ: назва виду, місце складення, дата, підпис)
function fsStage2Spec() {
  const inst = fsInstitutionName() || "[назва закладу]";
  return [
    { k: "c", t: inst.toUpperCase(), b: true, s: 12 },
    { k: "c", t: "Довідкові дані: [адреса, телефон, e-mail закладу]", s: 10 },
    { k: "g", n: 2 },
    { k: "c", t: "ПЕРВИННЕ ПОВІДОМЛЕННЯ", b: true, s: 14 },
    { k: "c", t: "про підозру на випадок насильства щодо дитини", s: 12 },
    { k: "g", n: 1 },
    { k: "lr", l: fsToday(), r: "№ ____________" },
    { k: "p", t: "м. Дніпро", ind: 0 },
    { k: "g", n: 1 },
    { k: "b", t: "Про виявлення ознак насильства щодо дитини" },
    { k: "g", n: 1 },
    { k: "p", t: "Дата події або виявлення: " + fsVal(FS.values.event_date) + "." },
    ...fsBodySpec(),
    { k: "g", n: 2 },
    { k: "sig", pos: "[посада]", name: "[П. І. Б.]" }
  ];
}

// Превʼю: той самий документ, що й у PDF
function fsDocEl(spec, id) {
  const wrap = h("div", { class: "doc", id: id, style: "box-sizing:border-box;width:100%;max-width:100%;overflow-wrap:anywhere;word-break:break-word;padding:14px" });
  for (const it of spec) {
    if (it.k === "c") wrap.append(h("div", { style: "text-align:center;font-weight:" + (it.b ? "700" : "400") + ";font-size:" + ((it.s || 12) - 1) + "px" }, it.t));
    else if (it.k === "b") wrap.append(h("div", { style: "font-weight:700;margin-top:8px" }, it.t));
    else if (it.k === "p") wrap.append(h("div", { style: "text-indent:" + (it.ind == null ? 20 : it.ind * 2) + "px;margin-top:4px;line-height:1.35" }, it.t));
    else if (it.k === "lr") wrap.append(h("div", { style: "display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px" }, h("span", {}, it.l), h("span", {}, it.r)));
    else if (it.k === "at") wrap.append(h("div", { style: "margin-left:45%;margin-top:6px;width:55%;box-sizing:border-box" }, ...it.lines.map(l => h("div", {}, l))));
    else if (it.k === "sigc") wrap.append(h("div", { style: "margin-top:14px" }, h("div", { style: "display:flex;justify-content:space-between" }, h("span", {}, it.date), h("span", {}, "Підпис: ______________________")), h("div", { style: "text-align:right" }, it.name)));
    else if (it.k === "g") wrap.append(h("div", { style: "height:" + (it.n * 6) + "px" }));
    else if (it.k === "sig") wrap.append(h("div", { style: "display:flex;justify-content:space-between;margin-top:14px" }, h("span", {}, it.pos), h("span", {}, "Особистий підпис"), h("span", {}, it.name)));
    else if (it.k === "sm") wrap.append(h("div", { style: "font-size:11px;margin-top:4px" }, it.t));
  }
  return wrap;
}

// ----- PDF і відправка (ДСТУ 4163:2020: Times New Roman 12 pt, поля 30/10/20/20 мм) -----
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

async function fsFontB64(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error("не знайдено файл шрифту " + path);
  const bytes = new Uint8Array(await r.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function fsMakePdf(spec) {
  await fsLoadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js", () => !!(window.jspdf && window.jspdf.jsPDF));
  const [regular, bold] = await Promise.all([
    fsFontB64("fonts/LiberationSerif-Regular.ttf"),
    fsFontB64("fonts/LiberationSerif-Bold.ttf")
  ]);
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.addFileToVFS("LSR.ttf", regular); doc.addFont("LSR.ttf", "Serif", "normal");
  doc.addFileToVFS("LSB.ttf", bold); doc.addFont("LSB.ttf", "Serif", "bold");

  const L = 30, W = 170, R = 200, TOP = 20, BOTTOM = 277;
  const PT = 0.3528; // мм на пункт
  let y = TOP;
  const ensure = step => { if (y + step > BOTTOM) { doc.addPage(); y = TOP; } };

  // абзац: x - ліва межа, w - ширина; align: left | center | right
  const para = (text, o) => {
    const size = o.size || 12;
    const step = size * PT * (o.lh || 1.5);
    doc.setFont("Serif", o.bold ? "bold" : "normal");
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(String(text), o.w || W);
    for (const ln of lines) {
      ensure(step);
      const x = o.align === "center" ? L + W / 2 : o.align === "right" ? R : (o.x || L) + (o.ind || 0);
      doc.text(ln, x, y + size * PT, { align: o.align || "left" });
      y += step;
    }
  };
  // кілька елементів в одному рядку (одна висота)
  const row = (cells, size, lh) => {
    const step = size * PT * (lh || 1.2);
    ensure(step);
    doc.setFontSize(size);
    for (const c of cells) {
      doc.setFont("Serif", c.bold ? "bold" : "normal");
      const x = c.align === "right" ? R : c.x;
      doc.text(String(c.t), x, y + size * PT, { align: c.align || "left" });
    }
    y += step;
  };

  for (const it of spec) {
    if (it.k === "c") para(it.t, { align: "center", bold: it.b, size: it.s || 12, lh: 1.15 });
    else if (it.k === "b") para(it.t, { bold: true, size: 12, lh: 1.15 });
    else if (it.k === "p") para(it.t, { ind: it.ind == null ? 10 : it.ind, size: 12, lh: 1.3 });
    else if (it.k === "lr") row([{ t: it.l, x: L }, { t: it.r, x: R, align: "right" }], 12, 1.5);
    else if (it.k === "at") { y += 2; for (const ln of it.lines) para(ln, { x: L + 90, w: R - (L + 90), size: 12, lh: 1.15 }); y += 2; }
    else if (it.k === "g") y += (it.n || 1) * 4.5;
    else if (it.k === "sig") row([{ t: it.pos, x: L }, { t: "Особистий підпис", x: L + 60 }, { t: it.name, x: R, align: "right" }], 12, 1.5);
    else if (it.k === "sm") para(it.t, { size: 10, lh: 1.2 });
    else if (it.k === "sigc") {
      if (y + 30 > BOTTOM) { doc.addPage(); y = TOP; }
      row([{ t: it.date, x: L }], 12, 1.5);
      row([{ t: "Підпис: ______________________", x: L + 90 }], 12, 1.5);
      para(it.name, { align: "right", size: 12, lh: 1.5 });
    }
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

// Відправка одного листа етапу 1 (індекс i) або документа етапу 2 (i = "2")
async function fsSendDoc(key) {
  FS.error = "";
  try {
    const docs = fsDocs();
    const doc = docs.find(d => d.key === key);
    const spec = fsAppealSpec(doc.group, 1, 1, doc.stage);
    const base64 = await fsMakePdf(spec);
    const name = "Звернення_" + key + "_" + Date.now() + ".pdf";
    await fsShare(base64, name, doc.stage === 1 ? "Повідомлення: поліція, служба, заклад" : "Повідомлення: державні органи");
    if (!FS.sentLetters.includes(key)) FS.sentLetters.push(key);
  } catch (e) {
    FS.error = "Не вдалося сформувати документ: " + (e.message || e) + ". Спробуйте ще раз.";
  }
  render();
}

const MOTIVATION = [
  "Дякуємо. Ваша увага до дитини може стати для неї початком безпеки.",
  "Дякуємо, що не пройшли повз. Саме так і будується захист дитинства.",
  "Ви зробили важливий крок. Дитина має бути в безпеці, і ви допомогли цьому.",
  "Ваша відповідальність сьогодні захищає чиєсь майбутнє.",
  "Дякуємо за сміливість говорити про те, що мовчать багато дорослих.",
  "Кожне повідомлення має значення. Ви це зробили.",
  "Дякуємо, що звернули увагу. Уважність рятує дитинство.",
  "Ви не залишили дитину наодинці з проблемою. Це дуже цінно.",
  "Ваш голос може бути єдиним, який почула дитина. Дякуємо.",
  "Безпека дитини починається з дорослих, які не байдужі. Дякуємо вам.",
  "Ви зробили те, що має зробити кожен. Дякуємо.",
  "Дякуємо за турботу, яку ви вклали сьогодні.",
  "Ваш вчинок захищає дитину і допомагає всій громаді.",
  "Дякуємо, що діємо, а не чекаємо.",
  "Сміливість дорослого може змінити долю дитини. Дякуємо.",
  "Дякуємо за відповідальність і довіру до системи захисту дітей.",
  "Ви підтримали того, кому було страшно говорити. Дякуємо.",
  "Кожна дитина заслуговує на безпечне дитинство. Ви зробили крок до цього.",
  "Дякуємо за спокій і рішучість у складній ситуації.",
  "Ви показали, що дорослі поруч є. Дякуємо.",
  "Дякуємо, що не залишаєте ситуацію без уваги.",
  "Ви зробили головне: повідомили. Далі за фахівцями.",
  "Дякуємо за турботу про тих, хто ще не вміє захиститися сам.",
  "Ваша дія важлива навіть тоді, коли результату ще не видно.",
  "Дякуємо за чесність і небайдужість.",
  "Дитинство стає безпечнішим завдяки таким людям, як ви.",
  "Дякуємо, що знаєте, куди звернутися, і діяли.",
  "Ви зробили те, що захищає. Дякуємо за це.",
  "Дякуємо за мужність говорити про непросте.",
  "Турбота про дитину починається з таких рішень. Дякуємо.",
  "Дякуємо, що діти поруч із вами почуваються в безпеці.",
  "Ваш крок може стати початком допомоги для цілої родини.",
  "Дякуємо за довіру до служб, які допоможуть.",
  "Ви підставили плече там, де це найпотрібніше. Дякуємо.",
  "Дякуємо, що зважили на інтереси дитини понад усе.",
  "Небайдужість — це сила громади. Дякуємо, що ви її проявили.",
  "Дякуємо за відвагу і людяність.",
  "Ви зробили важливу справу. Нехай вона дає результат.",
  "Дякуємо за те, що поруч із дітьми є уважні дорослі.",
  "Ви допомогли зробити світ трохи безпечнішим для дитини.",
  "Дякуємо за відповідальне ставлення до захисту прав дитини.",
  "Ваше повідомлення — це турбота, яку діти запам’ятають.",
  "Дякуємо, що не мовчите, коли потрібна ваша допомога.",
  "Ви обрали правильний шлях. Дякуємо.",
  "Дякуємо за людяність у складний момент.",
  "Завдяки таким крокам дитина має шанс на захист і підтримку.",
  "Дякуємо за неспокій, який веде до дії.",
  "Ви — частина системи, яка захищає дітей. Дякуємо.",
  "Дякуємо, що діяли відповідально і спокійно.",
  "Кожен такий крок повертає дітям впевненість у дорослих. Дякуємо."
];

function fsFinish() {
  const thanks = {
    hromadaId: FS.hromadaId,
    district: FS.district,
    scenario: FS.scenario,
    instName: FS.scenario === "A" ? fsInstitutionName() : "",
    line: MOTIVATION[Math.floor(Math.random() * MOTIVATION.length)]
  };
  fsLogEvent("сформовано", thanks.hromadaId, thanks.scenario);
  FS = freshState();
  FS.view = "thanks";
  FS.thanks = thanks;
  render();
}

function fsFindHromada(id) {
  if (!DATA || !id) return null;
  for (const r of DATA.regions) {
    const g = r.hromady.find(x => x.id === id);
    if (g) return g;
  }
  return null;
}

function fsThanksCard(c) {
  return h("div", { class: "card" },
    h("b", {}, c.name),
    c.note ? h("small", {}, c.note) : "",
    c.phone ? h("a", { class: "btn", href: "tel:" + c.phone.replace(/[^+\d]/g, "") }, "📞 " + c.phone) : "",
    c.email ? h("a", { class: "btn ghost", href: "mailto:" + c.email }, "✉ " + c.email) : "");
}

function fsThanksView(v) {
  const t = FS.thanks || {};
  const g = fsFindHromada(t.hromadaId);
  const all = g ? g.contacts.filter(c => !c.district || c.district === t.district) : [];
  const services = all.filter(c => ["Поліція", "Служба у справах дітей"].includes(groupOf(c.cat)) && (c.phone || c.email));
  const inst = t.instName ? all.find(c => c.name === t.instName && (c.phone || c.email)) : null;
  const kids = [
    h("h2", {}, "Дякуємо"),
    h("div", { class: "stage" }, h("b", {}, t.line || "Дякуємо за вашу небайдужість.")),
  ];
  if (services.length || inst) {
    kids.push(h("h3", {}, "Контакти для звернення"));
    services.forEach(c => kids.push(fsThanksCard(c)));
    if (inst) kids.push(fsThanksCard(inst));
  }
  const sentBox = h("input", { type: "checkbox" });
  let sentLogged = false;
  sentBox.onchange = () => {
    if (sentBox.checked && !sentLogged) { sentLogged = true; fsLogEvent("надіслано за підтвердженням", t.hromadaId, t.scenario); }
  };
  kids.push(h("label", { class: "chk" }, sentBox, " Я надіслав(ла) звернення поштою"));
  kids.push(h("button", { class: "btn", onclick: () => { FS = freshState(); render(); } }, "Дякую"));
  v.replaceChildren(...kids);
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
      { k: "rep_pos", label: "Посада (за наявності)", type: "text" },
      { k: "rep_phone", label: "Контактний телефон", type: "text", req: true },
      { k: "rep_addr", label: "Адреса проживання (для відповіді)", type: "text", req: true },
      { k: "rep_email", label: "Електронна пошта (за наявності)", type: "text" }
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
    h("button", { class: "btn", onclick: () => { FS = freshState(); FS.scenario = "A"; FS.view = "region"; render(); } }, SCENARIOS.A.title),
    h("p", { class: "note" }, "Два етапи: спочатку поліція, служба та органи, потім заклад, де виявлено насильство."),
    h("button", { class: "btn", onclick: () => { FS = freshState(); FS.scenario = "B"; FS.view = "region"; render(); } }, SCENARIOS.B.title),
    h("p", { class: "note" }, "Одне звернення: поліція, служба у справах дітей і державні органи."),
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

async function fsLogEvent(event, hromadaId, scenario) {
  if (!LOG_URL) return;
  try {
    await fetch(LOG_URL, { method: "POST", mode: "no-cors",
      body: JSON.stringify({ ts: new Date().toISOString(), event: event, scenario: scenario || "", hromada: hromadaId || "", version: "1.1" }) });
  } catch (e) { /* журнал не блокує роботу */ }
}

async function fsLog() {
  if (!LOG_URL) return;
  try {
    await fetch(LOG_URL, { method: "POST", mode: "no-cors",
      body: JSON.stringify({ ts: new Date().toISOString(), event: "згода", scenario: FS.scenario, consent: CONSENT.length, hromada: FS.hromadaId, version: "1.1" }) });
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
      FS.view = "preview"; FS.step = 0; FS.error = ""; render();
    }}, "Продовжити")
  );
}

function fsPreviewView(v) {
  const docs = fsDocs();
  if (!docs.length) { FS.view = "form"; return fsFormView(v); }
  if (FS.step < 0 || FS.step >= docs.length) FS.step = 0;
  const d = docs[FS.step];
  const last = FS.step === docs.length - 1;
  const downloaded = FS.sentLetters.includes(d.key);
  const stageTitle = d.stage === 1
    ? "Етап 1. Поліція, служба" + (FS.scenario === "A" ? " та заклад" : "")
    : "Етап 2. Держдіти, обласна служба, нацсервіс";

  const nextBtn = h("button", { class: "btn", onclick: () => {
    if (!FS.sentLetters.includes(d.key)) return;
    FS.step++;
    if (FS.step >= docs.length) fsFinish(); else render();
  } }, last ? "Далі — завершити" : "Далі");
  nextBtn.disabled = !downloaded;
  nextBtn.style.opacity = downloaded ? "1" : "0.4";
  nextBtn.style.cursor = downloaded ? "pointer" : "not-allowed";

  const kids = [
    h("p", { class: "crumb" }, "Крок " + (FS.step + 1) + " з " + docs.length + " · " + stageTitle),
    h("h2", {}, stageTitle),
    h("div", { class: "stage" },
      h("small", {}, "Адресати:"),
      ...d.group.map(c => h("small", {}, c.name + (c.email ? " — " + c.email : " — адреса уточнюється")))),
    fsDocEl(fsAppealSpec(d.group, 1, 1, d.stage), "fs-doc-" + d.key),
    FS.error ? h("div", { class: "err" }, FS.error) : "",
    downloaded ? h("div", { class: "note" }, "PDF завантажено. Можна переходити далі.") : "",
    h("button", { class: "btn", onclick: () => fsSendDoc(d.key) }, downloaded ? "Завантажити PDF ще раз" : "Завантажити PDF"),
    nextBtn,
    h("button", { class: "btn ghost", onclick: () => { FS = freshState(); FS.view = "menu"; render(); } }, "Очистити"),
    h("button", { class: "btn ghost", onclick: () => { FS = freshState(); FS.view = "menu"; state.tab = "emg"; render(); } }, "Вийти")
  ];
  v.replaceChildren(...kids);
}

function formsView() {
  const v = document.getElementById("view");
  if (FS.view === "menu") return fsMenuView(v);
  if (FS.view === "thanks") return fsThanksView(v);
  if (FS.view === "region") return fsRegionView(v);
  if (FS.view === "form") return fsFormView(v);
  if (FS.view === "preview") return fsPreviewView(v);
  return fsMenuView(v);
}

window.formsView = formsView;
