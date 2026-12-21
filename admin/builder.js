// Конструктор: чернетка видна в телефоні одразу, у додатку після «Зберегти».
async function design(){
 const load=async()=>ok(await db.from("app_settings").select("value").eq("id","app").single()).value;
 let v=await load(), tab="emg", drag=null;
 const names={emg:"Екстрено",sub:"Суб’єкти",alg:"Алгоритми",forms:"Форми",more:"Ще"};
 const fill=()=>{v.tabs??=Object.keys(names).map(id=>({id,label:names[id],on:true}));v.blocks??=[]};fill();
 const frame=h("iframe",{src:"../www/index.html?preview=1",style:"width:390px;max-width:100%;height:760px;border:10px solid #1B1442;border-radius:36px;background:#fff"});
 const send=()=>frame.contentWindow?.postMessage({draft:v,tab},location.origin);
 onmessage=e=>{if(e.origin===location.origin&&e.data==="ready")send()};
 const change=()=>{dirty=true;send()};
 const input=(o,k,ph,tag="input")=>h(tag,{value:o[k]||"",placeholder:ph,oninput:e=>{o[k]=e.target.value;change()}});
 const btn=(text,f)=>h("button",{className:"ghost",textContent:text,onclick:f});
 const select=(value,opts,f)=>h("select",{onchange:e=>f(e.target.value)},opts.map(([k,l])=>h("option",{value:k,textContent:l,selected:k===value})));
 const panel=h("div",{style:"flex:1;min-width:300px;display:grid;gap:8px;align-content:start"});
 const move=(arr,from,to)=>{arr.splice(to,0,...arr.splice(from,1));change();draw()};
 const sortable=(el,arr,item)=>{el.draggable=true;el.ondragstart=()=>drag=item;el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();if(arr.includes(drag)&&drag!==item)move(arr,arr.indexOf(drag),arr.indexOf(item))};return el};
 const types=[["heading","Заголовок"],["text","Текст"],["card","Картка"],["button","Кнопка"],["image","Зображення"]];
 async function draw(){
  const versions=ok(await db.from("app_versions").select("*").order("id",{ascending:false}).limit(20));
  panel.replaceChildren(
   h("div",{className:"bar"},h("button",{textContent:"Зберегти",onclick:publish}),btn("Скасувати зміни",async()=>{v=await load();fill();dirty=false;send();draw()})),
   h("h3",{},"Вкладки (перетягуйте мишкою)"),
   ...v.tabs.map(t=>sortable(h("div",{className:"bar"},"⠿",h("input",{type:"checkbox",checked:t.on,style:"width:auto;min-width:0",onchange:e=>{t.on=e.target.checked;change()}}),input(t,"label","Назва"),btn("Відкрити",()=>{tab=t.id;send();draw()})),v.tabs,t)),
   btn("Додати вкладку",()=>{const id="c_"+Date.now();v.tabs.push({id,label:"Нова",on:true});tab=id;change();draw()}),
   h("h3",{},"Елементи на вкладці «"+(v.tabs.find(t=>t.id===tab)?.label||tab)+"»"),
   ...v.blocks.filter(b=>b.tab===tab).map(b=>sortable(h("div",{style:"background:#fff;border:1px solid var(--line);border-radius:8px;padding:8px;display:grid;gap:6px"},
     h("b",{},"⠿ "+types.find(x=>x[0]===b.type)[1]),
     b.type==="image"?"":input(b,"text","Текст","textarea"),
     b.type==="button"||b.type==="image"?input(b,"url","Посилання (https://, tel:, mailto:)"):"",
     select(b.pos||"bottom",[["top","Над вмістом вкладки"],["bottom","Під вмістом вкладки"]],x=>{b.pos=x;change()}),
     btn("Видалити",()=>{v.blocks.splice(v.blocks.indexOf(b),1);change();draw()})),v.blocks,b)),
   h("div",{className:"bar"},types.map(([type,l])=>btn("+ "+l,()=>{v.blocks.push({tab,type,text:l,url:"",pos:"bottom"});change();draw()}))),
   h("h3",{},"Стрічка новин"),input(v,"ticker","Свій текст (порожньо: заголовки новин)"),
   select(v.tickerPos||"bottom",[["bottom","Знизу"],["top","Зверху"]],x=>{v.tickerPos=x;change()}),
   select(v.tickerOn===false?"0":"1",[["1","Показувати"],["0","Приховати"]],x=>{v.tickerOn=x==="1";change()}),
   h("h3",{},"Шапка"),input(v,"title","Назва"),input(v,"subtitle","Підзаголовок"),
   h("label",{},"Логотип (до 300 КБ)",h("input",{type:"file",accept:"image/png,image/jpeg",onchange:e=>{const f=e.target.files[0];if(!f||f.size>300000)return alert("Файл має бути до 300 КБ");const r=new FileReader();r.onload=()=>{v.logo=r.result;change()};r.readAsDataURL(f)}})),
   h("h3",{},"Попередні версії"),
   ...versions.map(x=>h("div",{className:"bar"},new Date(x.at).toLocaleString("uk")+", "+(x.author||""),btn("Відкрити цю версію",()=>{v=structuredClone(x.value);fill();change();draw();alert("Версію відкрито в телефоні. Щоб повернути її в додаток, натисніть «Зберегти».")}))));
 }
 async function publish(){
  if(!ok(await db.from("app_versions").select("id").limit(1)).length)ok(await db.from("app_versions").insert({value:await load(),author:"початкова"}));
  ok(await db.from("app_settings").update({value:v}).eq("id","app"));
  ok(await db.from("app_versions").insert({value:v,author:me.email}));
  dirty=false;alert("Збережено. Додаток оновиться за кілька секунд.");draw();
 }
 main.replaceChildren(h("div",{style:"display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start"},panel,frame));draw();
}
