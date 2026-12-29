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
    const [x,y,k]=lift(l.i*G+h.x,h.y,0),w=k*4;
    g.drawImage(img,(Math.floor(now/(pose=='idle'?260:130))%4)*160,0,160,160,x-w/2,y-w*.92,w,w);
  }
}
let armed=null;
addEventListener('load',()=>{
  const css=document.createElement('style');
  css.textContent='#heroes{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}#heroes button{padding:4px;width:84px}#heroes img{display:block;height:74px;margin:auto}#heroes .on{border:3px solid #5f5;background:#1d4a2a}#race{display:none}'
    +'#hb{position:fixed;left:calc(8px + env(safe-area-inset-left));bottom:92px;width:72px;height:72px;padding:2px;border-radius:50%;z-index:3}#hb img{width:100%;height:100%;object-fit:contain}'
    ;
  document.head.append(css);
  const el=(tag,id,parent)=>{const e=document.createElement(tag);e.id=id;parent.append(e);return e};
  const pick=document.createElement('div');pick.id='heroes';const race=$('race');race.parentNode.parentNode.insertBefore(pick,race.parentNode);
  const mark=()=>[...pick.children].forEach((b,i)=>b.classList.toggle('on',i==race.value));
  RACES.forEach((r,i)=>{const b=el('button','h'+i,pick);b.innerHTML='<img src="assets/heroes/'+HERO[i]+'.png" alt="">'+r.n;
    b.onclick=()=>{race.value=i;race.dispatchEvent(new Event('change'));mark()}});mark();
  const hb=el('button','hb',document.body);hb.setAttribute('aria-label','Builder');
  // the build menu itself is drawn by panel() whenever `armed` is a number
  const close=()=>{armed=null;panel()};
  const toggle=()=>{if(armed!==null)return close();armed=-1;sel=null;panel()};
  hb.onclick=()=>{
    if(armed===null){camX=R.order.indexOf(me)*G+W/2;camY=heroOf(lanes.find(l=>l.id==me)).y}
    toggle();
  };
  // is this screen point on my own builder?
  const onHero=(px,py)=>{
    const l=lanes&&lanes.find(l=>l.id==me);if(!l||out(me)||over)return false;
    const h=heroOf(l),[x,y,k]=lift(l.i*G+h.x,h.y,0),r=Math.max(24,k*1.3);
    return Math.abs(px-x)<r&&py>y-Math.max(48,k*3)&&py<y+Math.max(16,k*.6);
  };
  const up=cv.onpointerup;
  cv.onpointerup=e=>{
    const tap=drag&&!drag.moved;
    if(tap&&onHero(e.clientX,e.clientY)){drag=null;return toggle()}
    const placing=tap&&armed!==null&&armed>=0;if(placing)sel=null;
    up(e);
    if(!sel){if(tap&&armed===-1)close();return}
    if(sel.l.tw[sel.c])return close();
    if(placing&&sel.l.id==me){const l=sel.l,c=sel.c;act(l,'b',c,armed);if(l.tw[c]){sel=null;panel()}}
  };
  const applied=window.apply;
  window.apply=ev=>{applied(ev);const l=lanes.find(l=>l.id==ev.p);if(l&&(ev.a=='b'||ev.a=='u')&&l.tw[ev.c]){const h=heroOf(l);h.tx=ev.c%W+2.6;h.ty=(ev.c/W|0)+2.4;h.work=1.2}};
  setInterval(()=>{const on=!!lanes&&!out(me)&&!over;hb.style.display=on?'':'none';if(!on&&armed!==null)close();
    if(on){const src='assets/heroes/'+HERO[R.players[me].race]+'.png';if(hb.dataset.s!=src)hb.innerHTML='<img src="'+(hb.dataset.s=src)+'" alt="">'}},300);
});
