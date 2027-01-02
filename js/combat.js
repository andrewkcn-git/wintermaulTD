// How towers and status effects behave. Everything is deterministic, so all devices in a room agree.

// targeting modes: each scores a creep, the lowest score gets shot. Ties go to the creep nearest the exit.
const toExit=m=>m.path.length-m.i;
const MODES=[
  {id:'first',n:'First: closest to exit',score:toExit},
  {id:'strong',n:'Strongest: highest HP',score:m=>-m.hp},
  {id:'weak',n:'Weakest: lowest HP',score:m=>m.hp},
  {id:'close',n:'Closest: nearest to tower',score:(m,x,y)=>Math.hypot(m.x-x,m.y-y)}
];
const pickTarget=(near,mode,x,y)=>{const s=MODES[mode].score;return near.reduce((a,b)=>(s(b,x,y)-s(a,x,y)||toExit(b)-toExit(a))<0?b:a)};

// ----- flying enemies ignore your maze and go straight down the middle -----
const isFlyer=w=>/^(wyvern|dragon|bat$|phoenix)/.test(creepKind(w.n,w.a));
const airPath=Array.from({length:H},(_,y)=>y*W+MID);
function spawnCreep(l,w){
  const air=isFlyer(w);
  l.cr.push({...w,spd:w.spd*(/wolf/.test(creepKind(w.n,w.a))?1.25:1),max:w.hp,x:MID,y:PORTAL_Y,air,path:air?airPath:path(l.bl,MID),i:0,sl:0,st:0,fz:0,immune:0,gt:0,br:0,bt:0});
}
const airborne=m=>m.air&&!(m.gt>0);
// creeps start inside the portal painted above the grid and walk in; towers can't touch them until they reach row 0
const PORTAL_Y=-15;
const arrived=m=>m.y>=0;

// ----- status effects -----
// Effects wait until the projectile arrives: while delay is set they are queued, not applied.
let delay=0,due=null;
const later=f=>delay?due.push({t:delay,f}):f();
const HOP=.3;   // seconds between chain lightning bounces
const flight=k=>k=='catapult'||k=='mortar'?.75:k=='cauldron'?.6:.4;
function slow(m,amount,time,ri){
  if(delay)return later(()=>slow(m,amount,time,ri));
  if(ri==2)time*=1.5;
  if(m.st<=0||amount>=m.sl){m.sl=amount;m.st=Math.max(m.st,time)}
}
// bosses are never frozen, only slowed; heavy enemies thaw twice as fast; nothing can be chain-frozen
function freeze(m,time){
  if(delay)return later(()=>freeze(m,time));
  if(m.a==3){if(m.st<=0||m.sl<.6){m.sl=.6;m.st=1}return}
  if(m.immune>0)return;
  if(m.a==2)time/=2;
  m.fz=time;m.immune=time+2;
}
function hurt(m,amount,pen){
  if(delay)return later(()=>hurt(m,amount,pen));
  const armour=ARMOUR[m.a]*(1-pen)-(m.bt>0?m.br:0);
  m.hp-=amount*(1-armour);
}

// move one creep and run its timers; returns the share of normal speed it has this tick
function creepTick(m){
  let speed=1;
  if(m.fz>0){m.fz-=DT;speed=0}else if(m.st>0)speed=1-m.sl;
  m.st-=DT;m.immune-=DT;m.gt-=DT;
  if(m.bt>0){m.bt-=DT;if(m.bt<=0){m.br=0;m.fr=0}}
  if(m.pz>0){m.pz-=DT;m.hp-=m.pdps*m.stacks*(m.a>1?1.25:1)*DT;if(m.pz<=0){m.stacks=0;m.pdps=0}}
  // standing in an obelisk's aura for 3 seconds freezes
  if(m.au>0){m.au-=DT;if((m.perm=(m.perm||0)+DT)>=3){m.perm=0;freeze(m,1)}}else m.perm=0;
  return speed;
}
function poison(m,dps){if(delay)return later(()=>poison(m,dps));m.stacks=Math.min(3,(m.stacks||0)+1);m.pdps=Math.max(m.pdps||0,dps);m.pz=4}
// called once for each creep that dies
function creepDied(l,m){
  if(!(m.stacks>0))return;
  for(const o of l.cr)if(o!==m&&o.hp>0&&arrived(o)&&!airborne(o)&&Math.hypot(o.x-m.x,o.y-m.y)<=4){
    o.stacks=Math.max(o.stacks||0,m.stacks-1||1);o.pdps=Math.max(o.pdps||0,m.pdps);o.pz=Math.max(o.pz||0,3);
  }
}

// ----- towers -----
const centre=c=>[c%W+.5,(c/W|0)+.5];
const near=(list,x,y,r)=>list.filter(m=>m.hp>0&&arrived(m)&&Math.hypot(m.x-x,m.y-y)<=r);
// enemies along the line from the tower through the target
function inLine(list,x,y,aim,len){
  const dx=aim.x-x,dy=aim.y-y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
  return list.filter(m=>{const px=m.x-x,py=m.y-y,along=px*ux+py*uy;return m===aim||(m.hp>0&&along>0&&along<=len&&Math.abs(px*uy-py*ux)<=1)});
}
let firing='',gun=null;   // the tower shooting now, so the picture matches it
function shot(l,x,y,m,sp=0,col){const life=flight(firing);const g0=gun&&x==gun.x&&y==gun.y?gun:null;   // is this shot leaving the tower itself?
  l.fx.push({x,y,m,from:firing=='chain'&&!(gun&&x==gun.x&&y==gun.y)?l.cr.find(o=>o.x==x&&o.y==y):null,tx:m.x,ty:m.y,sp,col,kind:firing,life:firing=='chain'?delay+HOP:life,dur:firing=='chain'?HOP:life,gun:g0})}
function shout(l,x,y,text){l.fx.push({x,y,tx:x,ty:y,text,life:1.2})}

function banners(l,race){
  const out=[];
  for(const c in l.tw){
    const t=l.tw[c],q=race.t[t.k];if(q.kind!='banner')continue;
    t.ab=(t.ab??15)-DT;const rally=t.ab<=0;if(t.ab<=-4)t.ab=15;
    const [x,y]=centre(+c),x2=rally?2:1;
    out.push({x,y,r:reach(q,t.lv),speed:(q.speed+t.lv*.1)*x2,boost:(q.boost+t.lv*.05)*x2});
  }
  return out;
}

function towersTick(l,ri){
  const race=RACES[ri],flags=banners(l,race),RS=2*RANGE_SCALE;
  due=l.due||(l.due=[]);
  l.due=due=due.filter(d=>{if((d.t-=DT)>1e-6)return true;d.f();return false});
  for(const c in l.tw){
    delay=0;
    const t=l.tw[c],q=race.t[t.k];
    if(q.kind=='wall'||q.kind=='banner')continue;
    const [x,y]=centre(+c),range=reach(q,t.lv);
    const buff=flags.filter(b=>Math.hypot(b.x-x,b.y-y)<=b.r).reduce((a,b)=>({speed:Math.max(a.speed,b.speed),boost:Math.max(a.boost,b.boost)}),{speed:0,boost:0});
    const power=TIER_POWER[t.lv]*(1+buff.boost);
    const dmg=(q.dmg||0)*power;
    const canHit=m=>m.hp>0&&arrived(m)&&(q.air||!airborne(m));
    firing=q.kind;gun={x,y,t,key:towerFile(ri,t.k)};
    if(q.every)ability(l,t,q,ri,x,y,dmg,canHit);
    t.cd=(t.cd||0)-DT*(1+buff.speed);
    if(t.cd>0)continue;
    let list=near(l.cr,x,y,range).filter(canHit);
    if(q.anti&&list.some(airborne))list=list.filter(airborne);
    if(!list.length){t.cd=0;continue}
    const aim=pickTarget(list,t.mode||0,x,y),all=l.cr.filter(canHit);
    t.n=(t.n||0)+1;t.cd=q.cd;
    t.ax=aim.x;t.ay=aim.y;t.shotAt=Date.now();
    // racial passives
    const bonus=ri==0&&t.n%10==0?2:ri==3&&t.n%5==0?1.3:1;
    const hit=(m,mult=1,pen=race.pen)=>hurt(m,dmg*bonus*mult*(q.anti&&!airborne(m)?.5:1),pen);
    delay=['beam','chain','obelisk'].includes(q.kind)?0:flight(q.kind);
    switch(q.kind){
      case 'beam':{
        if(t.tg!==aim){t.tg=aim;t.ramp=0}else t.ramp++;
        const over=t.ramp>=10&&t.ramp<16;if(t.ramp>=16)t.ramp=0;
        hit(aim,over?3:1+Math.min(10,t.ramp)*.1);shot(l,x,y,aim,0,over?'#fff':race.c);break;
      }
      case 'chain':{
        let from=aim,mult=1,px=x,py=y;const done=new Set();
        for(let j=0;from&&j<=q.jumps+t.lv*2-1;j++){
          done.add(from);delay=j*HOP;hit(from,mult);shot(l,px,py,from,0,race.c);
          if((from.ch=(from.ch||0)+1)>=5){from.ch=0;for(const m of near(all,from.x,from.y,3))hit(m,1);shot(l,from.x,from.y,from,1.5)}
          px=from.x;py=from.y;mult*=.8;
          from=near(all,px,py,4).filter(m=>!done.has(m)).sort((a,b)=>Math.hypot(a.x-px,a.y-py)-Math.hypot(b.x-px,b.y-py))[0];
        }
        break;
      }
      case 'lance':
        if(t.n%4==0){for(const m of inLine(all,x,y,aim,range*1.3))hit(m);shot(l,x,y,aim,0,'#fff')}else{hit(aim);shot(l,x,y,aim)}
        break;
      case 'shatter':
        hit(aim);later(()=>{aim.fr=Math.min(3,(aim.fr||0)+1);aim.br=q.brk+t.lv*.07+(aim.fr>=3?.15:0);aim.bt=aim.a==3?2:4});shot(l,x,y,aim,0,'#ff9fd0');break;
      case 'heart':hit(aim);shot(l,x,y,aim);break;
      case 'archer':
        for(const m of t.n%5==0?[aim,...near(all,aim.x,aim.y,3).filter(m=>m!==aim).slice(0,3)]:[aim]){hit(m);shot(l,x,y,m)}
        // the three arrows spread: up to 2 close neighbours take half damage
        if(t.n%5)for(const m of near(all,aim.x,aim.y,2).filter(m=>m!==aim).slice(0,2))hit(m,.5);
        break;
      case 'spread':{
        const many=t.n%4==0?7:q.hits+t.lv;
        for(const m of [aim,...near(all,aim.x,aim.y,t.n%4==0?5:3).filter(m=>m!==aim).slice(0,many-1)]){hit(m);shot(l,x,y,m)}
        break;
      }
      case 'net':
        hit(aim);if(aim.air&&aim.a!=3){freeze(aim,1.5);later(()=>aim.gt=2.5)}shot(l,x,y,aim,0,'#e8d9a0');break;
      case 'ballista':
        for(const m of inLine(all,x,y,aim,range))hit(m,m.a>1?1.5:1);shot(l,x,y,aim,0,'#ffd86b');break;
      case 'icicle':
        hit(aim);slow(aim,q.slow,1.5,ri);if((aim.chill=(aim.chill||0)+1)>=5){aim.chill=0;freeze(aim,1.2)}shot(l,x,y,aim);break;
      case 'nova':
        for(const m of near(all,aim.x,aim.y,q.splash*RS)){hit(m);slow(m,q.slow,2,ri);if(t.n%4==0)freeze(m,1.5)}
        shot(l,x,y,aim,q.splash);break;
      case 'wyrm':hit(aim);slow(aim,q.slow,2,ri);shot(l,x,y,aim,0,'#bff4ff');break;
      case 'obelisk':
        for(const m of list){hit(m);slow(m,q.slow+t.lv*.1,q.cd+.2,ri);m.au=q.cd+.1}
        break;
      case 'lich':
        for(const m of near(all,aim.x,aim.y,q.splash*RS)){hit(m,m.st>0||m.fz>0?1.5:1);slow(m,q.slow,1.5,ri)}
        shot(l,x,y,aim,q.splash);break;
      case 'pierce':
        inLine(all,x,y,aim,range).forEach(m=>hit(m,(m===aim?1:.6)*(m.a>1?1.3:1),t.n%4==0?1:race.pen));shot(l,x,y,aim,0,t.n%4==0?'#fff':'#c9b48a');break;
      case 'catapult':
        for(const m of near(all,aim.x,aim.y,q.splash*RS))hit(m);
        if(aim.a<2)freeze(aim,.8);shot(l,x,y,aim,q.splash);break;
      case 'harpoon':
        hit(aim);if(aim.air&&aim.a!=3){later(()=>aim.gt=2);slow(aim,.4,2,ri)}shot(l,x,y,aim,0,'#bbb');break;
      case 'cauldron':
        for(const m of near(all,aim.x,aim.y,q.splash*RS))poison(m,q.poison*power*bonus);
        shot(l,x,y,aim,q.splash,'#7dff5a');break;
      case 'mortar':
        for(const m of near(all,aim.x,aim.y,q.splash*RS))hit(m);
        shot(l,x,y,aim,q.splash);break;
    }
  }
  delay=0;
}

// the ultimate towers' timed specials: they wait until there is something to hit

function ability(l,t,q,ri,x,y,dmg,canHit){
  if((t.ab=(t.ab??q.every)-DT)>0)return;
  const range=reach(q,t.lv),pen=RACES[ri].pen;
  firing=q.kind;gun={x,y,t,key:towerFile(ri,t.k)};
  delay=q.kind=='lich'?0:flight(firing);
  const toughest=list=>list.sort((a,b)=>b.hp-a.hp);
  if(q.kind=='lich'){
    const list=l.cr.filter(m=>m.hp>0&&arrived(m)&&!airborne(m));if(!list.length)return;
    for(const m of list){freeze(m,2);hurt(m,dmg*2,pen)}
    shout(l,x,y,'ABSOLUTE ZERO');
  }else{
    const list=near(l.cr,x,y,range*1.5).filter(canHit);if(!list.length)return;
    if(q.kind=='heart'){
      for(let i=0;i<5;i++){const m=toughest(list)[i%list.length];hurt(m,dmg*(i==4&&m.fr>=3?6:2),pen);shot(l,x,y,m,1,'#ffd0ff')}
      shout(l,x,y,'CELESTIAL TEMPEST');
    }else if(q.kind=='ballista'){
      const aim=toughest(list)[0];
      for(const m of inLine(l.cr.filter(canHit),x,y,aim,range*2))hurt(m,dmg*5,1);
      shot(l,x,y,aim,0,'#fff3a0');shout(l,x,y,'KING’S JUDGEMENT');
    }else if(q.kind=='mortar'){
      for(const aim of toughest(list).slice(0,3)){
        for(const m of near(l.cr.filter(canHit),aim.x,aim.y,q.splash*2*RANGE_SCALE)){hurt(m,dmg,pen);freeze(m,1)}
        shot(l,x,y,aim,q.splash);
      }
      shout(l,x,y,'APOCALYPSE BARRAGE');
    }
  }
  t.ab=q.every;t.burstAt=Date.now();
}
