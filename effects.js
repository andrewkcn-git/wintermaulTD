// Visual effects. Each file in assets/fx/ is a row of square frames.
const fxImages={},vfx=[];
function fxImg(n){let i=fxImages[n];if(!i){i=fxImages[n]=new Image();i.src='assets/fx/'+n+'.png'}return i.complete&&i.naturalWidth?i:null}
function boom(l,n,x,y,w,dur){if(n=='alert'){w=2;y=H-1;x=MID+.5}w*=1.5;if(vfx.length<150)vfx.push({l,n,x,y,w,dur,t:Date.now()})}
function frameAt(n,i,x,y,w,turn=0){const img=fxImg(n);if(!img)return;const s=img.height,c=img.width/s;
  g.save();g.translate(x,y);g.rotate(turn);g.drawImage(img,(i%c)*s,0,s,s,-w/2,-w/2,w,w);g.restore()}
// picture lying flat on the ground
function onGround(n,x,y,w,h,i=0){const img=fxImg(n);if(!img)return;const q=flat(x,y,w,h),s=img.height;
  if(q[2][0]<0||q[3][0]>innerWidth||q[2][1]<0||q[0][1]>innerHeight)return;
  const [a,b,,d]=q;g.save();g.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1]);
  g.globalAlpha=n=='range'?.2:n[0]=='s'?.45:1;g.drawImage(img,(i%(img.width/s))*s,0,s,s,0,0,1,1);g.restore()}
function drawEffects(){
  for(const l of lanes){
    const lx=l.i*G+.5,ri=R.players[l.id].race;
    for(const f of l.fx){
      if(f.text){const [tx,ty]=P(lx+f.x,f.y);g.font='bold 15px sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#000';g.strokeText(f.text,tx,ty-20);g.fillStyle='#ffe27a';g.fillText(f.text,tx,ty-20);continue}
      if(f.col){const p=lift(lx+f.x,f.y+.5,2),q=lift(lx+f.tx,f.ty+.5,.4);g.strokeStyle=f.col;g.lineWidth=Math.max(2,q[2]*.18);g.globalAlpha=Math.min(1,f.life*5);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();g.globalAlpha=1;continue}
      const a=lift(lx+f.x,f.y+.5,2),b=lift(lx+f.tx,f.ty+.5,.4),p=Math.min(1,Math.max(0,1-f.life/.2));
      frameAt('shot'+ri,0,a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p,b[2]*2.4,Math.atan2(b[1]-a[1],b[0]-a[0]))}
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
function heroOf(l){let h=heroes.get(l);if(!h)heroes.set(l,h={x:MID+5,y:H-20,tx:MID+5,ty:H-20,work:0,t:Date.now()});return h}
function drawHeroes(){
  const now=Date.now();
  for(const l of lanes){
    if(out(l.id))continue;
    const h=heroOf(l),dt=Math.min(.1,(now-h.t)/1000),dx=h.tx-h.x,dy=h.ty-h.y,d=Math.hypot(dx,dy);h.t=now;
    let pose='idle';
    if(d>.1){const m=Math.min(d,24*dt);h.x+=dx/d*m;h.y+=dy/d*m;pose='walk'}
    else if(h.work>0){h.work-=dt;pose='build'}
    const img=heroImg(HERO[R.players[l.id].race]+'_'+pose);if(!img)continue;
    // ground position for shadow
    const [gx,gy,gk]=lift(l.i*G+h.x,h.y,0);
    // hover ~3.5 squares above the ground
    const [x,y,k]=lift(l.i*G+h.x,h.y,3.5),w=k*3.8*0.8;
    // tiny shadow on the ground to show they are floating
    g.save();
    g.fillStyle='rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(gx, gy+gk*0.25, w*0.3, w*0.12, 0, 0, Math.PI*2);
    g.fill();
    g.restore();
    // draw the hovering hero (20% smaller)
    g.drawImage(img,(Math.floor(now/(pose=='idle'?260:130))%4)*160,0,160,160,x-w/2,y-w*.92,w,w);
  }
}
addEventListener('load',()=>{
  const css=document.createElement('style');
  css.textContent='#heroes{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}#heroes button{padding:4px;width:84px}#heroes img{display:block;height:74px;margin:auto}#heroes .on{border:3px solid #5f5;background:#1d4a2a}#race{display:none}';
  document.head.append(css);
  const el=(tag,id,parent)=>{const e=document.createElement(tag);e.id=id;parent.append(e);return e};
  const pick=document.createElement('div');pick.id='heroes';const race=$('race');race.parentNode.parentNode.insertBefore(pick,race.parentNode);
  const mark=()=>[...pick.children].forEach((b,i)=>b.classList.toggle('on',i==race.value));
  RACES.forEach((r,i)=>{const b=el('button','h'+i,pick);b.innerHTML='<img src="assets/heroes/'+HERO[i]+'.png" alt="">'+r.n;
    b.onclick=()=>{race.value=i;race.dispatchEvent(new Event('change'));mark()}});mark();
  const applied=window.apply;
  window.apply=ev=>{applied(ev);const l=lanes.find(l=>l.id==ev.p);if(l&&(ev.a=='b'||ev.a=='u')&&l.tw[ev.c]){const h=heroOf(l);h.tx=ev.c%W+2.6;h.ty=(ev.c/W|0)+2.4;h.work=1.2}};
});
