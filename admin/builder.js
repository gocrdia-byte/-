// Конструктор: чернетка видна в телефоні одразу, у додатку після «Зберегти».
async function design(){
 const load=async()=>ok(await db.from("app_settings").select("value").eq("id","app").single()).value;
 let v=await load(), tab="emg", drag=null;
 const names={emg:"Екстрено",sub:"Суб’єкти",alg:"Алгоритми",forms:"Форми",more:"Ще"};
 const fill=()=>{v.tabs??=Object.keys(names).map(id=>({id,label:names[id],on:true}));v.blocks??=[];
  if(!v.seeded){v.seeded=true;v.partnersTitle="Партнери";v.blocks.push({tab:"*",pos:"footer",type:"partner",text:"",url:"",img:"partners/sluzhba_dnipro.png",align:"center",w:100})}};fill();
 const frame=h("iframe",{src:"../www/index.html?preview=1",style:"box-sizing:border-box;position:sticky;top:12px;width:390px;max-width:100%;height:min(780px,calc(100vh - 24px));border:10px solid #1B1442;border-radius:36px;background:#fff"});
 const send=()=>frame.contentWindow?.postMessage({draft:v,tab},location.origin);
 const cards=new Map();
 const ctx=h("div",{style:"display:grid;gap:6px;background:#fff;border:2px solid var(--violet);border-radius:8px;padding:10px;max-height:70vh;overflow:auto"},"Відкрийте потрібний екран на телефоні праворуч.");
 let seen="";
 const context=at=>{
  if(at.tab!==tab){tab=at.tab;draw()}
  const sig=JSON.stringify(at);if(sig===seen)return;seen=sig;
  const st=v.structure??={};st.hidden??={};st.subdistricts??={};v.texts??={};
  const again=()=>{seen="";change()};
  const check=(key,label)=>h("label",{style:"display:flex;gap:6px;align-items:center"},h("input",{type:"checkbox",checked:!st.hidden[key],style:"width:auto;min-width:0",onchange:e=>{if(e.target.checked)delete st.hidden[key];else st.hidden[key]=true;change()}}),label);
  const rows=[h("b",{},"Налаштування відкритого екрана")];
  if(at.cats){
   rows.push(h("b",{},"Розділи на цій сторінці (зніміть галочку, щоб прибрати)"),
    ...at.cats.map(c=>check("c:"+at.key+"|"+c,c==="__districts"?"Райони міста":c)));
   if(at.empty.length)rows.push(btn("✕ Прибрати всі порожні розділи",()=>{at.empty.forEach(c=>st.hidden["c:"+at.key+"|"+c]=true);again()}));
   if(at.subs.length)rows.push(h("b",{},"Підрайони"),...at.subs.map(n=>{const k="d:"+at.hid+"|"+n,off=st.hidden[k];
    return h("div",{className:"bar"},h("span",{style:"flex:1"},off?n+" (прибрано)":n),btn(off?"Повернути":"✕ Прибрати",()=>{if(off)delete st.hidden[k];else st.hidden[k]=true;again()}))}));
  }
  rows.push(h("b",{},"Тексти цього екрана (порожнє поле прибирає текст)"),
   ...at.texts.map(k=>h("div",{className:"bar"},
    h("textarea",{rows:Math.min(6,Math.ceil(k.length/50)||1),value:v.texts[k]??k,style:"flex:1;min-width:0",oninput:e=>{if(e.target.value===k)delete v.texts[k];else v.texts[k]=e.target.value;change()}}),
    btn("↺",()=>{delete v.texts[k];again()}))));
  ctx.replaceChildren(...rows);
 };
 onmessage=e=>{if(e.origin!==location.origin)return;const d=e.data;if(d==="ready")return send();
  if(d.at)return context(d.at);
  if(d.select!=null){const c=cards.get(v.blocks[d.select]);if(c){c.scrollIntoView({block:"center",behavior:"smooth"});c.style.borderColor="#FF5B7F";setTimeout(()=>c.style.borderColor="",1500)}}
  if(d.move){const{from,before,pos,align}=d.move,b=v.blocks[from],next=before==null?null:v.blocks[before];if(!b)return;b.pos=pos;b.align=align;
   if(next!==b){v.blocks.splice(from,1);v.blocks.splice(next?v.blocks.indexOf(next):v.blocks.length,0,b)}change();draw()}};
 const change=()=>{dirty=true;send()};
 const input=(o,k,ph,tag="input")=>h(tag,{value:o[k]||"",placeholder:ph,oninput:e=>{o[k]=e.target.value;change()}});
 const btn=(text,f)=>h("button",{className:"ghost",textContent:text,onclick:f});
 const select=(value,opts,f)=>h("select",{onchange:e=>f(e.target.value)},opts.map(([k,l])=>h("option",{value:k,textContent:l,selected:k===value})));
 const panel=h("div",{style:"flex:1;min-width:300px;display:grid;gap:8px;align-content:start"});
 const move=(arr,from,to)=>{arr.splice(to,0,...arr.splice(from,1));change();draw()};
 const sortable=(el,arr,item)=>{el.draggable=true;el.ondragstart=()=>drag=item;el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();if(arr.includes(drag)&&drag!==item)move(arr,arr.indexOf(drag),arr.indexOf(item))};return el};
 const types=[["heading","Заголовок"],["text","Текст"],["card","Картка"],["button","Кнопка"],["image","Зображення"],["partner","Партнер"]];
 const upload=(o,k)=>h("input",{type:"file",accept:"image/png,image/jpeg",onchange:async e=>{const f=e.target.files[0];if(!f)return;const img=await createImageBitmap(f),s=Math.min(1,500/Math.max(img.width,img.height)),c=h("canvas",{width:img.width*s,height:img.height*s});c.getContext("2d").drawImage(img,0,0,c.width,c.height);o[k]=c.toDataURL("image/png");if(o[k].length>400000)o[k]=c.toDataURL("image/jpeg",.85);change()}});

 // ===== Структура Суб’єктів: райони, громади, підрайони, тексти сторінок =====
 // Ключі: "root" — головна; "r:<район>"; "h:<громада>"; "d:<громада>|<підрайон>"
 async function structSection(){
  const st=v.structure??={}; st.subdistricts??={}; st.hidden??={}; st.text??={};
  const[allRegs,hroms]=await Promise.all([all("regions"),all("hromady")]),regs=allRegs.filter(r=>!CITY_ID.test(r.id));
  const ctl=(key,label)=>h("label",{style:"display:flex;gap:6px;align-items:center"},
   h("input",{type:"checkbox",checked:!st.hidden[key],style:"width:auto;min-width:0",onchange:e=>{if(e.target.checked)delete st.hidden[key];else st.hidden[key]=true;change()}}),label);
  const txt=(key,ph)=>h("textarea",{rows:2,value:st.text[key]||"",placeholder:ph,style:"width:100%;box-sizing:border-box",oninput:e=>{st.text[key]=e.target.value;change()}});
  const box=(...kids)=>h("div",{style:"background:#fff;border:2px solid var(--line);border-radius:8px;padding:8px;display:grid;gap:6px"},...kids);
  const subRows=hid=>{
   const list=st.subdistricts[hid]??=[], addIn=h("input",{placeholder:"Назва підрайону, наприклад «Соборний район»"});
   return [...list.map((name,i)=>h("div",{style:"display:grid;gap:4px;border-top:1px dashed var(--line);padding-top:6px"},
     h("div",{style:"display:flex;gap:8px;align-items:center;flex-wrap:wrap"},h("b",{style:"flex:1;min-width:160px"},"▸ "+name),
      ctl("d:"+hid+"|"+name,"Показувати"),btn("Видалити",()=>{list.splice(i,1);change();draw()})),
     txt("d:"+hid+"|"+name,"Текст сторінки підрайону (порожньо — без тексту)"))),
    h("div",{className:"bar"},addIn,btn("+ Додати підрайон",()=>{const n=addIn.value.trim();if(!n)return;if(!list.includes(n))list.push(n);change();draw()}))];
  };
  const hromCard=g=>h("div",{style:"display:grid;gap:6px;padding-left:10px;border-left:3px solid var(--violet)"},
   h("b",{},"Громада: "+g.name),ctl("h:"+g.id,"Показувати в застосунку"),txt("h:"+g.id,"Текст сторінки громади (порожньо — без тексту)"),...subRows(g.id));
  const sections=[box(h("b",{},"Головна сторінка «Суб’єкти»"),txt("root","Текст на головній сторінці (порожньо — без тексту)"))];
  for(const r of regs)sections.push(box(h("b",{},"Район: "+r.name),ctl("r:"+r.id,"Показувати в застосунку"),txt("r:"+r.id,"Текст сторінки району (порожньо — без тексту)"),
   ...hroms.filter(g=>g.region_id===r.id).map(hromCard)));
  const orphan=hroms.filter(g=>!regs.some(r=>r.id===g.region_id));
  if(orphan.length)sections.push(box(h("b",{},"Громади без району (вкажіть район в адмінці «Громади»)"),...orphan.map(hromCard)));
  return h("div",{style:"display:grid;gap:8px"},h("h3",{},"Структура Суб’єктів: райони, громади, підрайони"),
   h("p",{class:"note"},"Тут можна змінити тексти сторінок, сховати район чи громаду, додати або прибрати підрайон. Райони і громади створюються в розділах «Райони» та «Громади»."),
   ...sections);
 }

 async function draw(){
  const versions=ok(await db.from("app_versions").select("*").order("id",{ascending:false}).limit(20));
  panel.replaceChildren(
   h("div",{className:"bar"},h("button",{textContent:"Зберегти",onclick:publish}),btn("Скасувати зміни",async()=>{v=await load();fill();dirty=false;seen="";send();draw()})),
   ctx,
   h("h3",{},"Вкладки (перетягуйте мишкою)"),
   ...v.tabs.map(t=>sortable(h("div",{className:"bar"},"⠿",h("input",{type:"checkbox",checked:t.on,style:"width:auto;min-width:0",onchange:e=>{t.on=e.target.checked;change()}}),input(t,"label","Назва"),btn("Відкрити",()=>{tab=t.id;send();draw()})),v.tabs,t)),
   btn("Додати вкладку",()=>{const id="c_"+Date.now();v.tabs.push({id,label:"Нова",on:true});tab=id;change();draw()}),
   h("h3",{},"Елементи на вкладці «"+(v.tabs.find(t=>t.id===tab)?.label||tab)+"»"),
   ...v.blocks.filter(b=>b.tab===tab||b.tab==="*").map(b=>{const card=sortable(h("div",{style:"background:#fff;border:2px solid var(--line);border-radius:8px;padding:8px;display:grid;gap:6px"},
     h("b",{},"⠿ "+types.find(x=>x[0]===b.type)[1]),
     b.type==="image"?"":input(b,"text",b.type==="partner"?"Назва партнера":"Текст","textarea"),
     b.type==="image"||b.type==="partner"?upload(b,"img"):"",
     b.type==="button"||b.type==="partner"?input(b,"url","Посилання (https://, tel:, mailto:)"):"",
     select(b.pos||"bottom",[["top","Над вмістом"],["bottom","Під вмістом"],["footer","У самому низу"]],x=>{b.pos=x;change()}),
     select(b.align||"center",[["left","Ліворуч"],["center","По центру"],["right","Праворуч"]],x=>{b.align=x;change()}),
     select(String(b.w||100),[["100","На всю ширину"],["50","Половина"],["33","Третина"]],x=>{b.w=+x;change()}),
     select(b.tab==="*"?"*":"one",[["one","Тільки на цій вкладці"],["*","На всіх вкладках"]],x=>{b.tab=x==="*"?"*":tab;change();draw()}),
     btn("Видалити",()=>{v.blocks.splice(v.blocks.indexOf(b),1);change();draw()})),v.blocks,b);cards.set(b,card);return card}),
   ...(tab==="sub"?[await structSection()]:[]),
   h("div",{className:"bar",style:"flex-wrap:wrap"},types.map(([type,l])=>btn("+ "+l,()=>{v.blocks.push({tab:type==="partner"?"*":tab,type,text:type==="partner"?"Назва партнера":l,url:"",pos:type==="partner"?"footer":"bottom"});change();draw()}))),
   input(v,"partnersTitle","Заголовок над партнерами"),
   h("h3",{},"Стрічка новин"),input(v,"ticker","Свій текст (порожньо: заголовки новин)"),
   select(v.tickerPos||"bottom",[["bottom","Знизу"],["top","Зверху"]],x=>{v.tickerPos=x;change()}),
   select(v.tickerOn===false?"0":"1",[["1","Показувати"],["0","Приховати"]],x=>{v.tickerOn=x==="1";change()}),
   select(String(v.tickerSpeed||6),[["3","Повільно"],["6","Звичайна швидкість"],["10","Швидко"]],x=>{v.tickerSpeed=+x;change()}),
   h("h3",{},"Шапка"),select(v.logoSide||"left",[["left","Логотип ліворуч"],["right","Логотип праворуч"]],x=>{v.logoSide=x;change()}),input(v,"title","Назва"),input(v,"subtitle","Підзаголовок"),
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
