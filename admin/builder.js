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
 let seen="",now={tab:"emg",texts:[]},turn=0;
 const context=at=>{const sig=JSON.stringify(at);if(sig===seen)return;seen=sig;now=at;tab=at.tab;draw()};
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
 const upload=(o,k)=>h("input",{type:"file",accept:"image/png,image/jpeg",onchange:async e=>{const f=e.target.files[0];if(!f)return;const img=await createImageBitmap(f),s=Math.min(1,500/Math.max(img.width,img.height)),c=h("canvas",{width:img.width*s,height:img.height*s});c.getContext("2d").drawImage(img,0,0,c.width,c.height);o[k]=c.toDataURL("image/png");if(o[k].length>400000)o[k]=c.toDataURL("image/jpeg",.85);change();draw()}});

 const card=(title,...kids)=>h("section",{style:"background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px;display:grid;gap:8px"},h("b",{style:"font-size:15px"},title),...kids);
 const fold=(title,...kids)=>h("details",{style:"background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px"},h("summary",{style:"cursor:pointer;font-weight:700"},title),h("div",{style:"display:grid;gap:8px;margin-top:8px"},...kids));
 const del=(b,label)=>{const x=btn(label,()=>{if(!x.dataset.sure){x.dataset.sure=1;x.textContent="Точно видалити? Натисніть ще раз";return}v.blocks.splice(v.blocks.indexOf(b),1);change();draw()});x.style.color="#C0264B";return x};
 const toggle=(key,label)=>h("label",{style:"display:flex;gap:6px;align-items:center"},h("input",{type:"checkbox",checked:!v.structure.hidden[key],style:"width:auto;min-width:0",onchange:e=>{if(e.target.checked)delete v.structure.hidden[key];else v.structure.hidden[key]=true;change()}}),label);
 const partner=b=>{const box=h("div",{style:"display:grid;gap:6px;border-top:1px solid var(--line);padding-top:8px"},
   b.img?h("img",{src:b.img.startsWith("partners/")?"../www/"+b.img:b.img,style:"max-height:60px;max-width:200px"}):h("i",{},"Логотип ще не вибрано"),
   input(b,"text","Назва партнера"),input(b,"url","Сайт партнера (https://…)"),h("label",{},"Замінити логотип ",upload(b,"img")),del(b,"Видалити партнера"));cards.set(b,box);return box};
 const block=b=>{const box=card(types.find(x=>x[0]===b.type)[1],
   b.type==="image"?upload(b,"img"):input(b,"text","Текст","textarea"),
   b.type==="button"?input(b,"url","Посилання (https://, tel:, mailto:)"):"",
   select(b.tab==="*"?"all":b.screen?"screen":"tab",[["screen","Показувати тільки на цьому екрані"],["tab","На всій вкладці"],["all","На всіх вкладках"]],x=>{b.tab=x==="all"?"*":tab;b.screen=x==="screen"?now.screen:"";change();draw()}),
   select(b.pos||"bottom",[["top","Над вмістом"],["bottom","Під вмістом"],["footer","У самому низу"]],x=>{b.pos=x;change()}),
   del(b,"Видалити блок"));cards.set(b,box);return box};
 async function draw(){
  const mine=++turn;
  const versions=ok(await db.from("app_versions").select("*").order("id",{ascending:false}).limit(10));
  if(mine!==turn)return;
  const st=v.structure??={};st.hidden??={};st.subdistricts??={};st.text??={};v.texts??={};cards.clear();
  const open=id=>{tab=id;now={tab:id,texts:[],screen:id};seen="";send();draw()};
  const screen=[];
  if(now.key)screen.push(h("textarea",{rows:2,value:st.text[now.key]||"",placeholder:"Пояснювальний текст на цій сторінці",oninput:e=>{st.text[now.key]=e.target.value;change()}}));
  if(now.key&&now.key!=="root")screen.push(toggle(now.key,"Показувати цю сторінку в додатку"));
  if(now.cats)screen.push(h("b",{},"Розділи на сторінці"),...now.cats.map(c=>toggle("c:"+now.key+"|"+c,c==="__districts"?"Райони міста":c)));
  if(now.hid&&now.key.startsWith("h:")){const list=st.subdistricts[now.hid]??=[],add=h("input",{placeholder:"Назва нового підрайону"});
   screen.push(h("b",{},"Підрайони"),...now.subs.map(n=>toggle("d:"+now.hid+"|"+n,n)),add,btn("+ Додати підрайон",()=>{const n=add.value.trim();if(!n||list.includes(n))return;list.push(n);seen="";change();draw()}))}
  const own=v.blocks.filter(b=>b.type!=="partner"&&(b.tab===tab||b.tab==="*")&&(!b.screen||b.screen===now.screen));
  const texts=(now.texts||[]).map(k=>h("div",{className:"bar"},h("textarea",{rows:Math.min(5,Math.ceil(k.length/50)||1),value:v.texts[k]??k,oninput:e=>{if(e.target.value===k)delete v.texts[k];else v.texts[k]=e.target.value;change()}}),btn("↺",()=>{delete v.texts[k];change();draw()})));
  panel.replaceChildren(...[
   h("div",{style:"position:sticky;top:0;z-index:2;background:var(--bg);padding:6px 0;display:grid;gap:6px"},
    h("div",{className:"bar",style:"margin:0"},h("button",{textContent:"Зберегти в додаток",onclick:publish}),btn("Скасувати зміни",async()=>{v=await load();fill();dirty=false;seen="";send();draw()})),
    h("div",{style:"display:flex;flex-wrap:wrap;gap:4px"},v.tabs.map(t=>{const x=btn(t.label,()=>open(t.id));if(t.id===tab)x.style.cssText="background:var(--deep);color:#fff";return x})),
    h("b",{},"Зараз редагуєте: "+(v.tabs.find(t=>t.id===tab)?.label||"Ще")+(now.title?" › "+now.title:""))),
   screen.length?card("Ця сторінка",...screen):"",
   card("Партнери (видно внизу додатка)",...v.blocks.filter(b=>b.type==="partner").map(partner),
    h("button",{textContent:"+ Додати партнера",onclick:()=>{const b={tab:"*",type:"partner",pos:"footer",text:"",url:"",img:""};v.blocks.push(b);change();draw()}}),input(v,"partnersTitle","Заголовок над партнерами")),
   ...own.map(block),
   card("Додати на цей екран",h("div",{style:"display:flex;flex-wrap:wrap;gap:4px"},types.filter(t=>t[0]!=="partner").map(([type,l])=>btn("+ "+l,()=>{v.blocks.push({tab,screen:now.screen,type,text:l,url:"",pos:"bottom"});change();draw()})))),
   fold("Тексти цього екрана",...texts),
   fold("Вкладки: назви, порядок, видимість",...v.tabs.map(t=>sortable(h("div",{className:"bar"},"⠿",h("input",{type:"checkbox",checked:t.on,style:"width:auto;min-width:0",onchange:e=>{t.on=e.target.checked;change()}}),input(t,"label","Назва")),v.tabs,t)),
    btn("Додати вкладку",()=>{const id="c_"+Date.now();v.tabs.push({id,label:"Нова",on:true});change();open(id)})),
   fold("Шапка",input(v,"title","Назва"),input(v,"subtitle","Підзаголовок"),select(v.logoSide||"left",[["left","Логотип ліворуч"],["right","Логотип праворуч"]],x=>{v.logoSide=x;change()}),h("label",{},"Логотип ",upload(v,"logo"))),
   fold("Попередні версії",...versions.map(x=>h("div",{className:"bar"},new Date(x.at).toLocaleString("uk")+", "+(x.author||""),btn("Відкрити",()=>{v=structuredClone(x.value);fill();change();draw()}))))
  ].filter(Boolean));
 }
 async function publish(){
  if(!ok(await db.from("app_versions").select("id").limit(1)).length)ok(await db.from("app_versions").insert({value:await load(),author:"початкова"}));
  ok(await db.from("app_settings").update({value:v}).eq("id","app"));
  ok(await db.from("app_versions").insert({value:v,author:me.email}));
  dirty=false;alert("Збережено. Додаток оновиться за кілька секунд.");draw();
 }
 main.replaceChildren(h("div",{style:"display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start"},panel,frame));draw();
}
