(() => {
 document.head.append(h("style",{},`
 body.ny::before{content:none} main{padding:8px 10px 76px} footer.legal{padding:8px 12px 84px}
 h2{margin:8px 2px 4px} h3{margin:10px 2px 4px} .note{margin:2px 2px 6px}
 #view>.card,#view>a.card{display:grid;grid-template-columns:42px 1fr 12px;column-gap:12px;align-items:center;margin:4px 0;padding:11px 12px;border:1px solid var(--line)!important;border-left:4px solid #5B2DB8!important;border-radius:16px}
 #view>.card:nth-of-type(even){border-left-color:#178A8A!important}
 #view>.card>*{grid-column:2;margin:0}
 #view>.card>.ic{grid-column:1;grid-row:1/span 3;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:#EFE8FF;color:#5B2DB8}
 #view>.card:nth-of-type(even)>.ic{background:#E0F4F4;color:#178A8A}
 .ic svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8}
 #view>.card::after{content:"›";grid-column:3;grid-row:1/span 3;font-size:24px;color:#8E86A8}
 #view>.card:has(a.call){display:block}#view>.card:has(a.call)::after{content:none}
 .steps li{margin:4px 0;border-radius:16px}
 #view:has(>.emg){display:grid;grid-template-columns:1fr 1fr;column-gap:8px;align-content:start}
 #view:has(>.emg)>*{grid-column:1/-1;min-width:0}
 #view>.emg{margin:4px 0;border-radius:16px}
 #view>.emg.q{grid-column:auto;flex-direction:column;align-items:flex-start;justify-content:center}
 .emg.q .d{text-align:left;max-width:none}
 .emg.first{background:#FFF0F3;border:2px solid #E8677F}
 #snow{position:fixed;inset:0;pointer-events:none;z-index:9}`));
 const view=document.getElementById("view");
 const icons=[ICON_DOC,ICON_PEOPLE,ICON_SHIELD,ICON_FOLDER];
 const pick=t=>/район|громад|служб|сім/i.test(t)?ICON_PEOPLE:/поліц|захист|правов|систем/i.test(t)?ICON_SHIELD:/форм|акт|архів/i.test(t)?ICON_FOLDER:icons[0];
 const decorate=()=>{
  view.querySelectorAll(":scope>.card:not(:has(.ic)):not(:has(a.call))").forEach(c=>c.prepend(rich("i",{class:"ic"},pick(c.textContent))));
  view.querySelectorAll(":scope>.emg").forEach(e=>e.classList.toggle("q",/tel:10[1-4]$/.test(e.getAttribute("href"))));
  if(state.tab==="sub"&&DATA&&!state.region&&!state.oblast)view.querySelectorAll(":scope>.card").forEach(c=>{
   const r=DATA.regions.find(x=>x.name===c.querySelector("b")?.textContent);if(!r||c.querySelector("small"))return;
   const g=hromadyOf(r);c.append(h("small",{"data-own":"1"},"Громад: "+g.length+" · установ: "+g.reduce((n,x)=>n+shown(x.contacts).length,0)))});
 };
 new MutationObserver(decorate).observe(view,{childList:true});
 window.moreView=()=>view.replaceChildren(h("h2",{},"Корисні матеріали"),h("p",{class:"note"},"Методичні рекомендації, нормативні акти та правові документи системи."),
  ...[["met","Методичні рекомендації «Реагуємо разом»","Посібник та практичні поради для фахівців"],["news","Новини та оголошення","Останні події, оновлення та важливі оголошення"],["family","Сімейні форми виховання","Усиновлення, опіка, прийомні сім’ї та ДБСТ"],["npa","Нормативні акти","Законодавство у сфері захисту прав дитини"],["about","Про систему та правові документи","Правові засади та інформація про платформу"]]
  .map(([id,t,s])=>h("div",{class:"card",onclick:()=>{state.tab=id;render()}},h("b",{},t),h("small",{},s))));
 render();

 // Сніг, який розлітається від пальця чи мишки
 if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 const c=document.body.appendChild(h("canvas",{id:"snow"})),x=c.getContext("2d");
 const size=()=>{c.width=innerWidth;c.height=innerHeight};size();addEventListener("resize",size);
 const F=Array.from({length:70},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:1+Math.random()*2.5,vx:0,vy:0}));
 let px=-999,py=-999;
 const at=e=>{px=e.clientX;py=e.clientY},off=()=>{px=py=-999};
 addEventListener("pointermove",at,{passive:true});addEventListener("pointerdown",at,{passive:true});
 addEventListener("touchmove",e=>at(e.touches[0]),{passive:true});
 ["pointerup","pointercancel","touchend"].forEach(n=>addEventListener(n,off));document.addEventListener("mouseleave",off);
 (function tick(){x.clearRect(0,0,c.width,c.height);x.fillStyle="#fff";x.shadowColor="#8A7BD0";x.shadowBlur=4;
  for(const f of F){const dx=f.x-px,dy=f.y-py,d=Math.hypot(dx,dy)||1;if(d<90){const k=(90-d)/60;f.vx+=dx/d*k;f.vy+=dy/d*k}
   f.vx*=.93;f.vy*=.93;f.x=(f.x+f.vx+Math.sin(f.y/40)*.3+c.width)%c.width;f.y+=f.vy+f.r*.35;if(f.y>c.height){f.y=-5;f.x=Math.random()*c.width}
   x.beginPath();x.arc(f.x,f.y,f.r,0,7);x.fill()}
  requestAnimationFrame(tick)})();
})();
