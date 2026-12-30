// Build bar (drag and drop), the tower info panel on the left, and the guide on the home page.
(()=>{
const el=(tag,id,parent=document.body)=>{const e=document.createElement(tag);if(id)e.id=id;parent.append(e);return e};
const bar=el('div','build'),info=el('div','tinfo'),guide=$('guide');
bar.className=info.className='box hide';

let drag=null,shownInfo='';
const myLane=()=>lanes&&lanes.find(l=>l.id==me);

// ----- drag an icon onto the map, lift your finger to build -----
function cellAt(e){
  // on touch screens the tower floats above the finger so you can see it
  const lift=e.pointerType=='mouse'?0:56,py=e.clientY-lift;
  if(document.elementFromPoint(e.clientX,e.clientY)?.closest('#build,#mini,#top,#corner-btns'))return null;
  const [wx,wy]=unP(e.clientX,py),l=myLane(),x=wx-l.i*G;
  if(x<0||x>=W||wy<0||wy>=H)return null;
  return Math.max(0,Math.min(H-2,Math.round(wy-1)))*W+Math.max(0,Math.min(W-2,Math.round(x-1)));
}
function preview(){
  if(!drag)return;
  const l=myLane(),c=drag.e&&cellAt(drag.e),p=R.players[me],q=RACES[p.race].t[drag.k];
  ghost=c==null?null:{l,c,k:drag.k,bad:p.gold<q.cost?'Not enough gold':blockReason(l,c)};
}
function endDrag(e){
  if(!drag)return;
  const moved=drag.moved,k=drag.k;drag.e=e;preview();
  const g0=ghost;drag=ghost=null;
  if(moved&&g0&&!g0.bad&&e.type=='pointerup'){act(g0.l,'b',g0.c,k);shownInfo=''}
  else if(moved&&g0&&g0.bad)toast(g0.bad);
  if(moved){peek=null}
  refresh();
}
function toast(text){
  const t=el('div','toast');t.textContent=text;setTimeout(()=>t.remove(),1600);
}
let peek=null;   // tower type whose description is open
function makeBar(ri){
  bar.innerHTML='';bar.dataset.race=ri;
  RACES[ri].t.forEach((q,k)=>{
    const b=el('button','',bar);b.className='t'+k;b.title=q.n;b.setAttribute('aria-label',q.n);
    b.innerHTML=`<img src="${portrait(ri,k)}" alt="" draggable="false">`;
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);
      drag={k,x:e.clientX,y:e.clientY,moved:false,e:null};peek=k;sel=null;panel();refresh();
    };
    b.onpointermove=e=>{
      if(!drag)return;
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>10)drag.moved=true;
      if(drag.moved){drag.e=e;preview();refresh()}
    };
    b.onpointerup=b.onpointercancel=endDrag;
  });
}
// scroll the map while a tower is held near the edge
setInterval(()=>{
  if(!drag?.moved||!drag.e)return;
  const {clientX:x,clientY:y}=drag.e,step=14/zoom;
  if(y<90)camY-=step;else if(y>innerHeight-95&&y<innerHeight-60)camY+=step;
  if(x<30)camX-=step;else if(x>innerWidth-30)camX+=step;
  clamp();preview();
},40);

// ----- left panel -----
function refresh(){
  const playing=!!lanes&&!over&&!out(me);
  bar.classList.toggle('hide',!playing||!!(sel&&sel.l.tw[sel.c]));
  if(!playing){info.classList.add('hide');document.body.classList.remove('info');return}
  const ri=R.players[me].race;
  if(bar.dataset.race!=ri)makeBar(ri);
  const hasRapid = lanes && myLane() && Object.values(myLane().tw||{}).some(t=>t.k==1);
[...bar.children].forEach((b,k)=>{
  b.classList.toggle('poor',R.players[me].gold<RACES[ri].t[k].cost);
  b.classList.toggle('on',peek===k);
  b.classList.toggle('tutorial', !hasRapid && k==1 && lastWave==0);
});
  const tw=sel&&sel.l.tw[sel.c];
  const key=tw?'s'+[R.players[sel.l.id].race,tw.k,tw.lv]:peek!=null&&!drag?.moved?'p'+[ri,peek]:'';
  if(key!==shownInfo){
    shownInfo=key;
    info.innerHTML=key?'<button id="tclose" aria-label="Close">✕</button>'+(tw?towerInfo(R.players[sel.l.id].race,tw.k,tw.lv):towerInfo(ri,peek)+'<p class="hint">Drag the icon onto the map and lift your finger to build.</p>'):'';
    info.scrollTop=0;
    if(key)$('tclose').onclick=()=>{peek=null;sel=null;panel();refresh()};
  }
  info.classList.toggle('hide',!key);
  document.body.classList.toggle('info',!!key);
}
addEventListener('pointerup',()=>setTimeout(()=>{if(sel&&sel.l.tw[sel.c])peek=null;if(lanes)refresh()}));
// tapping the map closes the description
cv.addEventListener('pointerdown',()=>{peek=null});
setInterval(()=>{if(lanes)refresh()},150);

// ----- guide -----
function guidePage(ri){
  const r=RACES[ri];
  return `<h3 style="color:${r.c}">${r.n}: ${r.role}</h3>
  <p><b>Strong:</b> ${r.strong}<br><b>Weak:</b> ${r.weak}<br><b>Passive:</b> ${r.passive}</p>
  <h3>How to play ${r.n} well</h3><ol>${r.play.map(s=>'<li>'+s+'</li>').join('')}</ol>
  <h3>Towers</h3><div class="grid">${r.t.map((q,k)=>'<div class="tcard">'+towerInfo(ri,k)+'</div>').join('')}</div>`;
}
const basics=`<h3>The goal</h3><p>Stop enemies walking from the portal to your gate. Each leak costs 1 life, a boss costs 5. There are ${WAVES} waves. From wave ${LATE.from+1}, every wave brings tougher, faster and more numerous enemies, plus extra gold to keep upgrading.</p>
<h3>Controls</h3><ul><li>Tap a tower icon to read about it. Drag it onto the map and lift your finger to build.</li><li>Tap a built tower to upgrade, sell or change its target.</li><li>Drag the map to move; pinch or use the mouse wheel to zoom.</li></ul>
<h3>Mazes</h3><p>Ground enemies walk around your towers, so a long winding path means more time under fire. You cannot seal the path completely. Walls are cheap, deal no damage and cannot be upgraded.</p>
<h3>Flying enemies</h3><p>Wyverns, bats, dragons and the phoenix ignore your maze and fly straight down the middle. The wave counter says "Flying" before they arrive. Only some towers can hit them.</p>
<h3>Armour</h3><p>Light enemies have none, medium block 15%, heavy 35% and bosses 25%. Crystal magic ignores half of it, Frost a quarter. Poison ignores it all.</p>
<h3>Targeting</h3><ul><li><b>First:</b> closest to the exit (default).</li><li><b>Strongest:</b> highest HP, good for bosses.</li><li><b>Weakest:</b> lowest HP, good for cleaning up leaks.</li><li><b>Closest:</b> nearest to the tower.</li></ul>
<h3>Every race, stage by stage</h3><ul><li><b>Waves 1–5:</b> cheap walls and one or two rapid towers. Do not spend everything on one expensive tower.</li><li><b>Waves 6–12:</b> add area damage, and anti-air before the first flyers.</li><li><b>Waves 13–20:</b> add your support tower and combine effects.</li><li><b>Waves 21–30:</b> save for your ultimate.</li><li><b>Waves 31–${WAVES}:</b> upgrade everything to tier 3 and add more ultimates.</li></ul>`;
function showGuide(page){
  const tabs=['Basics',...RACES.map(r=>r.n)];
  guide.innerHTML='<div class="tabs">'+tabs.map((n,i)=>`<button data-i="${i}" class="${i==page?'on':''}">${n}</button>`).join('')+'<button data-i="x">✕ Close</button></div><div class="page">'+(page?guidePage(page-1):basics)+'</div>';
  guide.classList.remove('hide');guide.scrollTop=0;
}
guide.onclick=e=>{const i=e.target.closest('button[data-i]')?.dataset.i;if(i==null)return;i=='x'?guide.classList.add('hide'):showGuide(+i)};
$('help').textContent='📖 Towers & how to play';
$('help').onclick=()=>guide.classList.contains('hide')?showGuide(0):guide.classList.add('hide');

const css=el('style','',document.head);
css.textContent=`
#build{position:fixed;left:50%;transform:translateX(-50%);bottom:var(--b);display:flex;gap:4px;padding:4px!important;z-index:3;border-radius:12px;background:#14100ccc!important;border-color:#c9a24b!important}
#build button{width:44px;height:44px;min-height:0;padding:0;border:2px solid transparent;border-radius:8px;background:none;touch-action:none}
#build img{width:100%;height:100%;pointer-events:none;-webkit-touch-callout:none}
#build .poor{filter:grayscale(1) brightness(.55)}#build .on{border-color:#ffe27a}
#tinfo{position:fixed;left:var(--l);top:calc(var(--t) + 54px);bottom:var(--b);width:clamp(210px,28vw,320px);box-sizing:border-box;overflow-y:auto;touch-action:pan-y;z-index:5;font-size:12px;background:#14100cf2!important;border-color:#c9a24b!important;padding:8px 10px}
#tclose{position:sticky;top:0;float:right;min-height:32px;padding:4px 10px}
#tinfo h4,.tcard h4{display:flex;gap:6px;align-items:center;margin:0;font-size:15px;color:#ffe27a}
#tinfo h4 img,.tcard h4 img{width:34px;height:34px}
.role{opacity:.75;margin:2px 0}#tinfo p,.tcard p{margin:5px 0;line-height:1.35}
#tinfo table,.tcard table{border-collapse:collapse;width:100%}
#tinfo td,#tinfo th,.tcard td,.tcard th{border-bottom:1px solid #ffffff22;padding:2px 4px 2px 0;text-align:left}
.better{color:#7dff7a}i{font-style:normal;opacity:.8}.hint{opacity:.7}
body.info #mini,body.info #hb{display:none!important}
body.info #panel{left:calc(var(--l) + clamp(210px,28vw,320px) + 6px)!important}
body.info #build{left:calc(50% + clamp(210px,28vw,320px)/2)}
#toast{position:fixed;left:50%;top:40%;transform:translateX(-50%);background:#8c1f1f;padding:8px 14px;border-radius:6px;font-weight:bold;z-index:6;pointer-events:none}
#guide{inset:0!important;overflow-y:auto;touch-action:pan-y;text-align:left!important;border-radius:0;background:#08131ffa!important;z-index:9;padding:0 max(12px,env(safe-area-inset-left)) 20px!important}
#guide .tabs{position:sticky;top:0;background:#08131f;display:flex;gap:6px;flex-wrap:wrap;padding:8px 0;justify-content:center}
#guide .tabs .on{border-color:#5f5;background:#1d4a2a}
#guide .page{max-width:900px;margin:0 auto;font-size:14px;line-height:1.4;user-select:text;-webkit-user-select:text}
#guide .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
.tcard{border:1px solid #6d5d32;border-radius:8px;padding:8px;background:#14100c;font-size:12px}
@media(max-height:500px){#lobby #heroes button{width:74px;padding:2px}#lobby #heroes img{height:42px}#lobby #name,#lobby #card button,#lobby #card input{min-height:38px}#card>*{margin:1px auto!important}}`;
})();
