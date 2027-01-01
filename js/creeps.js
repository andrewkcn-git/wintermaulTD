// Creep roster and animation. Each file in assets/creeps/ is one row of frames.
const CREEP_DIR='assets/creeps/';
// name: [file, frames, height in squares]
const CREEPS={
  skeleton:['undead/skeleton_warrior',10,2.2], ghoul:['undead/ghoul',10,2],
  wolf:['beasts/dire_wolf',10,1.9], hound:['beasts/bone_hound',10,2],
  wraith:['spirits/frost_wraith',10,2.3], shaman:['casters/necro_shaman',10,2.3], warlock:['casters/warlock',10,2.5],
  knight:['elites/undead_knight_front',8,2.6], rider:['elites/death_knight_rider',10,3]
};
for(const n of ['shadow','frost','fire','void','spectral'])CREEPS['wyvern_'+n]=['flyers/wyvern_'+n,9,2.4];
for(const n of ['moss','frost','magma','void','forest'])CREEPS['golem_'+n]=['golems/golem_'+n,8,2.8];
// lords and dragons are drawn from several directions: frames to use when walking down, up, sideways
for(const n of ['frost','fire','void','nature','holy'])CREEPS['lord_'+n]=['lords/knight_'+n,8,3.4,{down:[0,1],up:[4,5],side:[2,3]}];
for(const n of ['frost','magma','void'])CREEPS['dragon_'+n]=['bosses/dragon_'+n,7,4.6,{down:[0],up:[4],side:[6]}];
// newer art: its own 8-frame sheet for walking down and for walking sideways
CREEPS.lord_frost=['lords/knight_frost_front',8,3.4];
const SIDE={knight:'elites/undead_knight_side',lord_frost:'lords/knight_frost_side'};
CREEPS.phoenix=['phoenix/phoenix_fly_up',6,3.8];

for(const [n,h] of [['archer',2.2],['zombie',2.1],['abomination',3],['lich',2.8],['banshee',2.4],['brute',2.6],['bat',1.8],['spider',1.7]])CREEPS[n]=['undead/'+n,12,h];
// who appears, in wave order, for each armour type (light, medium, heavy, boss)
const ROSTER=[
  ['skeleton','ghoul','spider','bat','zombie','archer','wolf','wyvern_shadow','hound','wyvern_frost','wyvern_fire','wyvern_spectral'],
  ['wraith','shaman','banshee','lich','wyvern_void','warlock','golem_moss','lord_nature','golem_forest','lord_holy'],
  ['knight','rider','brute','abomination','golem_frost','golem_magma','golem_void','lord_frost','lord_fire','lord_void'],
  ['lord_frost','dragon_frost','phoenix','dragon_magma','lord_void','dragon_void']
];
function creepKind(wave,type){
  let turn=0;
  for(let n=1;n<wave;n++)if((n%5?(n-1)%3:3)==type)turn++;
  return ROSTER[type][turn%ROSTER[type].length];
}
const creepImages={},creepPose=new WeakMap(),kinds={};
function creepImage(file){
  let i=creepImages[file];
  if(!i){i=creepImages[file]=new Image();i.src=CREEP_DIR+file+'.png'}
  return i.complete&&i.naturalWidth?i:null;
}
// a blue copy of one animation frame, for frozen and slowed enemies
const tintBox=document.createElement('canvas'),tintPen=tintBox.getContext('2d');
function tinted(img,sx,fw,strength){
  const w=Math.ceil(fw),h=img.height;
  if(tintBox.width!=w||tintBox.height!=h){tintBox.width=w;tintBox.height=h}
  tintPen.globalCompositeOperation='source-over';tintPen.clearRect(0,0,w,h);
  tintPen.drawImage(img,sx,0,fw,h,0,0,w,h);
  tintPen.globalCompositeOperation='source-atop';   // paint only where the creep is
  tintPen.fillStyle=`rgba(40,150,255,${strength})`;tintPen.fillRect(0,0,w,h);
  return tintBox;
}
// fade and grow in while stepping out of the portal
function creep(x,y,m){
  const out=Math.max(0,Math.min(1,(m.y-PORTAL_Y)/6));
  if(out>=1)return creepBody(x,y,m,1);
  g.save();creepBody(x,y,m,out);g.restore();
}
function creepBody(x,y,m,out){
  const pose=creepPose.get(m)||{x,y,dir:'down',flip:false};
  const dx=x-pose.x,dy=y-pose.y;
  if(Math.abs(dx)+Math.abs(dy)>.05){
    pose.dir=Math.abs(dx)>Math.abs(dy)?'side':dy<0?'up':'down';
    if(Math.abs(dx)>.02)pose.flip=dx<0;
    pose.x=x;pose.y=y;
  }
  creepPose.set(m,pose);
  const key=m.n+':'+m.a,name=kinds[key]||(kinds[key]=creepKind(m.n,m.a));
  let [file,count,size,views]=CREEPS[name],flip=pose.flip;
  size*=.6+.4*out;
  // frozen enemies hold still, slowed ones step more slowly
  if(!(m.fz>0))pose.t=(pose.t??m.max)+(Date.now()-(pose.at??Date.now()))/(views?260:90)*(m.st>0?1-m.sl:1);
  pose.at=Date.now();
  const tick=Math.floor(pose.t??m.max);
  let frame=views?views[pose.dir][tick%views[pose.dir].length]:tick%count,turn=0;
  if(name=='phoenix'){
    if(pose.dir=='side')file='phoenix/phoenix_fly_side';
    else{flip=false;if(pose.dir=='down')turn=Math.PI}
  }
  if(pose.dir=='side'&&SIDE[name])file=SIDE[name];
  const [sx,sy,k]=P(x,y),img=creepImage(file),h=k*size*1.25;
  g.globalAlpha=out;
  if(out>=1)shade(x,y,size*.4);
  // status: a faint mist at the feet (about 80% see-through)
  for(const [on,name] of [[m.fz>0||m.st>0,'blue'],[m.stacks>0,'poison'],[m.bt>0,'blood']]){const mist=on&&fxImg('mist_'+name);
    if(mist){const w=k*size*1.3;g.globalAlpha=.22*out;g.drawImage(mist,sx-w/2,sy+k*.4-w*.45,w,w*2/3);g.globalAlpha=out}}
  const up=m.air&&!(m.gt>0)?k*1.5:0;
  let top=sy+k*.4-h-up;
  if(img){
    const fw=img.width/count,w=h*fw/img.height;
    g.save();g.translate(sx,sy+k*.4-h/2-up);g.rotate(turn);if(flip)g.scale(-1,1);
    const cold=m.fz>0?.3:m.st>0?.15:0;
    if(cold)g.drawImage(tinted(img,frame*fw,fw,cold),-w/2,-h/2,w,h);
    else g.drawImage(img,frame*fw,0,fw,img.height,-w/2,-h/2,w,h);
    g.restore();
  }
  if(out<1)return;   // no health bar until it is out
  const bw=k*Math.max(1.8,size*.8);
  g.fillStyle='#000b';g.fillRect(sx-bw/2,top-6,bw,5);
  g.fillStyle=m.st>0||m.fz>0?'#6fd4ff':'#5fe04a';g.fillRect(sx-bw/2+1,top-5,(bw-2)*Math.max(0,m.hp/m.max),3);
}
