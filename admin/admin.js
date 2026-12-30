const $=s=>document.querySelector(s), main=$("main"), nav=$("nav");
function h(tag,props={},...kids){const e=document.createElement(tag);Object.assign(e,props);e.append(...kids.flat());return e}
if(!CFG.url){main.textContent="Заповніть url і key у файлі config.js.";throw 0}
const db=supabase.createClient(CFG.url,CFG.key); let me, dirty=false;
const ok=r=>{if(r.error){alert("Помилка: "+r.error.message);throw r.error}return r.data};
const CATS=["Поліція","Служба у справах дітей","Екстрене реагування","Освіта","Охорона здоров’я та реабілітація","Соціальний захист","Притулки та центри для постраждалих","Інші суб’єкти"];
const LEVELS=[["Обласний","Обласний"],["Всеукраїнський","Всеукраїнський"]];
// поле: [колонка, підпис = заголовок у CSV, тип, джерело]
// тип: sel — випадаючий список; sub — підрайон вибраної громади (з Конструктора); list — підказки з уже внесених значень; текст — звичайне поле
const T={
 contacts:["Контакти",528835000,[["hromada_id","Громада_ID","sel","hromady"],["name","Установа","list"],["cat","Категорія","sel","cats"],["district","Район","sub"],["address","Адреса"],["phone","Телефон"],["email","Email"],["note","Примітка"],["level","Рівень","sel","levels"]]],
 regions:["Райони",493817484,[["id","ID"],["name","Назва"]]],
 hromady:["Громади",2099745989,[["id","ID"],["region_id","Район_ID","sel","regions"],["name","Назва"]]],
 npa:["НПА","",[["topic","Сфера"],["title","Назва"],["number","Номер"],["url","Посилання"]]],
 news:["Новини",1394524233,[["date","Дата"],["cat","Категорія"],["title","Заголовок"],["text","Текст"],["link","Посилання"],["photo","Фото"]]],
 family_forms:["Сімейні форми",1889906045,[["name","Назва"],["description","Опис"],["note","Примітка"]]]};
async function all(t){let out=[];for(let i=0;;i+=1000){const d=ok(await db.from(t).select("*").order("id").range(i,i+999));out.push(...d);if(d.length<1000)return out}}
function csv(s){const o=[];let r=[],f="",q=false;s=s.replace(/^\uFEFF/,"");for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c=='"'){if(s[i+1]=='"'){f+='"';i++}else q=false}else f+=c}else if(c=='"')q=true;else if(c==","){r.push(f);f=""}else if(c=="\n"){r.push(f);o.push(r);r=[];f=""}else if(c!="\r")f+=c}if(f||r.length){r.push(f);o.push(r)}return o}
async function importCsv(t,cols,f){
 const[head=[],...rows]=csv(await f.text()), names=head.map(x=>x.trim());
 const idx=cols.map(([k,l])=>{let i=names.indexOf(l);if(i<0)i=names.indexOf(k);return i});
 if(idx.every(i=>i<0))return alert("У файлі немає жодного потрібного заголовка. У першому рядку мають бути назви колонок (як у таблиці).");
 const items=rows.filter(r=>r.some(x=>x.trim())).map(r=>Object.fromEntries(cols.map(([k],j)=>[k,idx[j]>=0?(r[idx[j]]||"").trim():""])));
 if(!confirm(`Додати ${items.length} рядків до «${T[t][0]}»?`))return;
 for(let i=0;i<items.length;i+=500)ok(await db.from(t).insert(items.slice(i,i+500)));
 alert("Імпортовано рядків: "+items.length);table(t);
}
// додає до списку значення, які вже є в таблиці, щоб вони не показувалися як «немає в списку»
function merge(base,vals){const m=new Map(base);for(const x of vals)if(x&&!m.has(x))m.set(x,x);return [...m]}
const CITY_ID=/^R(.+)-(\d+)$/i;
const CITY={"дніпровська":["Амур-Нижньодніпровський","Індустріальний","Новокодацький","Самарський","Соборний","Центральний","Чечелівський","Шевченківський"],
 "кам’янська":["Дніпровський","Заводський","Південний"],
 "криворізька":["Довгинцівський","Інгулецький","Металургійний","Покровський","Саксаганський","Тернівський","Центрально-Міський"]};
async function addCityDistricts(){
 const have=new Set((await all("regions")).map(r=>String(r.id).toLowerCase())),rows=[],found=new Set();
 for(const g of await all("hromady")){const key=String(g.name||"").trim().toLowerCase().replace(/['ʼ`]/g,"’").split(" ")[0];
  if(!CITY[key])continue;found.add(key);
  CITY[key].forEach((n,i)=>{const id="R"+g.id+"-"+(i+1);if(!have.has(id.toLowerCase()))rows.push({id,name:n+" район"})})}
 if(rows.length)ok(await db.from("regions").insert(rows));
 alert("Додано рядків: "+rows.length+(found.size<3?". Не всі три громади знайдено за назвою, перевірте вкладку «Громади».":""));
 table("regions");
}
async function table(t){
 const[title,,cols]=T[t], rows=await all(t), changed=new Map(), body=h("tbody");
 dirty=false;
 const opts={}, lists={};
 const st=cols.some(c=>c[2]==="sub")?(ok(await db.from("app_settings").select("value").eq("id","app").single()).value?.structure||{}):{};
 // Районами міста є рядки «Райони» з ID виду R<ID громади>-<номер>, наприклад Rh1-1
 const cityRows=cols.some(c=>c[2]==="sub")?(await all("regions")).filter(r=>CITY_ID.test(r.id)):[];
 const subsOf=hid=>[...new Set([...cityRows.filter(r=>r.id.match(CITY_ID)[1].toLowerCase()===String(hid).toLowerCase()).sort((a,b)=>a.id.localeCompare(b.id,"uk",{numeric:true})).map(r=>r.name),...(st.subdistricts?.[hid]||[])])];
 for(const c of cols){
  const[k,,kind,src]=c;
  if(kind==="sel"){
   if(src==="hromady") opts[k]=merge([["oblast","Обласні та всеукраїнські органи (oblast)"],...(await all("hromady")).map(g=>[g.id,g.name])],[]);
   else if(src==="regions") opts[k]=(await all("regions")).filter(r=>!CITY_ID.test(r.id)).map(r=>[r.id,r.name]);
   else if(src==="cats") opts[k]=merge(CATS.map(x=>[x,x]),rows.map(r=>r.cat));
   else opts[k]=merge(LEVELS,rows.map(r=>r.level));
  }
  if(kind==="list") lists[k]=[...new Set(rows.map(r=>r[k]).filter(Boolean))].sort();
 }
 const mark=(row,tr)=>{changed.set(row,tr);tr.className="dirty";dirty=true};
 // Райони плашками: можна обрати кілька або всі; зберігаються в одному полі через «; »
 const chips=(row,tr,k)=>{
  const box=h("div",{style:"display:flex;flex-wrap:wrap;gap:4px;min-width:260px"});
  const draw=()=>{
   const sel=String(row[k]||"").split(";").map(x=>x.trim()).filter(Boolean), list=[...new Set([...subsOf(row.hromada_id),...sel])];
   if(!list.length)return box.replaceChildren("Не застосовується");
   const set=v=>{row[k]=list.filter(x=>v.includes(x)).join("; ");mark(row,tr);draw()};
   const chip=(text,on,fn)=>h("button",{type:"button",className:on?"":"ghost",textContent:(on?"✓ ":"")+text,onclick:fn,style:"border-radius:20px;padding:4px 10px;font-size:12px"});
   const full=list.every(x=>sel.includes(x));
   box.replaceChildren(chip("Усі райони",full,()=>set(full?[]:list)),
    ...list.map(x=>chip(x,sel.includes(x),()=>set(sel.includes(x)?sel.filter(y=>y!==x):[...sel,x]))),
    h("input",{type:"hidden",value:row[k]||""}));
  };
  draw();return box;
 };
 const field=(row,tr,c,redraw)=>{
  const[k,,kind]=c;
  if(kind==="sub")return chips(row,tr,k);
  if(kind==="sel"){
   const list=opts[k];
   const cur=row[k]??"", items=[["","— не вказано —"],...list];
   if(cur&&!items.some(x=>x[0]===cur))items.push([cur,cur+" (немає в списку)"]);
   return h("select",{onchange:e=>{row[k]=e.target.value;mark(row,tr);if(k==="hromada_id"){row.district="";redraw()}}},
    items.map(([v,l])=>h("option",{value:v,textContent:l,selected:v===cur})));
  }
  const el=h("input",{value:row[k]??"",oninput:e=>{row[k]=e.target.value;mark(row,tr)}});
  if(kind==="list")el.setAttribute("list","dl-"+t+"-"+k);
  return el;
 };
 const line=row=>{
  const tr=h("tr",{}), cells=[];
  const redraw=()=>{const i=cols.findIndex(c=>c[2]==="sub");if(i>=0)cells[i].replaceChildren(field(row,tr,cols[i],redraw))};
  cols.forEach((c,i)=>cells[i]=h("td",{},field(row,tr,c,redraw)));
  tr.append(...cells,h("td",{},h("button",{className:"ghost",textContent:"Видалити",onclick:async()=>{if(!confirm("Видалити рядок?"))return;if(row.id&&!row.isNew)ok(await db.from(t).delete().eq("id",row.id));changed.delete(row);tr.remove()}})));
  return tr;
 };
 body.append(...rows.map(line));
 const save=async()=>{for(const[row,tr]of changed){const{isNew,...v}=row;const d=ok(isNew?await db.from(t).insert(v).select().single():await db.from(t).update(v).eq("id",row.id).select().single());Object.assign(row,d);delete row.isNew;tr.className="";changed.delete(row)}dirty=false;alert("Збережено")};
 const add=()=>{const row={isNew:true},tr=line(row);changed.set(row,tr);tr.className="dirty";dirty=true;body.prepend(tr);tr.querySelector("input,select").focus()};
 const find=h("input",{placeholder:"Пошук",oninput:e=>{for(const tr of body.children)tr.hidden=![...tr.querySelectorAll("input,select")].some(i=>(i.value||"").toLowerCase().includes(e.target.value.toLowerCase()))}});
 const file=h("input",{type:"file",accept:".csv,text/csv",hidden:true,onchange:e=>{const f=e.target.files[0];if(f)importCsv(t,cols,f);e.target.value=""}});
 const delAll=async()=>{if(!confirm(`Видалити ВСІ записи таблиці «${title}»? Це не можна скасувати.`)||!confirm("Остаточно? Усі рядки буде стерто."))return;ok(await db.from(t).delete().not("id","is",null));table(t)};
 const dls=Object.entries(lists).map(([k,vals])=>h("datalist",{id:"dl-"+t+"-"+k},vals.map(x=>h("option",{value:x}))));
 main.replaceChildren(h("div",{className:"bar",style:"flex-wrap:wrap"},h("button",{textContent:"Зберегти",onclick:save}),h("button",{className:"ghost",textContent:"Додати",onclick:add}),
   t==="regions"?h("button",{className:"ghost",textContent:"+ Райони трьох міст",onclick:addCityDistricts}):"",
   h("button",{className:"ghost",textContent:"Імпорт CSV",onclick:()=>file.click()}),h("button",{className:"ghost",textContent:"Видалити всі",onclick:delAll}),find,file),
  ...dls,
  h("div",{className:"wrap"},h("table",{},h("thead",{},h("tr",{},cols.map(c=>h("th",{},c[1])),h("th"))),body)))}
async function users(){const list=ok(await db.from("profiles").select("*").order("created_at"));
 const call=async body=>{const r=await db.functions.invoke("admin-users",{body});if(r.error)return alert("Не вдалося виконати. Перевірте, чи опублікована функція admin-users і чи пароль не коротший за 8 символів.");alert("Готово");users()};
 main.replaceChildren(h("div",{className:"wrap"},h("table",{},list.map(u=>{
  const pos=h("input",{value:u.position||"",placeholder:"Посада"}),st=h("select",{},[["pending","Очікує"],["approved","Схвалено"],["blocked","Заблоковано"]].map(([v,l])=>h("option",{value:v,textContent:l,selected:v==u.status})));
  return h("tr",{},h("td",{},h("b",{},u.full_name||""),h("br"),u.email),h("td",{},pos),h("td",{},st),h("td",{},
   h("button",{textContent:"Зберегти",onclick:async()=>{if(u.id==me.id&&st.value!="approved")return alert("Не можна заблокувати себе");ok(await db.from("profiles").update({position:pos.value,status:st.value}).eq("id",u.id));alert("Збережено")}})," ",
   h("button",{className:"ghost",textContent:"Новий пароль",onclick:()=>{const p=prompt("Новий тимчасовий пароль (від 8 символів)");if(p)call({action:"password",id:u.id,password:p})}})," ",
   h("button",{className:"ghost",textContent:"Видалити",onclick:()=>confirm("Видалити користувача "+u.email+"?")&&call({action:"delete",id:u.id})})))}))))}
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
 async function proposals(){
 main.replaceChildren("Завантаження…");
 const P=ok(await db.from("ai_proposals").select("*").eq("status","new").order("id")),S=ok(await db.from("ai_sources").select("*").is("confirmed",null)),C=ok(await db.from("contacts").select("id,name")),G=ok(await db.from("ai_settings").select("*").single());
 const cfg=v=>db.from("ai_settings").update(v).eq("id",1);
 const often=h("select",{onchange:async()=>ok(await cfg({every_hours:+often.value}))},...[[0,"Лише вручну"],[12,"Двічі на день"],[24,"Щодня"],[84,"Двічі на тиждень"],[168,"Щотижня"]].map(([v,t])=>h("option",{value:v,textContent:t,selected:v==G.every_hours})));
 const box=(...x)=>h("div",{style:"background:#fff;border:1px solid #ddd;border-radius:12px;padding:12px;margin:8px 0"},...x);
 const link=u=>h("a",{href:/^https?:/.test(u)?u:"#",target:"_blank",rel:"noopener",textContent:u});
 const btn=(t,fn)=>h("button",{type:"button",textContent:t,style:"margin:6px 6px 0 0",onclick:async()=>{ok(await fn());proposals()}});
 const set=(t,id,k,v)=>db.from(t).update({[k]:v}).eq(t=="ai_sources"?"hromada_id":"id",id);
 main.replaceChildren(h("h2",{textContent:"Пропозиції помічника"}),
  box(h("b",{textContent:"Як часто перевіряти: "}),often,h("div",{textContent:"Остання перевірка: "+(G.last_run?new Date(G.last_run).toLocaleString("uk-UA"):"ще не було")+(G.run_now?" · запуск у черзі (протягом години)":"")}),btn("Запустити зараз",()=>cfg({run_now:true})),btn("Оновити",async()=>({})),h("pre",{textContent:G.report||"",style:"white-space:pre-wrap;max-height:220px;overflow:auto"})),
  ...S.map(s=>box(h("b",{textContent:"Це офіційний сайт? "+(s.title||"")}),h("div",{},link(s.url)),btn("Так",()=>set("ai_sources",s.hromada_id,"confirmed",true)),btn("Ні",()=>set("ai_sources",s.hromada_id,"confirmed",false)))),
  ...P.map(p=>{const inp=h("input",{value:p.new_value,style:"width:100%"});return box(h("b",{textContent:(C.find(c=>c.id==p.contact_id)||{}).name||"Контакт"}),h("div",{textContent:(p.field=="phone"?"Телефон":"Email")+": було «"+(p.old_value||"—")+"» → стало:"}),inp,h("small",{textContent:p.snippet}),h("div",{},link(p.source_url)),btn("Прийняти",()=>db.rpc("ai_accept",{pid:p.id,val:inp.value.trim()})),btn("Відхилити",()=>set("ai_proposals",p.id,"status","rejected")))}),
  ...(S.length+P.length?[]:[h("p",{textContent:"Нових пропозицій немає."})]));}
 const pages=[...(me.role=="admin"?[["Пропозиції",proposals]]:[]),...Object.keys(T).map(k=>[T[k][0],()=>table(k)]),["Конструктор",design],...(me.role=="admin"?[["Користувачі",users],["Журнал дій",journal]]:[])];
 nav.append(...pages.map(([l,f])=>h("button",{className:"ghost",textContent:l,onclick:e=>{if(dirty&&!confirm("Є незбережені зміни. Перейти?"))return;dirty=false;for(const b of nav.children)b.className="ghost";e.target.className="on";f()}})));nav.firstChild.click()}
$("#out").onclick=async()=>{await db.auth.signOut();start()};onbeforeunload=e=>{if(dirty)e.preventDefault()};start();
