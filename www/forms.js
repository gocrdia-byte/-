// ===== РОЗДІЛ «ФОРМИ» =====
// Дані форми живуть тільки в пам'яті телефона під час роботи і не зберігаються на сервері.
// У журналі зберігаються лише номер, дата і статус, без імен і опису.

const FORMS_LIST = [{
  id: "f658-1",
  title: "Типова форма первинного повідомлення про підозру на випадок насильства щодо дитини",
  basis: "Додаток 1 до Типової програми (постанова КМУ № 658 від 04.06.2025)",
  sections: [
    { title: "Заклад та дата", fields: [
      { k: "institution", label: "Найменування закладу / суб’єкта", type: "text", req: true },
      { k: "event_date", label: "Дата події або виявлення", type: "text", hint: "у форматі ДД.ММ.РРРР", req: true }
    ]},
    { title: "1. Інформація про дитину", fields: [
      { k: "child_last", label: "Прізвище", type: "text" },
      { k: "child_first", label: "Ім’я", type: "text" },
      { k: "child_mid", label: "По батькові (за наявності)", type: "text" },
      { k: "child_age", label: "Вік дитини", type: "text" },
      { k: "child_status", label: "Соціальний статус (за потреби)", type: "checks",
        opts: ["Дитина з інвалідністю", "Дитина-сирота", "Дитина, позбавлена батьківського піклування"] }
    ]},
    { title: "2. Інформація про особу, яка повідомляє", fields: [
      { k: "rep_last", label: "Прізвище", type: "text", req: true },
      { k: "rep_first", label: "Ім’я", type: "text", req: true },
      { k: "rep_mid", label: "По батькові (за наявності)", type: "text" },
      { k: "rep_pos", label: "Найменування посади", type: "text", req: true },
      { k: "rep_phone", label: "Контактний номер телефону", type: "text", req: true },
      { k: "desc", label: "Опис ситуації", type: "area", req: true,
        hint: "Максимально докладно: що сталося, коли, де, хто був присутній" }
    ]},
    { title: "3. Ознаки насильства / поведінка дитини", fields: [
      { k: "signs", label: "Ознаки", type: "checks",
        opts: ["Тілесні ушкодження", "Страх, уникання контакту", "Розповіді про образи або тиск"] }
    ]},
    { title: "4. Вжиті заходи (на момент заповнення)", fields: [
      { k: "measures", label: "Заходи", type: "checks",
        opts: ["Поінформовано відповідальну особу закладу",
               "Поінформовано батьків або інших законних представників",
               "Поінформовано службу у справах дітей",
               "Поінформовано уповноважений підрозділ Національної поліції"] }
    ]}
  ]
}];

const JOURNAL_KEY = "bezpechne_journal";
let FS = { view: "list", formId: null, values: {}, error: "" };

// Стилі розділу додаємо з цього файлу, щоб не змінювати основний CSS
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
    .doc{background:#fff;border:1px solid #E3DAF2;border-radius:6px;padding:18px;font-size:13px;line-height:1.5;color:#000}
    .doc h3{font-size:14px;text-align:center;margin:14px 0}
    .doc h4{font-size:13px;margin:14px 0 4px}
    .doc .ref{font-size:10px;text-align:right;color:#444}
    .doc .inst{border-bottom:1px solid #000;text-align:center;padding:4px 0;margin-top:10px}
    .doc .cap{text-align:center;font-size:10px;color:#444}
    .doc .dl{margin:3px 0}
    .doc .dv{font-weight:600}
    .err{background:#FFF6F7;border:1px solid #F6D0D4;border-radius:10px;padding:10px 12px;margin:10px 0;font-size:13.5px;color:#B0202A}
    .jrow{background:#fff;border:1px solid #E3DAF2;border-left:4px solid #6E3FB3;border-radius:12px;padding:12px 14px;margin:8px 0}
    .jrow small{display:block;color:#5E5673;font-size:12.5px;margin-top:3px}
    .jdel{background:none;border:0;color:#B0202A;font:600 13px Montserrat,system-ui,sans-serif;padding:6px 0;cursor:pointer}
  `;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.append(st);
})();

function fsFormById(id) { return FORMS_LIST.find(f => f.id === id); }

function fsJournal() {
  try { return JSON.parse(localStorage.getItem(JOURNAL_KEY)) || []; } catch (e) { return []; }
}
function fsSaveJournal(arr) { localStorage.setItem(JOURNAL_KEY, JSON.stringify(arr)); }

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

function fsMissing(form) {
  return form.sections.flatMap(s => s.fields)
    .filter(f => f.req && !String(FS.values[f.k] || "").trim())
    .map(f => f.label);
}

// Документ, який бачить користувач і з якого робиться PDF
function fsDoc(form) {
  const v = FS.values;
  const val = x => (x && String(x).trim()) || "________________";
  const line = (label, value) => h("div", { class: "dl" }, label + ": ", h("span", { class: "dv" }, value));
  const checks = (k, opts) => {
    const sel = v[k] || [];
    const rows = opts.map(o => h("div", { class: "dl" }, (sel.includes(o) ? "[X] " : "[  ] ") + o));
    if (v[k + "_other"]) rows.push(h("div", { class: "dl" }, "[X] Інше: " + v[k + "_other"]));
    return rows;
  };
  const name = (a, b, c) => [a, b, c].filter(x => x && String(x).trim()).join(" ") || "________________";

  return h("div", { class: "doc", id: "fs-doc" },
    h("div", { class: "ref" }, "Додаток 1 до Типової програми"),
    h("div", { class: "inst" }, val(v.institution)),
    h("div", { class: "cap" }, "(найменування закладу, суб’єкта)"),
    h("h3", {}, "ТИПОВА ФОРМА первинного повідомлення про підозру на випадок насильства щодо дитини"),
    line("Дата події або виявлення", val(v.event_date)),
    h("h4", {}, "1. Інформація про дитину"),
    line("Прізвище, ім’я, по батькові", name(v.child_last, v.child_first, v.child_mid)),
    line("Вік дитини", val(v.child_age)),
    h("div", { class: "dl" }, "Соціальний статус:"),
    ...checks("child_status", FORMS_LIST[0].sections[1].fields[4].opts),
    h("h4", {}, "2. Інформація про особу, яка повідомляє"),
    line("Прізвище, ім’я, по батькові", name(v.rep_last, v.rep_first, v.rep_mid)),
    line("Найменування посади", val(v.rep_pos)),
    line("Контактний номер телефону", val(v.rep_phone)),
    h("div", { class: "dl" }, "Опис ситуації:"),
    h("div", { class: "dl" }, val(v.desc)),
    h("h4", {}, "3. Ознаки насильства / поведінка дитини"),
    ...checks("signs", FORMS_LIST[0].sections[3].fields[0].opts),
    h("h4", {}, "4. Вжиті заходи (на момент заповнення)"),
    ...checks("measures", FORMS_LIST[0].sections[4].fields[0].opts),
    h("div", { class: "dl", style: "margin-top:24px" }, "Підпис особи, яка заповнює: ______________   Дата: ____________")
  );
}

// Перетворення документа на PDF прямо на телефоні
// Бібліотека PDF (≈1 МБ) завантажується лише тоді, коли вона потрібна
function fsLoadPdfLib() {
  if (typeof html2pdf !== "undefined") return Promise.resolve();
  return new Promise((resolve, reject) => {
    const sc = document.createElement("script");
    sc.src = "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.2/html2pdf.bundle.min.js";
    sc.onload = resolve;
    sc.onerror = () => reject(new Error("не вдалося завантажити бібліотеку PDF, перевірте інтернет"));
    document.head.append(sc);
  });
}

async function fsMakePdf(node) {
  await fsLoadPdfLib();
  const opt = {
    margin: [12, 14, 12, 14],
    image: { type: "jpeg", quality: 0.95 },
    html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
    jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
  };
  const uri = await html2pdf().set(opt).from(node).outputPdf("datauristring");
  return uri.split(",")[1];
}

// На Android: зберегти в тимчасову папку і відкрити меню «Поділитися» (пошта).
// На ноутбуці: звичайне завантаження файлу.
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

async function fsSend() {
  const form = fsFormById(FS.formId);
  const node = document.getElementById("fs-doc");
  FS.error = "";
  try {
    const base64 = await fsMakePdf(node);
    const name = "Первинне_повідомлення_" + Date.now() + ".pdf";
    const how = await fsShare(base64, name, "Первинне повідомлення про насильство щодо дитини");
    const journal = fsJournal();
    journal.unshift({
      id: Date.now(),
      form: form.id,
      title: "Первинне повідомлення",
      createdAt: new Date().toISOString(),
      status: how === "shared" ? "передано до пошти" : "збережено файл"
    });
    fsSaveJournal(journal);
    FS.values = {}; // дані дитини не лишаються в пам’яті після відправки
    FS.view = "journal";
  } catch (e) {
    FS.error = "Не вдалося сформувати документ: " + (e.message || e) + ". Дані збережено, спробуйте ще раз.";
  }
  render();
}

function formsView() {
  const v = document.getElementById("view");
  const errBox = () => FS.error ? h("div", { class: "err" }, FS.error) : "";

  if (FS.view === "list") {
    v.replaceChildren(
      h("h2", {}, "Форми та документи"),
      h("p", { class: "note" }, "Типові форми, затверджені постановами. Заповнюйте їх на телефоні: документ формується локально і не зберігається на сервері."),
      ...FORMS_LIST.map(f => h("div", { class: "card", onclick: () => { FS.formId = f.id; FS.view = "edit"; FS.error = ""; render(); } },
        h("b", {}, f.title), h("small", {}, f.basis))),
      h("button", { class: "btn ghost", onclick: () => { FS.view = "journal"; render(); } }, "Журнал формувань")
    );
    return;
  }

  const form = fsFormById(FS.formId);

  if (FS.view === "edit") {
    v.replaceChildren(
      h("p", { class: "crumb" }, h("a", { onclick: () => { FS.view = "list"; render(); } }, "← Форми"), " / Заповнення"),
      h("h2", {}, form.title),
      h("p", { class: "note" }, "Поля, позначені *, обов’язкові. Дані не зберігаються після відправки."),
      errBox(),
      ...form.sections.map(s => h("div", {}, h("h3", {}, s.title), ...s.fields.map(fsField))),
      h("button", { class: "btn", onclick: () => {
        const miss = fsMissing(form);
        if (miss.length) { FS.error = "Заповніть обов’язкові поля: " + miss.join(", "); render(); return; }
        FS.error = ""; FS.view = "preview"; render();
      }}, "Переглянути документ")
    );
    return;
  }

  if (FS.view === "preview") {
    v.replaceChildren(
      h("p", { class: "crumb" }, h("a", { onclick: () => { FS.view = "edit"; render(); } }, "← Редагувати"), " / Перегляд"),
      h("h2", {}, "Перегляд документа"),
      h("p", { class: "note" }, "Перевірте дані. Після перевірки сформуйте PDF і оберіть пошту закладу. Підпис і відправку виконує уповноважена особа закладу."),
      errBox(),
      fsDoc(form),
      h("button", { class: "btn", onclick: fsSend }, "Сформувати PDF і надіслати поштою"),
      h("button", { class: "btn ghost", onclick: () => { FS.view = "edit"; render(); } }, "Внести зміни")
    );
    return;
  }

  if (FS.view === "journal") {
    const items = fsJournal();
    v.replaceChildren(
      h("p", { class: "crumb" }, h("a", { onclick: () => { FS.view = "list"; render(); } }, "← Форми"), " / Журнал"),
      h("h2", {}, "Журнал формувань"),
      h("p", { class: "note" }, "У журналі немає імен і даних дітей: лише назва форми, дата і статус."),
      ...(items.length ? items.map(it => h("div", { class: "jrow" },
          h("b", {}, it.title),
          h("small", {}, new Date(it.createdAt).toLocaleString("uk-UA")),
          h("small", {}, "Статус: " + it.status),
          h("button", { class: "jdel", onclick: () => {
            fsSaveJournal(fsJournal().filter(x => x.id !== it.id)); render();
          }}, "Видалити запис")))
        : [h("p", { class: "status" }, "Записів ще немає.")]),
      h("button", { class: "btn", onclick: () => { FS.view = "edit"; FS.values = {}; render(); } }, "Нова форма")
    );
  }
}

window.formsView = formsView;
