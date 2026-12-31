// Connects the game to sound and help. Wraps game functions; no game rules change.
(()=>{
const A=WM.audio,play=k=>A.play(k);
A.init('assets/audio/');WM.tooltip.init();
// which help entry belongs to a button (buttons are created on the fly)
function tag(b){if(b.dataset.help)return;const c=b.classList;
  const k=['upgrade','sell','first','strong','weak','close','cancel'].find(n=>c.contains(n))||(c.contains('gear')?'gear':b.id=='tclose'?'close_info':b.id);
  if(WM.HELP[k])b.dataset.help=k}
const tagAll=()=>document.querySelectorAll('button').forEach(tag);
tagAll();new MutationObserver(tagAll).observe(document.body,{childList:true,subtree:true});
// one click sound for every button and tick box (build icons click as soon as they are touched)
addEventListener('click',e=>{const b=e.target.closest('button,input[type=checkbox]');
  if(b&&!b.closest('#build')&&b.getAttribute('aria-disabled')!='true')play('ui.click')});
document.addEventListener('pointerdown',e=>{if(e.target.closest('#build button'))play('ui.click')},true);
// towers: play a shot when a tower's attack counter goes up (your own lane only)
const SHOT={beam:'impacts.magic',chain:'towers.thunder',lance:'impacts.magic',shatter:'impacts.magic',heart:'towers.thunder',archer:'towers.arrow',spread:'towers.arrow',net:'towers.wind',ballista:'towers.arrow',icicle:'towers.icicle',nova:'impacts.ice',wyrm:'towers.barrage',obelisk:'impacts.ice',lich:'towers.barrage',pierce:'towers.arrow',catapult:'towers.cannon',harpoon:'towers.wind',cauldron:'towers.poison',mortar:'mortar.launch'};
const tick=towersTick;
towersTick=(l,ri)=>{const before={};for(const c in l.tw)before[c]=l.tw[c].n||0;tick(l,ri);
  if(l.id!=me)return;for(const c in l.tw)if((l.tw[c].n||0)>before[c]){const kind=RACES[ri].t[l.tw[c].k].kind;play(SHOT[kind]);
    // the whistle ends as the shell lands (flight is 0.75 s of game time)
    if(kind=='mortar')setTimeout(()=>play('mortar.incoming'),Math.max(0,750/R.speed-550))}};
const fx=boom;
boom=(l,n,...r)=>{fx(l,n,...r);if(l.id!=me)return;
  const k={build:'economy.build',upgrade:'economy.upgrade',sell:'economy.sell',coin:'economy.coins',mortar:'mortar.explosion',alert:'enemies.leak',die3:'enemies.roar'}[n]||(n.startsWith('die')&&'enemies.death')||((n=='hit2'||n=='imp_novaburst'||n=='imp_blizzard')&&'impacts.ice')||(n=='hit1'&&'impacts.arrow');
  if(k)play(k)};
let wv=0,done=false;const h=hud;
hud=()=>{h();if(lastWave>wv){wv=lastWave;play('game.wave_start');if(wave(wv).a==3)setTimeout(()=>play('enemies.roar'),600)}
  if(over&&!done){done=true;play(over.endsWith('wins!')&&!out(me)?'game.revive':'ui.denied')}};
// volume controls in the existing settings box
for(const i of document.querySelectorAll('[data-vol]')){const k=i.dataset.vol,box=i.type=='checkbox';
  box?i.checked=A.settings[k]:i.value=A.settings[k];i.addEventListener('input',()=>A.set(k,box?i.checked:+i.value))}
document.addEventListener('visibilitychange',()=>document.hidden?A.suspend():A.resume());
})();
