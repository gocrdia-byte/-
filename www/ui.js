// Новий вигляд, новини з архівом, звернення дитини, прихований вхід в адмінпанель
(() => {
  document.head.append(h("style", {}, `
  marquee{display:none!important} body{background:#F6F5FB;padding-bottom:0!important}
  header.bar{background:linear-gradient(120deg,#5B2DB8,#3D2386)!important;border:0!important;border-radius:0 0 26px 26px}
  header.bar::after,header.bar::before{content:none!important}
  .card,.emg{border-radius:18px;box-shadow:0 2px 10px #2b0b6f12;transition:transform .1s}
  .card:active,.emg:active,.ncard:active,.kid:active{transform:scale(.98)}
  .row{display:flex;justify-content:space-between;align-items:center}
  .strip{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 0 12px}
  .ncard{flex:0 0 72%;max-width:300px;scroll-snap-align:start;background:#fff;border:1px solid #DCD6F0;border-radius:18px;padding:14px;cursor:pointer;text-align:left;font:inherit;color:#1C1240}
  .ncard small{display:block;color:#A3461F;font-weight:700;margin-bottom:6px}
  .link{background:none;border:0;color:#3D2386;font:700 14px Montserrat,sans-serif;cursor:pointer;padding:8px 0}
  .kid{display:block;width:100%;text-align:left;border:2px solid #7C4DDB;background:#EFE8FF;color:#2B0B6F;border-radius:20px;padding:16px;margin:14px 0;font:600 15px Montserrat,sans-serif;cursor:pointer}
  .kform :is(textarea,input){width:100%;box-sizing:border-box;border:1px solid #CFC7EC;border-radius:14px;padding:12px;margin:6px 0 12px;font:inherit}
  .art{white-space:pre-wrap;line-height:1.6}.art+img,.photo{max-width:100%;border-radius:18px}`));

  // Звернення дітей ідуть у базу САЙТУ Спілки
  const SITE = supabase.createClient("https://pqcuarqgwzmjpnxespvy.supabase.co", "sb_publishable_8ST0o1owRX51wXxuH-nBVw_tPP7oevG", { auth: { persistSession: false, autoRefreshToken: false, storageKey: "csi-site" } });
  const view = () => document.getElementById("view");
  const show = (...x) => { view().replaceChildren(...x.filter(Boolean)); scrollTo(0, 0); };
  const safe = u => /^https?:\/\//i.test(u || "") ? u : "";
  const news = async () => (await loadNews_()).slice().sort((a, b) => b.id - a.id);
  const isArchive = n => /архів/i.test(n.cat || "");
  const isService = n => /оновлення/i.test(n.cat || "");
  const card = (n, back) => h("button", { class: "ncard", onclick: () => article(n, back) },
    h("small", {}, [n.cat, n.date].filter(Boolean).join(" · ")), h("b", {}, n.title || ""));

  function article(n, back) {
    show(h("button", { class: "link", onclick: back }, "← Назад"),
      h("small", {}, [n.cat, n.date].filter(Boolean).join(" · ")), h("h2", {}, n.title || ""),
      safe(n.photo) ? h("img", { class: "photo", src: n.photo, alt: "" }) : null,
      h("p", { class: "art" }, n.text || ""),
      safe(n.link) ? h("a", { href: n.link, target: "_blank", rel: "noopener" }, "Джерело ↗") : null);
  }

  window.newsView = async function (archive = false) {
    const list = (await news()).filter(n => !isService(n) && isArchive(n) === (archive === true));
    show(h("h2", {}, archive === true ? "Архів новин" : "Новини та оголошення"),
      h("button", { class: "link", onclick: () => newsView(archive !== true) }, archive === true ? "← Актуальні" : "Архів новин →"),
      ...(list.length ? list.map(n => h("div", { class: "strip" }, card(n, () => newsView(archive)))) : [h("p", {}, "Поки що порожньо.")]));
  };

  function childView() {
    const msg = h("textarea", { rows: 5, maxLength: 2000, placeholder: "Що сталося? Пиши так, як можеш." });
    const place = h("input", { maxLength: 200, placeholder: "Де ти? (місто, село, школа) — за бажанням" });
    const contact = h("input", { maxLength: 200, placeholder: "Як з тобою безпечно зв’язатися — за бажанням" });
    const out = h("p", { role: "status" });
    const send = h("button", { class: "kid", onclick: async () => {
      if (msg.value.trim().length < 5) return out.textContent = "Напиши хоча б кілька слів.";
      send.disabled = true;
      const { error } = await SITE.from("child_appeals").insert({ message: msg.value.trim(), place: place.value.trim(), contact: contact.value.trim() });
      send.disabled = !error;
      out.textContent = error ? "Не вдалося надіслати. Зателефонуй 116 111 або 102." : "Повідомлення надіслано. Якщо тобі загрожує небезпека зараз — телефонуй 102 або 112.";
      if (!error) msg.value = place.value = contact.value = "";
    } }, "Надіслати");
    show(h("h2", {}, "Тобі страшно або тебе кривдять?"),
      h("p", {}, "Ти не винен і не винна. Про це можна й треба розповісти."),
      h("p", {}, h("b", {}, "Якщо небезпека зараз, телефонуй: "), h("a", { href: "tel:102" }, "102"), " · ", h("a", { href: "tel:112" }, "112"), " · ", h("a", { href: "tel:116111" }, "116 111 (дитяча лінія)")),
      h("div", { class: "kform" }, msg, place, contact,
        h("p", {}, "Повідомлення отримає ГС «Центр суспільних ініціатив». Це не служба порятунку, і його можуть прочитати не одразу. Щоб захистити тебе, Спілка передасть інформацію поліції та службі у справах дітей. Ім’я називати не обов’язково."),
        send, out));
  }

  const emg = window.emgView;
  window.emgView = function () {
    emg();
    const box = h("div", {});
    view().prepend(box, h("button", { class: "kid", onclick: childView }, "💜 Мене кривдять. Мені потрібна допомога"));
    news().then(l => {
      const act = l.filter(n => !isArchive(n) && !isService(n)).slice(0, 6), upd = l.find(isService);
      if (act.length) box.append(h("div", { class: "row" }, h("h2", {}, "Новини та важливе"), h("button", { class: "link", onclick: () => newsView() }, "Всі →")),
        h("div", { class: "strip" }, ...act.map(n => card(n, () => emgView()))));
      if (upd) view().append(h("p", { class: "status" }, "Останнє оновлення: " + (upd.date || upd.title)));
    });
  };

  // Прихований вхід: утримувати логотип 3 секунди
  const logo = document.querySelector("header .tile");
  let t;
  logo.style.cssText += ";user-select:none;-webkit-user-select:none;-webkit-touch-callout:none";
  logo.addEventListener("pointerdown", () => t = setTimeout(() => location.href = CFG.adminUrl || "admin/", 3000));
  ["pointerup", "pointerleave", "pointercancel"].forEach(e => logo.addEventListener(e, () => clearTimeout(t)));
  logo.addEventListener("contextmenu", e => e.preventDefault());
  if (state.tab === "emg") emgView();
})();
