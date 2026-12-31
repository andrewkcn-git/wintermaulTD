// New animated tower art, ground rings and the War Banner tint. Loaded last; wraps the drawing functions.
(()=>{
const M={"siege/5_plague_cauldron": {"src": "cauldron", "fw": 336, "fh": 252, "ay": 241, "bw": 168, "h": 1.27}, "frost/5_freezing_obelisk": {"src": "obelisk", "fw": 224, "fh": 410, "ay": 393, "bw": 209, "h": 1.55}};
const imgs={};
const load=n=>{let i=imgs[n];if(!i){i=imgs[n]=new Image();i.src='assets/towerfx/'+n+'.png?v=17'}return i.complete&&i.naturalWidth?i:null};
const clock=()=>Date.now()/1000*Math.max(1,R.speed);
const age=t=>(Date.now()-(t.shotAt||0))/1000*Math.max(1,R.speed);
const base=animated;
animated=(x,y,t,ri,sx,front,back,k)=>{
  const m=M[towerFile(ri,t.k)],img=m&&load(m.src);if(!img)return base(x,y,t,ri,sx,front,back,k);
  const q=RACES[ri].t[t.k],a=age(t);let f=0;
  if(m.src=='cauldron')   // 2 idle, 2 loading, 8 release and unload
    f=a<.96?4+(a/.12|0):a<q.cd+.5&&t.cd<.4?2+(clock()*8%2|0):clock()*2%2|0;
  else if(a<q.cd+.3)f=clock()%1.5*4|0;
  const s=2*k*fitWidth(t)/m.bw,foot=front-(front-back)*.07;
  g.drawImage(img,f*m.fw,0,m.fw,m.fh,sx-m.fw*s/2,foot-m.ay*s,m.fw*s,m.fh*s);
  return foot-m.h*m.bw*s;
};
function ring(name,frames,x,y,r,p,alpha){
  const img=load(name);if(!img)return;const fw=img.width/frames,[sx,sy,k]=P(x,y),w=r*k*2.15,h=w*img.height/fw;
  g.globalAlpha=alpha;g.drawImage(img,Math.min(frames-1,p*frames|0)*fw,0,fw,img.height,sx-w/2,sy-h/2,w,h);g.globalAlpha=1;
}
const oldAura=aura;
aura=(x,y,t,ri)=>{
  const q=RACES[ri].t[t.k];
  if(q.kind=='banner'){const p=clock()%2.5/1.5;if(p<1)ring('banner_ring',6,x,y,reach(q,t.lv),p,.6)}
  else if(q.kind=='obelisk'){if(age(t)<q.cd+.3)ring('frost_ring',12,x,y,reach(q,t.lv),clock()%1.5/1.5,.75)}
  else oldAura(x,y,t,ri);
};
// is this tower inside a War Banner's circle?
function buffed(x,y){
  for(const l of lanes){const race=RACES[R.players[l.id].race];
    for(const c in l.tw){const t=l.tw[c],q=race.t[t.k];
      if(q.kind=='banner'&&Math.hypot(l.i*G+c%W+1-x,(c/W|0)+1-y)<=reach(q,t.lv))return true}}
  return false;
}
const TINT=.3,cache=new Map();   // yellow strength on buffed towers
function yellow(img,sx,sy,sw,sh){
  const key=img.src+[sx,sy,sw,sh];let c=cache.get(key);
  if(!c){c=document.createElement('canvas');c.width=sw;c.height=sh;const p=c.getContext('2d');
    p.drawImage(img,sx,sy,sw,sh,0,0,sw,sh);p.globalCompositeOperation='source-in';p.fillStyle='#ffd400';p.fillRect(0,0,sw,sh);cache.set(key,c)}
  return c;
}
const oldTower=tower;
tower=(x,y,t,ri)=>{
  const kind=RACES[ri].t[t.k].kind;
  if(kind=='wall'||kind=='banner'||!buffed(x,y))return oldTower(x,y,t,ri);
  const draw=g.drawImage;
  g.drawImage=function(img,...a){
    draw.call(g,img,...a);
    if(!img.src||starBadges.includes(img))return;
    const [sx,sy,sw,sh,dx,dy,dw,dh]=a.length==8?a:[0,0,img.width,img.height,...a];
    const alpha=g.globalAlpha;g.globalAlpha=alpha*TINT;draw.call(g,yellow(img,sx,sy,sw,sh),dx,dy,dw,dh);g.globalAlpha=alpha;
  };
  try{oldTower(x,y,t,ri)}finally{g.drawImage=draw}
};
})();
