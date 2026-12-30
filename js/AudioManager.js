window.WM=window.WM||{};
WM.audio=(()=>{
  const S={master:.8,sfx:.8,ambient:.4,muted:false};
  try{Object.assign(S,JSON.parse(localStorage.getItem('wm.audio')||'{}'))}catch(e){}
  let ctx,out,bus={},base='',loop;const cache={},last={},active={};
  function init(b=''){base=b;
    const unlock=()=>{if(!ctx){const C=window.AudioContext||window.webkitAudioContext;ctx=new C();
      out=ctx.createGain();out.connect(ctx.destination);
      for(const k of['sfx','ambient']){bus[k]=ctx.createGain();bus[k].connect(out)}
      apply();ambient('ambient.storm')}
      if(ctx.state!=='running')ctx.resume()};
    ['pointerdown','keydown','touchend'].forEach(e=>addEventListener(e,unlock,true));}
  function apply(){if(!out)return;out.gain.value=S.muted?0:S.master;bus.sfx.gain.value=S.sfx;bus.ambient.gain.value=S.ambient}
  function set(k,v){S[k]=v;apply();try{localStorage.setItem('wm.audio',JSON.stringify(S))}catch(e){}}
  const load=u=>cache[u]||(cache[u]=fetch(base+u).then(r=>{if(!r.ok)throw Error(u);return r.arrayBuffer()})
    .then(a=>new Promise((y,n)=>ctx.decodeAudioData(a,y,n))).catch(e=>{delete cache[u];console.warn(e)}));
  async function source(key,dest){const d=WM.SOUNDS[key];if(!d||!ctx)return;
    const buf=await load(d.files[Math.random()*d.files.length|0]);if(!buf)return;
    const s=ctx.createBufferSource();s.buffer=buf;s.loop=!!d.loop;s.connect(dest);return s}
  // Throttle + voice cap so 40 towers firing don't turn into noise
  async function play(key){const now=performance.now();
    if(now-(last[key]||0)<70||(active[key]||0)>=4)return;last[key]=now;
    const s=await source(key,bus.sfx);if(!s)return;
    active[key]=(active[key]||0)+1;s.onended=()=>active[key]--;
    if(!key.startsWith('ui.'))s.playbackRate.value=.94+Math.random()*.12;s.start()}
  async function ambient(key){if(loop)return;loop=true;const s=await source(key,bus.ambient);if(s)s.start();else loop=false}
  return{init,play,set,settings:S,suspend:()=>ctx&&ctx.suspend(),resume:()=>ctx&&ctx.resume()};
})();
