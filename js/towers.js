// Board, balance and tower data. Tune numbers here: the game, the info panel and the guide all read them.

// board: 24 x 100 squares per lane. G only keeps the lanes' x coordinates far apart.
const W=24,H=100,G=200,MID=W>>1;
const RANGE_SCALE=1.35,SPEED_SCALE=1.4;
const TIER_POWER=[1,2.2,4];        // damage multiplier at tier 1, 2, 3
const ARMOUR=[0,.15,.35,.25];      // Light, Medium, Heavy, Boss: share of damage blocked
const WALL=0,ULT=5,maxLv=k=>k==WALL?0:2;
// wave at which each tier unlocks: first upgrade at 10, second at 25
const upWave=lv=>[0,10,25][lv];
const canUp=t=>t.lv<maxLv(t.k)&&lastWave>=upWave(t.lv+1);
const SLOTS=['Wall','Rapid','Area','Anti-air','Support','Ultimate'];

// ----- waves -----
const WAVES=60;
// after wave `from`, every wave adds: tougher enemies (hp, and ramp makes that accelerate),
// faster enemies, one more enemy every `extra` waves, and bonus gold to keep upgrading
const LATE={from:30,hp:1.07,ramp:.02,speed:.012,extra:3,gold:12};
function wave(n){
  const a=n%5?(n-1)%3:3,boss=a==3,m=Math.max(0,n-LATE.from),base=Math.min(n,LATE.from);
  const hp=22*Math.pow(1.18,base-1)*(boss?9:1)*(n<=6?.75:1)*Math.pow(LATE.hp,m)*(1+LATE.ramp*m);
  const flies=isFlyer({n,a});
  return {n,a,count:boss?2+Math.floor(m/10):14+Math.floor(m/LATE.extra),hp:Math.round(hp*(!flies?HP_MOD.ground:boss?HP_MOD.flyingBoss:1)),spd:[4,3.2,2.6,2.2][a]*(1+LATE.speed*m),gold:(1+(n>>2))*(boss?6:1)};
}
// health changes: every ground enemy and ground boss is tougher, flying bosses are weaker
const HP_MOD={ground:1.2,flyingBoss:.8};
const waveBonus=n=>10+n+Math.max(0,n-LATE.from)*LATE.gold;

// kind = how the tower behaves (see combat.js). air:true = can hit flying enemies.
// dmg = damage per hit, rg = range, cd = seconds between attacks, splash = blast radius
const RACES=[
{n:'Crystal',c:'#ff5fa2',pen:.5,role:'Magical damage',
 strong:'Armour, elites and bosses',weak:'Expensive; weak early game',
 passive:'Arcane Charge: every 10th attack of each tower deals double damage. Magic ignores half of all armour.',
 play:[
  'Open with Crystal Shards to bend the path, then one or two Prism Beams behind the bend.',
  'Add a Storm Crystal before the swarms arrive. Its lightning needs enemies close together, so put it at a turn in your maze.',
  'Combo: Shatter Prism breaks armour, Storm Crystal thins the group, Prism Beam finishes the tough survivor.',
  'Flying waves: two or three Sky Lances near the middle column, where flyers travel.',
  'Bosses: keep Prism Beams on Strongest so they stay locked on and ramp up.'],
 t:[
  {n:'Crystal Shard',kind:'wall',cost:10,d:'A crystal barrier that blocks ground enemies. Use it to make them walk further past your towers.'},
  {n:'Prism Beam',kind:'beam',cost:25,dmg:13,rg:3,cd:.35,air:true,d:'A beam locked on one target. Damage climbs to 2x while it stays on the same enemy, then overcharges to 3x for a short burst.',up:'Climbs and overcharges with the new damage.'},
  {n:'Storm Crystal',kind:'chain',cost:45,dmg:20,rg:2.5,cd:.6,jumps:4,air:true,d:'Lightning that jumps between enemies, each jump 20% weaker. Every 5th strike on an enemy releases an overload burst around it.',up:'Jumps to 6 enemies instead of 4.'},
  {n:'Sky Lance',kind:'lance',cost:90,dmg:70,rg:4.5,cd:.5,air:true,anti:true,d:'Long-range crystal spear. Picks flying enemies first. Every 4th lance pierces everything in a line. Half damage to ground enemies.'},
  {n:'Shatter Prism',kind:'shatter',cost:60,dmg:15,rg:3,cd:.8,air:true,brk:.15,d:'Breaks armour for 4 seconds (2 on bosses), helping all your damage. The 3rd hit fractures the armour for an extra 15%.',up:'Armour break rises from 15% to 22%.'},
  {n:'Tempest Heart',kind:'heart',cost:500,dmg:200,rg:3.5,cd:.25,air:true,every:20,d:'A floating heart of storms. Every 20 s: Celestial Tempest, 5 lightning strikes on the highest-HP enemies. The last hits 3x on fractured armour.'}
 ]},
{n:'Peasant',c:'#e8b84a',pen:0,role:'Economy and support',
 strong:'Cheap, dense defences and buffs',weak:'Single towers are modest without banners',
 passive:'Harvest: 10% more gold from kills.',
 play:[
  'Build many cheap Palisades and Archer Posts early. The extra kill gold pays for the next ones.',
  'Cluster your attackers, then plant one War Banner in the middle of the cluster. Banners do not stack.',
  'Combo: War Banner speeds up Archer Posts, Pitchfork Launcher hits the group, Royal Ballista removes big targets.',
  'Flying waves: Hunter\'s Net Crossbows drag flyers down so the rest of your towers can help.',
  'Bosses: put the Royal Ballista beside a banner and set it to Strongest.'],
 t:[
  {n:'Wooden Palisade',kind:'wall',cost:5,d:'The cheapest wall in the game. Blocks ground enemies.'},
  {n:'Archer Post',kind:'archer',cost:12,dmg:13,rg:3,cd:.7,air:true,d:'Cheap, fast arrows that spread: up to 2 nearby enemies take half damage. Every 5th shot is a volley that hits up to 4 enemies close together.'},
  {n:'Pitchfork Launcher',kind:'spread',cost:35,dmg:27,rg:3.2,cd:.9,hits:3,d:'Throws pitchforks into a group, hitting up to 3 enemies. Every 4th throw is a wide volley that hits up to 7. Ground only.',up:'Hits 4 enemies instead of 3.'},
  {n:'Hunter\'s Net Crossbow',kind:'net',cost:60,dmg:50,rg:4,cd:1,air:true,anti:true,d:'Picks flyers first. The net stops a flyer for 1.5 s and drags it down for 2.5 s so ground towers can hit it. Bosses cannot be netted. Half damage to ground enemies.'},
  {n:'War Banner',kind:'banner',cost:50,rg:3,speed:.2,boost:.1,d:'Does not attack. Nearby towers attack 20% faster and hit 10% harder. Every 15 s it rallies for 4 s, doubling the bonus. Only the strongest banner counts.',up:'30% faster and 15% harder.'},
  {n:'Royal Ballista',kind:'ballista',cost:450,dmg:460,rg:4,cd:.8,air:true,every:20,d:'Giant bolts that pierce a line, +50% against heavy enemies and bosses. Every 20 s: King\'s Judgement, a 5x bolt that ignores armour.'}
 ]},
{n:'Frost',c:'#7fe3ff',pen:.25,role:'Crowd control',
 strong:'Slowing and freezing waves',weak:'Lower damage; bosses resist freezing',
 passive:'Deep Winter: slows last 50% longer.',
 play:[
  'Open with Ice Blocks and Icicle Throwers. Five hits of chill freeze an enemy.',
  'Put a Freezing Obelisk on the longest stretch of your maze. Enemies that linger 3 s freeze solid.',
  'Combo: Obelisk slows, Frost Nova freezes, Icicle Throwers and Lich Throne finish them.',
  'Flying waves: Frost Wyrm Spires slow flyers so they spend longer under fire.',
  'Bosses cannot be frozen, only slowed. Bring extra damage: upgrade Novas and save for the Lich Throne.'],
 t:[
  {n:'Ice Block',kind:'wall',cost:8,d:'A solid wall of reinforced ice. Blocks ground enemies.'},
  {n:'Icicle Thrower',kind:'icicle',cost:20,dmg:17,rg:3,cd:.6,slow:.25,air:true,d:'Fast icicles that slow by 25% and add chill. At 5 chill the enemy freezes for 1.2 s.'},
  {n:'Frost Nova',kind:'nova',cost:50,dmg:42,rg:2.8,cd:1.2,splash:1.5,slow:.4,d:'A burst of frost that damages and slows a group by 40%. Every 4th burst freezes everything in it for 1.5 s. Ground only.'},
  {n:'Frost Wyrm Spire',kind:'wyrm',cost:90,dmg:63,rg:4,cd:.7,slow:.35,air:true,anti:true,d:'An ice wyrm that hunts flyers first and slows them by 35%. Half damage to ground enemies.'},
  {n:'Freezing Obelisk',kind:'obelisk',cost:70,dmg:11,rg:2.5,cd:.5,slow:.4,d:'An icy aura that slows every ground enemy in range by 40%. Enemies that stay 3 s freeze for 1 s. Extra obelisks do not slow further.',up:'Slow rises from 40% to 50%.'},
  {n:'Lich Throne',kind:'lich',cost:425,dmg:532,rg:3.5,cd:1,splash:1.5,slow:.5,air:true,every:20,d:'Exploding frost bolts, +50% against slowed or frozen enemies. Every 20 s: Absolute Zero freezes every ground enemy in your lane for 2 s, then shatters them.'}
 ]},
{n:'Siege',c:'#8fd14f',pen:0,role:'Physical destruction',
 strong:'Explosions, poison and armoured groups',weak:'Slow attacks and costly upgrades',
 passive:'Heavy Metal: every 5th attack of each tower deals 30% more damage.',
 play:[
  'Open with Spiked Barricades and Bolt Throwers. Line Bolt Throwers up with long straight corridors so bolts pierce several enemies.',
  'Add a Plague Cauldron where the path doubles back, so poison spreads through the crowd.',
  'Combo: Cauldron poisons, War Catapult hits the clump, Bolt Thrower cleans up.',
  'Flying waves: Harpoon Launchers ground flyers, letting the Doom Mortar reach them. War Catapults can already hit flyers.',
  'Bosses: poison them, then let the Doom Mortar fire on Strongest.'],
 t:[
  {n:'Spiked Barricade',kind:'wall',cost:7,d:'A spiked wooden wall. Blocks ground enemies.'},
  {n:'Bolt Thrower',kind:'pierce',cost:30,dmg:47,rg:3.5,cd:1,air:true,d:'Heavy bolts that pierce a line. +30% against heavy enemies and bosses. Every 4th bolt ignores armour.'},
  {n:'War Catapult',kind:'catapult',cost:80,dmg:130,rg:5.5,cd:2,splash:1.8,air:true,d:'Huge rocks with a wide blast that reach flying enemies too. A direct hit stuns light and medium enemies for 0.8 s.'},
  {n:'Harpoon Launcher',kind:'harpoon',cost:45,dmg:104,rg:4.5,cd:1.4,air:true,anti:true,d:'Picks flyers first. Slows them and pulls them down for 2 s so ground towers can hit them. Bosses cannot be grounded. Half damage to ground enemies.'},
  {n:'Plague Cauldron',kind:'cauldron',cost:60,rg:3,cd:1.5,splash:1.5,poison:16,d:'Toxic cloud that poisons for 4 s, stacking 3 times. +25% against heavy enemies and bosses. A poisoned enemy that dies spreads it. Ignores armour. Ground only.'},
  {n:'Doom Mortar',kind:'mortar',cost:550,dmg:1170,rg:5,cd:2.2,splash:2,every:25,d:'Enormous shells with a huge blast. Every 25 s: Apocalypse Barrage, 3 extra shells on the toughest enemies that stun them for 1 s. Ground only.'}
 ]}
];
// balance knobs: all tower damage and all tower and wall prices
const POWER=.5,PRICE=.5;
for(const r of RACES)for(const t of r.t){t.cost=Math.round(t.cost*PRICE);if(t.dmg)t.dmg*=POWER;if(t.poison)t.poison*=POWER}
RACES.forEach(r=>r.t[ULT].ult=true);

const reach=(q,lv)=>q.rg?(q.rg+lv*.25)*2*RANGE_SCALE:0;
// each upgrade costs more than the last; ultimates have a smaller multiplier
const cost=(q,lv)=>lv?Math.round(q.cost*(q.ult?1.2:1.5)*lv):q.cost;
const slug=n=>n.toLowerCase().replace(/'/g,'').replace(/ /g,'_');
const towerFile=(race,k)=>RACES[race].n.toLowerCase()+'/'+(k+1)+'_'+slug(RACES[race].t[k].n);
const portrait=(race,k)=>'assets/icons/'+towerFile(race,k)+'.png';

// numbers shown to the player, as [label, tier 1, tier 2, tier 3]
function towerStats(ri,k){
  const q=RACES[ri].t[k],rows=[],pc=v=>Math.round(v*100)+'%',T=[0,1,2];
  const row=(label,f)=>rows.push([label,...T.map(f)]),dmg=(v,l)=>Math.round(v*TIER_POWER[l]);
  if(q.kind=='wall')return rows;
  if(q.kind=='banner'){row('Attack speed bonus',l=>pc(q.speed+l*.1));row('Damage bonus',l=>pc(q.boost+l*.05))}
  else{
    if(q.dmg){row('Damage per hit',l=>dmg(q.dmg,l));row('Damage per second',l=>Math.round(dmg(q.dmg,l)/q.cd))}
    if(q.poison){row('Poison per second, per stack',l=>dmg(q.poison,l));row('Poison per second, 3 stacks',l=>dmg(q.poison,l)*3)}
    row('Attack every',()=>q.cd+' s');
  }
  row('Range (squares)',l=>reach(q,l).toFixed(1));
  if(q.splash)row('Blast radius',()=>(q.splash*2*RANGE_SCALE).toFixed(1));
  row('Hits flyers',()=>q.kind=='banner'?'-':q.air?'Yes':'No');
  // special effects that grow with each tier
  if(q.kind=='chain')row('Enemies hit per strike',l=>q.jumps+l*2);
  if(q.kind=='shatter')row('Armour break',l=>pc(q.brk+l*.07));
  if(q.kind=='spread')row('Enemies hit per throw',l=>q.hits+l);
  if(q.kind=='obelisk')row('Slow',l=>pc(q.slow+l*.1));
  return rows;
}
// one tower's card: tier = the tier it is now (0, 1 or 2); null compares all tiers
function towerInfo(ri,k,tier=null){
  const q=RACES[ri].t[k],rows=towerStats(ri,k),top=maxLv(k),now=tier??0;
  let h=`<h4><img src="${portrait(ri,k)}" alt="">${q.n}</h4><div class="role">${SLOTS[k]} · ${top?'Tier '+(now+1)+' of '+(top+1):'No upgrade'} · ${tier==null?q.cost+'g':'built'}</div><p>${q.d}</p>`;
  if(!rows.length)return h+'<p>Does no damage.</p>';
  const cols=[];for(let l=now;l<=top;l++)cols.push(l);
  h+='<table><tr><th></th>'+cols.map(l=>'<th>Tier '+(l+1)+' '+'★'.repeat(l)+'</th>').join('')+'</tr>';
  for(const [label,...v] of rows)h+='<tr><td>'+label+'</td>'+cols.map(l=>`<td class="${String(v[l])!=String(v[now])?'better':''}">${v[l]}</td>`).join('')+'</tr>';
  h+='</table>';
  if(now<top)h+=`<p class="better">${cols.slice(1).map(l=>'Upgrade to tier '+(l+1)+': '+cost(q,l)+'g').join(' · ')}</p>`;
  return h;
}
