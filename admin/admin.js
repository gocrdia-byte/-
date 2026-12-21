const $=s=>document.querySelector(s), main=$("main"), nav=$("nav");
function h(tag,props={},...kids){const e=document.createElement(tag);Object.assign(e,props);e.append(...kids.flat());return e}
if(!CFG.url){main.textContent="Заповніть url і key у файлі config.js.";throw 0}
const db=supabase.createClient(CFG.url,CFG.key); let me, dirty=false;
const ok=r=>{if(r.error){alert("Помилка: "+r.error.message);throw r.error}return r.data};
const S="https://docs.google.com/spreadsheets/d/e/2PACX-1vTZeEFArIlCgp7JC-1D34eCX94-SSJPW-1eJWXym9EeyRN3wu6p6JsyngBC0nRsv0FF_CqTgf1uFTEK/pub?single=true&output=csv&gid=";
// поле: [колонка Supabase, підпис = заголовок у Google Таблиці]
const T={
 contacts:["Контакти",528835000,[["hromada_id","Громада_ID"],["name","Установа"],["cat","Категорія"],["phone","Телефон"],["email","Email"],["note","Примітка"],["district","Район"],["level","Рівень"]]],
 regions:["Райони",493817484,[["id","ID"],["name","Назва"]]],
 hromady:["Громади",2099745989,[["id","ID"],["region_id","Район_ID"],["name","Назва"]]],
 npa:["НПА","",[["topic","Сфера"],["title","Назва"],["number","Номер"],["url","Посилання"]]],
 news:["Новини",1394524233,[["date","Дата"],["cat","Категорія"],["title","Заголовок"],["text","Текст"],["link","Посилання"],["photo","Фото"]]],
 family_forms:["Сімейні форми",1889906045,[["name","Назва"],["description","Опис"],["note","Примітка"]]]};
async function all(t){let out=[];for(let i=0;;i+=1000){const d=ok(await db.from(t).select("*").order("id").range(i,i+999));out.push(...d);if(d.length<1000)return out}}
function csv(s){const o=[];let r=[],f="",q=false;s=s.replace(/^\uFEFF/,"");for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c=='"'){if(s[i+1]=='"'){f+='"';i++}else q=false}else f+=c}else if(c=='"')q=true;else if(c==","){r.push(f);f=""}else if(c=="\n"){r.push(f);o.push(r);r=[];f=""}else if(c!="\r")f+=c}if(f||r.length){r.push(f);o.push(r)}return o}
async function importSheet(t){const[,gid,cols]=T[t];
 const res=await fetch(gid===""?S.split("?")[0]+"?output=csv":S+gid);if(!res.ok)return alert("Аркуш недоступний");
 const[head,...rows]=csv(await res.text());
 const data=rows.filter(r=>r.some(c=>c.trim())).map((r,n)=>Object.fromEntries(cols.map(([k,l],i)=>{let x=head.findIndex(v=>v.trim()==l);if(x<0&&(t=="news"||t=="family_forms"))x=i;return[k,(r[x]||"").trim()]})));
 if(confirm(`Імпортувати рядків: ${data.length}?`)){ok(await db.from(t).insert(data));table(t)}}
async function table(t){const[,,cols]=T[t],rows=await all(t),changed=new Map(),body=h("tbody");dirty=false;
 const line=row=>{const tr=h("tr",{},cols.map(([k])=>h("td",{},h("input",{value:row[k]??"",oninput:e=>{row[k]=e.target.value;changed.set(row,tr);tr.className="dirty";dirty=true}}))),
  h("td",{},h("button",{className:"ghost",textContent:"Видалити",onclick:async()=>{if(!confirm("Видалити рядок?"))return;if(row.id&&!row.isNew)ok(await db.from(t).delete().eq("id",row.id));changed.delete(row);tr.remove()}})));return tr};
 body.append(...rows.map(line));
 const save=async()=>{for(const[row,tr]of changed){const{isNew,...v}=row;const d=ok(isNew?await db.from(t).insert(v).select().single():await db.from(t).update(v).eq("id",row.id).select().single());Object.assign(row,d);delete row.isNew;tr.className="";changed.delete(row)}dirty=false;alert("Збережено")};
 const add=()=>{const row={isNew:true},tr=line(row);body.prepend(tr);tr.querySelector("input").focus()};
 const find=h("input",{placeholder:"Пошук",oninput:e=>{for(const tr of body.children)tr.hidden=![...tr.querySelectorAll("input")].some(i=>i.value.toLowerCase().includes(e.target.value.toLowerCase()))}});
 main.replaceChildren(h("div",{className:"bar"},h("button",{textContent:"Зберегти",onclick:save}),h("button",{className:"ghost",textContent:"Додати",onclick:add}),
  rows.length?"":h("button",{className:"ghost",textContent:"Імпорт з Google Таблиці",onclick:()=>importSheet(t)}),find),
  h("div",{className:"wrap"},h("table",{},h("thead",{},h("tr",{},cols.map(c=>h("th",{},c[1])),h("th"))),body)))}
async function users(){const list=ok(await db.from("profiles").select("*").order("created_at"));
 const call=async body=>{const r=await db.functions.invoke("admin-users",{body});if(r.error)return alert("Не вдалося виконати. Перевірте, чи опублікована функція admin-users і чи пароль не коротший за 8 символів.");alert("Готово");users()};
 main.replaceChildren(h("div",{className:"wrap"},h("table",{},list.map(u=>{
  const pos=h("input",{value:u.position||"",placeholder:"Посада"}),st=h("select",{},[["pending","Очікує"],["approved","Схвалено"],["blocked","Заблоковано"]].map(([v,l])=>h("option",{value:v,textContent:l,selected:v==u.status})));
  return h("tr",{},h("td",{},h("b",{},u.full_name||""),h("br"),u.email),h("td",{},pos),h("td",{},st),h("td",{},
   h("button",{textContent:"Зберегти",onclick:async()=>{if(u.id==me.id&&st.value!="approved")return alert("Не можна заблокувати себе");ok(await db.from("profiles").update({position:pos.value,status:st.value}).eq("id",u.id));alert("Збережено")}})," ",
   h("button",{className:"ghost",textContent:"Новий пароль",onclick:()=>{const p=prompt("Новий тимчасовий пароль (від 8 символів)");if(p)call({action:"password",id:u.id,password:p})}})," ",
   h("button",{className:"ghost",textContent:"Видалити",onclick:()=>confirm("Видалити користувача "+u.email+"?")&&call({action:"delete",id:u.id})})))}))))}
async function design(){const v=ok(await db.from("app_settings").select("value").eq("id","app").single()).value;
 const names={emg:"Екстрено",sub:"Суб’єкти",alg:"Алгоритми",forms:"Форми",more:"Ще"};v.tabs??=Object.keys(names).map(id=>({id,label:names[id],on:true}));
 const list=h("div");const draw=()=>list.replaceChildren(...v.tabs.map((t,i)=>h("div",{className:"bar"},h("input",{type:"checkbox",checked:t.on,style:"width:auto;min-width:0",onchange:e=>t.on=e.target.checked}),h("input",{value:t.label,oninput:e=>t.label=e.target.value}),
  h("button",{className:"ghost",textContent:"↑",disabled:!i,onclick:()=>{v.tabs.splice(i-1,0,...v.tabs.splice(i,1));draw()}}))));draw();
 const field=(k,label)=>h("label",{},label,h("input",{value:v[k]||"",oninput:e=>v[k]=e.target.value}));
 const logo=h("input",{type:"file",accept:"image/png,image/jpeg",onchange:e=>{const f=e.target.files[0];if(f.size>300000)return alert("Логотип має бути до 300 КБ");const r=new FileReader();r.onload=()=>v.logo=r.result;r.readAsDataURL(f)}});
 main.replaceChildren(h("div",{className:"box"},h("h3",{},"Вкладки: порядок, назви, видимість"),list,field("title","Назва в шапці"),field("subtitle","Підзаголовок"),h("label",{},"Логотип",logo),field("ticker","Стрічка новин знизу (порожньо: заголовки новин)"),
  h("label",{},h("input",{type:"checkbox",checked:v.tickerOn!==false,style:"width:auto;min-width:0",onchange:e=>v.tickerOn=e.target.checked})," Показувати стрічку"),
  h("button",{textContent:"Зберегти",onclick:async()=>{ok(await db.from("app_settings").update({value:v}).eq("id","app"));alert("Збережено")}})))}
async function journal(){const d=ok(await db.from("audit_log").select("*").order("id",{ascending:false}).limit(300));
 const A={INSERT:"Додав",UPDATE:"Змінив",DELETE:"Видалив",PASSWORD:"Змінив пароль"};
 main.replaceChildren(h("p",{},"Останні 300 дій"),h("div",{className:"wrap"},h("table",{},d.map(x=>h("tr",{},h("td",{},new Date(x.at).toLocaleString("uk")),h("td",{},x.user_email||"система"),h("td",{},A[x.action]||x.action),h("td",{},T[x.entity]?.[0]||x.entity),
  h("td",{},h("details",{},h("summary",{},"Що саме"),"Було: "+JSON.stringify(x.old)?.slice(0,600),h("br"),"Стало: "+JSON.stringify(x.new)?.slice(0,600))))))))}
function login(){const n=h("input",{placeholder:"ПІБ (для реєстрації)"}),e=h("input",{placeholder:"Електронна пошта",type:"email"}),p=h("input",{placeholder:"Пароль",type:"password"});
 main.replaceChildren(h("div",{className:"box"},h("h2",{},"Вхід до панелі"),e,p,h("button",{textContent:"Увійти",onclick:async()=>{ok(await db.auth.signInWithPassword({email:e.value,password:p.value}));start()}}),n,
  h("button",{className:"ghost",textContent:"Зареєструватися",onclick:async()=>{ok(await db.auth.signUp({email:e.value,password:p.value,options:{data:{full_name:n.value}}}));alert("Заявку надіслано. Дочекайтеся схвалення адміністратора.");start()}})))}
async function start(){const{data:{session}}=await db.auth.getSession();$("#out").hidden=!session;nav.replaceChildren();if(!session)return login();
 me=ok(await db.from("profiles").select("*").eq("id",session.user.id).single());
 if(me.status!="approved")return main.replaceChildren(h("p",{},me.status=="blocked"?"Доступ заблоковано.":"Ваша заявка очікує схвалення адміністратора."));
 const pages=[...Object.keys(T).map(k=>[T[k][0],()=>table(k)]),["Вигляд додатку",design],...(me.role=="admin"?[["Користувачі",users],["Журнал дій",journal]]:[])];
 nav.append(...pages.map(([l,f])=>h("button",{className:"ghost",textContent:l,onclick:e=>{if(dirty&&!confirm("Є незбережені зміни. Перейти?"))return;dirty=false;for(const b of nav.children)b.className="ghost";e.target.className="on";f()}})));nav.firstChild.click()}
$("#out").onclick=async()=>{await db.auth.signOut();start()};onbeforeunload=e=>{if(dirty)e.preventDefault()};start();
