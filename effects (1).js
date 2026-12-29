// Visual effects. Each file in assets/fx/ is a row of square frames.
const fxImages={},vfx=[];
function fxImg(n){let i=fxImages[n];if(!i){i=fxImages[n]=new Image();i.src='assets/fx/'+n+'.png'}return i.complete&&i.naturalWidth?i:null}
function boom(l,n,x,y,w,dur){if(n=='alert'){w=2;y=H-1;x=MID+.5}if(vfx.length<150)vfx.push({l,n,x,y,w,dur,t:Date.now()})}
function frameAt(n,i,x,y,w,turn=0){const img=fxImg(n);if(!img)return;const s=img.height,c=img.width/s;
  g.save();g.translate(x,y);g.rotate(turn);g.drawImage(img,(i%c)*s,0,s,s,-w/2,-w/2,w,w);g.restore()}
// picture lying flat on the ground
function onGround(n,x,y,w,h,i=0){const img=fxImg(n);if(!img)return;const q=flat(x,y,w,h),s=img.height;
  if(q[2][0]<0||q[3][0]>innerWidth||q[2][1]<0||q[0][1]>innerHeight)return;
  const [a,b,,d]=q;g.save();g.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1]);
  g.globalAlpha=n=='range'?.2:n[0]=='s'?.45:1;g.drawImage(img,(i%(img.width/s))*s,0,s,s,0,0,1,1);g.restore()}
// one square each: entrance at the top of the path, exit at the bottom
function laneGround(lx){onGround('portal',lx+MID-.5,0,2,2,Math.floor(Date.now()/110));onGround('exit',lx+MID-.5,H-2,2,2)}
function drawEffects(){
  for(const l of lanes){
    const lx=l.i*G+.5,ri=R.players[l.id].race;
    for(const f of l.fx){const a=lift(lx+f.x,f.y+.5,2),b=lift(lx+f.tx,f.ty+.5,.4),p=Math.min(1,Math.max(0,1-f.life/.2));
      frameAt('shot'+ri,0,a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p,b[2]*1.6,Math.atan2(b[1]-a[1],b[0]-a[0]))}
  }
  const now=Date.now();
  for(let i=vfx.length-1;i>=0;i--){const v=vfx[i],p=(now-v.t)/1000/v.dur;
    if(p>=1){vfx.splice(i,1);continue}
    const img=fxImg(v.n);if(!img)continue;const [x,y,k]=lift(v.l.i*G+v.x,v.y,.6);
    g.globalAlpha=p>.7?(1-p)/.3:1;frameAt(v.n,Math.floor(p*img.width/img.height),x,y,k*v.w);g.globalAlpha=1}
  drawHeroes();snow();
}
const flakes=[...Array(110)].map(()=>[Math.random(),Math.random(),.6+Math.random()*1.8]);
function snow(){const t=Date.now()/1000;g.fillStyle='#fff9';
  for(const [a,b,r] of flakes){const x=((a+Math.sin(t*.5+b*9)*.02+t*.01*r)%1)*innerWidth,y=((b+t*.035*r)%1)*innerHeight;g.fillRect(x,y,r,r)}}

// ----- hero builders -----
const HERO=['crystal','peasant','frost','siege'],heroImgs={},heroes=new Map();
function heroImg(n){let i=heroImgs[n];if(!i){i=heroImgs[n]=new Image();i.src='assets/heroes/'+n+'.png'}return i.complete&&i.naturalWidth?i:null}
function heroOf(l){let h=heroes.get(l);if(!h)heroes.set(l,h={x:MID+3,y:H-5,tx:MID+3,ty:H-5,work:0,t:Date.now()});return h}
function drawHeroes(){
  const now=Date.now();
  for(const l of lanes){
    if(out(l.id))continue;
    const h=heroOf(l),dt=Math.min(.1,(now-h.t)/1000),dx=h.tx-h.x,dy=h.ty-h.y,d=Math.hypot(dx,dy);h.t=now;
    let pose='idle';
    if(d>.1){const m=Math.min(d,12*dt);h.x+=dx/d*m;h.y+=dy/d*m;pose='walk'}
    else if(h.work>0){h.work-=dt;pose='build'}
    const img=heroImg(HERO[R.players[l.id].race]+'_'+pose);if(!img)continue;
    const [x,y,k]=lift(l.i*G+h.x,h.y,0),w=k*2.8,bob=Math.sin(now/320+l.i),up=k*(.45+bob*.12);
    // small shadow on the ground, shrinking as the hero rises
    g.fillStyle='#02081266';g.beginPath();g.ellipse(x,y,k*(.6-bob*.06),k*(.24-bob*.025),0,0,7);g.fill();
    g.drawImage(img,(Math.floor(now/(pose=='idle'?260:130))%4)*160,0,160,160,x-w/2,y-w*.92-up,w,w);
  }
}
let armed=null;
addEventListener('load',()=>{
  const css=document.createElement('style');
  css.textContent='#heroes{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}#heroes button{padding:4px;width:84px}#heroes img{display:block;height:74px;margin:auto}#heroes .on,#bar .on{border:3px solid #5f5;background:#1d4a2a}#race{display:none}'
    +'#hb{position:fixed;left:calc(8px + env(safe-area-inset-left));bottom:92px;width:72px;height:72px;padding:2px;border-radius:50%;z-index:3}#hb img{width:100%;height:100%;object-fit:contain}'
    +'#bar{position:fixed;left:90px;right:8px;bottom:calc(6px + env(safe-area-inset-bottom));display:flex;gap:6px;justify-content:center;z-index:3}#bar button{padding:3px;min-width:64px;font-size:12px}#bar img{display:block;height:46px;margin:auto}';
  document.head.append(css);
  const el=(tag,id,parent)=>{const e=document.createElement(tag);e.id=id;parent.append(e);return e};
  const pick=document.createElement('div');pick.id='heroes';const race=$('race');race.parentNode.parentNode.insertBefore(pick,race.parentNode);
  const mark=()=>[...pick.children].forEach((b,i)=>b.classList.toggle('on',i==race.value));
  RACES.forEach((r,i)=>{const b=el('button','h'+i,pick);b.innerHTML='<img src="assets/heroes/'+HERO[i]+'.png" alt="">'+r.n;
    b.onclick=()=>{race.value=i;race.dispatchEvent(new Event('change'));mark()}});mark();
  const hb=el('button','hb',document.body),bar=el('div','bar',document.body);hb.setAttribute('aria-label','Builder');
  const close=()=>{armed=null;bar.innerHTML=''};
  const show=()=>{const p=R.players[me];bar.innerHTML='';
    RACES[p.race].t.forEach((q,k)=>{const b=el('button','t'+k,bar);b.className=armed===k?'on':'';
      b.innerHTML='<img src="'+portrait(p.race,k)+'" alt="">'+q[0]+' '+q[1]+'g';b.onclick=()=>{armed=k;sel=null;panel();show()}});
    const x=el('button','tx',bar);x.textContent='✕';x.onclick=close};
  hb.onclick=()=>{if(armed!==null)return close();armed=-1;const h=heroOf(lanes.find(l=>l.id==me));camX=R.order.indexOf(me)*G+W/2;camY=h.y;sel=null;panel();show()};
  const up=cv.onpointerup;
  cv.onpointerup=e=>{
    const placing=armed>=0&&drag&&!drag.moved;if(placing)sel=null;
    up(e);
    if(!sel)return;
    if(sel.l.tw[sel.c])return close();
    if(placing&&sel.l.id==me){const l=sel.l,c=sel.c;act(l,'b',c,armed);if(l.tw[c]){sel=null;panel()}}
  };
  const applied=window.apply;
  window.apply=ev=>{applied(ev);const l=lanes.find(l=>l.id==ev.p);if(l&&ev.a!='s'&&l.tw[ev.c]){const h=heroOf(l);h.tx=ev.c%W+2.6;h.ty=(ev.c/W|0)+2.4;h.work=1.2}};
  setInterval(()=>{const on=!!lanes&&!out(me)&&!over;hb.style.display=on?'':'none';if(!on&&armed!==null)close();
    if(on){const src='assets/heroes/'+HERO[R.players[me].race]+'.png';if(hb.dataset.s!=src)hb.innerHTML='<img src="'+(hb.dataset.s=src)+'" alt="">'}},300);
});

// ----- 2 second construction -----
const BUILD=2;
addEventListener('load',()=>{
  const applied=window.apply;
  window.apply=ev=>{applied(ev);const l=lanes.find(l=>l.id==ev.p),t=l&&l.tw[ev.c];
    // the tower blocks the path at once but cannot shoot until finished
    if(t&&ev.a!='s'){t.cd=BUILD;t.building=true;heroOf(l).work=BUILD}};
  const drawTower=window.tower;
  window.tower=(x,y,t,ri)=>{
    if(t.building&&t.cd<=0){t.building=false;const l=lanes.find(l=>Object.values(l.tw).includes(t));if(l)boom(l,'upgrade',x-l.i*G,y,4,.6)}
    if(!t.building)return drawTower(x,y,t,ri);
    const p=Math.min(1,Math.max(0,1-t.cd/BUILD)),[sx,sy,k]=lift(x,y,0),img=fxImg('build'),w=k*3;
    if(img)g.drawImage(img,Math.min(2,p*3|0)*img.height,0,img.height,img.height,sx-w/2,sy-w*.65,w,w);
    const bw=k*2.4,bh=Math.max(7,k*.4),top=sy-k*2.2;
    g.fillStyle='#000c';g.fillRect(sx-bw/2,top,bw,bh);g.fillStyle='#ffcc33';g.fillRect(sx-bw/2+1,top+1,(bw-2)*p,bh-2);
    g.strokeStyle='#8b7442';g.lineWidth=1;g.strokeRect(sx-bw/2,top,bw,bh);
    g.fillStyle='#fff';g.font='bold '+Math.max(11,k*.6)+'px Cinzel,serif';g.textAlign='center';g.fillText(Math.max(0,t.cd).toFixed(1)+'s',sx,top-4);
  };
});

// ----- fantasy look for menus, settings and HUD -----
addEventListener('load',()=>{
  const f=document.createElement('link');f.rel='stylesheet';f.href='https://fonts.googleapis.com/css2?family=Cinzel:wght@600;800&family=Marcellus&display=swap';document.head.append(f);
  const c=document.createElement('style');c.textContent=`
body,input,select{font-family:Marcellus,Georgia,serif}
button,h1,h2,h3,#info,#board td,#bar button,#panel button{font-family:Cinzel,Georgia,serif;font-weight:600}
#lobby button,#settings button{background:linear-gradient(#8a6a2a,#4a3511 55%,#2e210a);border:2px solid #d9b35a;border-radius:6px;color:#ffedb8;text-shadow:0 2px 2px #000;box-shadow:inset 0 1px 0 #fff4,inset 0 -3px 6px #0008,0 3px 8px #000a;letter-spacing:.04em}
#lobby button:active,#settings button:active{transform:translateY(2px)}
#start,#solo{background:linear-gradient(#2f7fb5,#14486e 55%,#0b2a44)!important}
#card,#settings{background:linear-gradient(#16202cf2,#0a1017f5)!important;border:3px solid #c9a24b!important;border-radius:10px!important;box-shadow:0 0 0 3px #3a2a0e,0 0 0 5px #8b7442,0 14px 40px #000c,inset 0 0 40px #000a!important;padding:14px 16px!important}
#name,#code{background:#060b11;border:2px solid #8b7442;border-radius:6px;color:#ffedb8;text-align:center}
#rc{color:#ffd86b;letter-spacing:.3em;margin:4px;text-shadow:0 0 12px #c9a24b}
#heroes button{background:linear-gradient(#22344a,#0c1420)!important}
#heroes button.on{background:linear-gradient(#3b6b2c,#14300f)!important;border-color:#8cff6a!important;box-shadow:0 0 14px #6dff4a99!important}
#settings h3{margin:0 0 10px;font-size:26px;color:#ffd86b;letter-spacing:.12em;border-bottom:2px solid #8b7442;padding-bottom:8px}
#settings label{justify-content:space-between;border-bottom:1px solid #8b744255;padding:0 6px}
#settings input{accent-color:#c9a24b}
#settings button{display:block;width:100%;margin:10px 0 0}
#board,#info{border-color:#c9a24b!important}
@media(min-aspect-ratio:3/2){#lobby:not(.hide){flex-direction:row!important;gap:22px}#logo{width:min(34vw,460px)!important;max-height:80vh!important}#card{max-height:calc(100vh - 34px);overflow:auto;touch-action:pan-y}}
@media(max-height:500px){#heroes img{height:54px!important}#heroes button{width:72px!important}#card button,#card input{min-height:36px;padding-block:4px}}
`;document.head.append(c);
});
