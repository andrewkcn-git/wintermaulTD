// Visual effects. Each file in assets/fx/ is a row of square frames.
const fxImages={},vfx=[];
function fxImg(n){let i=fxImages[n];if(!i){i=fxImages[n]=new Image();i.src='assets/fx/'+n+'.png'}return i.complete&&i.naturalWidth?i:null}
function boom(l,n,x,y,w,dur){if(vfx.length<150)vfx.push({l,n,x,y,w,dur,t:Date.now()})}
function frameAt(n,i,x,y,w,turn=0){const img=fxImg(n);if(!img)return;const s=img.height,c=img.width/s;
  g.save();g.translate(x,y);g.rotate(turn);g.drawImage(img,(i%c)*s,0,s,s,-w/2,-w/2,w,w);g.restore()}
// picture lying flat on the ground
function onGround(n,x,y,w,h,i=0){const img=fxImg(n);if(!img)return;const q=flat(x,y,w,h),s=img.height;
  if(q[2][0]<0||q[3][0]>innerWidth||q[2][1]<0||q[0][1]>innerHeight)return;
  skin(img,q[0],q[1],q[3],i%(img.width/s),0,1,img.width/s)}
function laneGround(lx){
  for(let i=0;i<5;i++)onGround('frost_patch',lx+rnd(lx,i)*(W-4),3+rnd(i,lx)*(H-8),4,4);
  const t=Date.now()/110|0;onGround('portal',lx+MID-2,-1.6,5,4,t);onGround('exit',lx+MID-2,H-2.6,5,4);
}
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
  snow();
}
const flakes=[...Array(110)].map(()=>[Math.random(),Math.random(),.6+Math.random()*1.8]);
function snow(){const t=Date.now()/1000;g.fillStyle='#fff9';
  for(const [a,b,r] of flakes){const x=((a+Math.sin(t*.5+b*9)*.02+t*.01*r)%1)*innerWidth,y=((b+t*.035*r)%1)*innerHeight;g.fillRect(x,y,r,r)}}
