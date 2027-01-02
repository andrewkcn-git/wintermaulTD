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
// ----- projectiles: which picture each tower fires, and what bursts where it lands -----
// fly = travels to the target, beam = stretched from tower to target; size in squares
const SHOTS={
  beam:{beam:'prism'},chain:{zap:true,hit:'lightning'},lance:{fly:'lance',size:6},shatter:{fly:'shard',size:4.5,hit:'shatter'},heart:{fly:'pulse',size:5,hit:'arc'},
  archer:{fly:'arrows3',size:3.5},spread:{fly:'pitchfork',size:4},net:{fly:'net',size:4.5},ballista:{fly:'ballista',size:5},
  icicle:{fly:'icicle',size:4.8,hit:'novaburst'},nova:{fly:'frostbolt',size:4.5,hit:'novaburst'},wyrm:{fly:'wyrmorb',size:5},lich:{fly:'bonespear',size:6,hit:'blizzard'},
  pierce:{fly:'ironbolt',size:4.5},catapult:{fly:'rock',size:1.5,arc:5,hit:'blast'},harpoon:{fly:'harpoon',size:5},cauldron:{fly:'poison',size:2.5,arc:4,hit:'poison'},mortar:{fly:'shell',size:6,arc:9,hit:'fire'}
};
const projImages={};
function proj(n){let i=projImages[n];if(!i){i=projImages[n]=new Image();i.src='assets/fx/proj/'+n+'.png'}return i.complete&&i.naturalWidth?i:null}
const SHOT_SCALE=.5;   // size of everything that flies or bursts
// where on screen a tower's shot starts: at the height of its weapon, a little towards the target
function muzzle(f,lx,bx,by){
  const x=lx+f.x,y=f.y+.5;
  if(!f.gun)return lift(x,y,.6);
  const [sx,,k]=P(x,y),front=P(x,y+1)[1],back=P(x,y-1)[1],m=SPRITES[f.gun.key],bw=2*k*fitWidth(f.gun.t);
  const top=front-(front-back)*.07-bw*(m?m.muzzle*(m.boost||1):1),dx=bx-sx,dy=by-top,d=Math.hypot(dx,dy)||1;
  const reachOut=m&&m.dirs>1?bw*.42:0;
  return [sx+dx/d*reachOut,top+dy/d*reachOut*.5,k];
}
// effects remember their creep, so they appear at a flyer's height
const tagFx=(n,m)=>vfx.slice(n).forEach(v=>v.m=m);
function impact(l,f,ri,arrived){const n=vfx.length;burst(l,f,ri,arrived);tagFx(n,f.m)}
function burst(l,f,ri,arrived){
  if(f.kind=='chain'&&!arrived)return;
  const s=SHOTS[f.kind]||{},x=f.tx+.5,y=f.ty+.5,w=f.sp?f.sp*2*RANGE_SCALE*1.6:4;
  // mortar: the 16-frame explosion (50 ms each), then the crater fades
  if(f.kind=='mortar'){boom(l,'mortar',x,y,w*SHOT_SCALE*1.35,2.8);return}
  const mist={poison:'poison',novaburst:'blue',blizzard:'blue'}[s.hit];
  if(mist)boom(l,'mist_'+mist,x,y,w*SHOT_SCALE,.8);
  else if(s.hit=='lightning')boom(l,'lightning',x,y,4*SHOT_SCALE,.7);
  else if(s.hit)boom(l,'imp_'+s.hit,x,y,w*SHOT_SCALE,.75);
  else boom(l,'hit'+ri,x,y,1.8*SHOT_SCALE,.5);
}
function drawShot(l,f,lx){
  if(f.m&&f.m.hp>0){f.tx=f.m.x;f.ty=f.m.y}   // follow the moving target
  const s=SHOTS[f.kind]||{},b=lift(lx+f.tx,f.ty+.5,hitZ(f.m)),a=muzzle(f,lx,b[0],b[1]),p=Math.min(1,Math.max(0,1-f.life/f.dur));
  const dx=b[0]-a[0],dy=b[1]-a[1],k=b[2]*SHOT_SCALE;
  if(s.beam){const img=proj(s.beam),len=Math.hypot(dx,dy);if(img){g.save();g.translate(a[0],a[1]);g.rotate(Math.atan2(dy,dx));g.drawImage(img,0,-k*.9,len,k*1.8);g.restore()}return}
  if(s.zap||!s.fly){ // jagged lightning
    g.beginPath();g.moveTo(a[0],a[1]);
    for(let i=1;i<6;i++){const j=(i%2?1:-1)*k*.6;g.lineTo(a[0]+dx*i/6+j,a[1]+dy*i/6-j)}
    g.lineTo(b[0],b[1]);g.lineJoin='round';
    g.strokeStyle=f.col||'#ff5fa2';g.lineWidth=Math.max(3,k*.35);g.stroke();g.strokeStyle='#fff';g.lineWidth=Math.max(1,k*.12);g.stroke();return}
  const img=proj(s.fly);if(!img)return;
  // heavy shots fly in an arc
  const hop=t=>[a[0]+dx*t,a[1]+dy*t-Math.sin(Math.PI*t)*(s.arc||0)*b[2]];
  const [x,y]=hop(p),[x2,y2]=hop(Math.min(1,p+.05)),[x1,y1]=hop(Math.max(0,p-.05)),w=s.size*k,h=w*img.height/img.width;
  g.save();g.translate(x,y);g.rotate(Math.atan2(y2-y1,x2-x1));g.drawImage(img,-w/2,-h/2,w,h);g.restore();
}
function drawEffects(){
  for(const l of lanes){
    const lx=l.i*G+.5;
    for(const f of l.fx){
      if(f.text){const [tx,ty]=P(lx+f.x,f.y);g.font='bold 15px sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#000';g.strokeText(f.text,tx,ty-20);g.fillStyle='#ffe27a';g.fillText(f.text,tx,ty-20);continue}
      if(f.kind=='chain'){if(f.life>f.dur+.001)continue;   // this bounce has not started yet
        if(f.from&&f.from.hp>0){f.x=f.from.x;f.y=f.from.y}
        if(!f.hit){f.hit=true;impact(l,f,R.players[l.id].race,true)}}
      drawShot(l,f,lx);
    }
  }
  const now=Date.now();
  for(let i=vfx.length-1;i>=0;i--){const v=vfx[i],p=(now-v.t)/1000/v.dur;
    if(p>=1){vfx.splice(i,1);continue}
    const [x,y,k]=lift(v.l.i*G+v.x,v.y,v.n=='mortar'?0:hitZ(v.m));
    const faint=['lightning','imp_shatter','imp_arc','hit0'].includes(v.n)?.4:['mortar','build','upgrade','sell','coin'].includes(v.n)?1:.6;   // effects on creeps stay see-through
    g.globalAlpha=faint<1?faint*(1-p):p>.7?(1-p)/.3:1;
    if(v.n=='alert'||v.n=='hit2')continue;   // hit2: the old snowflake, sound only   // leak: sound only, the red portal marks the spot
    if(v.n=='mortar'){const img=fxImg('mortar_blast');if(img){const t=p*v.dur,i=Math.min(15,Math.floor(t/.1)),w=k*v.w;
        g.globalAlpha=t<1.6?1:Math.max(0,(v.dur-t)/(v.dur-1.6));g.drawImage(img,i*256,0,256,256,x-w/2,y-w*.727,w,w)}}
    else if(v.n.startsWith('mist_')){const img=fxImg(v.n);if(img){const w=k*v.w;g.globalAlpha=.3*(1-p);g.drawImage(img,x-w/2,y-w/3,w,w*2/3)}}
    else if(v.n.startsWith('imp_')){ // one picture that bursts outwards and fades
      const img=proj(v.n.slice(4));if(img){const w=k*v.w*(.55+.45*Math.min(1,p*2)),h=w*img.height/img.width;g.globalAlpha=faint<1?faint*(1-p):1-p*p;g.drawImage(img,x-w/2,y-h/2,w,h)}
    }else{const img=fxImg(v.n);if(img)frameAt(v.n,Math.floor(p*img.width/img.height),x,y,k*v.w)}
    g.globalAlpha=1}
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
    const [x,y,k]=lift(l.i*G+h.x,h.y,0),w=k*3.8;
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
