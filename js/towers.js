// Board, balance and tower data. Tune numbers here: the game, the info panel and the guide all read them.

// board: 24 x 100 squares per lane. G only keeps the lanes' x coordinates far apart.
const W=24,H=100,G=200,MID=W>>1;
const RANGE_SCALE=1.35,SPEED_SCALE=1.4;
const UPGRADE_POWER=2.2;           // tier 2 damage
const ARMOUR=[0,.15,.35,.25];      // Light, Medium, Heavy, Boss: share of damage blocked
const WALL=0,ULT=5,maxLv=k=>k==WALL?0:1;
const SLOTS=['Wall','Rapid','Area','Anti-air','Support','Ultimate'];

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
 passive:'Harvest: 15% more gold from kills.',
 play:[
  'Build many cheap Palisades and Archer Posts early. The extra kill gold pays for the next ones.',
  'Cluster your attackers, then plant one War Banner in the middle of the cluster. Banners do not stack.',
  'Combo: War Banner speeds up Archer Posts, Pitchfork Launcher hits the group, Royal Ballista removes big targets.',
  'Flying waves: Hunter\'s Net Crossbows drag flyers down so the rest of your towers can help.',
  'Bosses: put the Royal Ballista beside a banner and set it to Strongest.'],
 t:[
  {n:'Wooden Palisade',kind:'wall',cost:5,d:'The cheapest wall in the game. Blocks ground enemies.'},
  {n:'Archer Post',kind:'archer',cost:12,dmg:14,rg:3,cd:.7,air:true,d:'Cheap, fast arrows. Every 5th shot is a volley that hits up to 4 enemies close together.'},
  {n:'Pitchfork Launcher',kind:'spread',cost:35,dmg:30,rg:3.2,cd:.9,hits:3,d:'Throws pitchforks into a group, hitting up to 3 enemies. Every 4th throw is a wide volley that hits up to 7. Ground only.',up:'Hits 4 enemies instead of 3.'},
  {n:'Hunter\'s Net Crossbow',kind:'net',cost:60,dmg:55,rg:4,cd:1,air:true,anti:true,d:'Picks flyers first. The net stops a flyer for 1.5 s and drags it down for 2.5 s so ground towers can hit it. Bosses cannot be netted. Half damage to ground enemies.'},
  {n:'War Banner',kind:'banner',cost:50,rg:3,speed:.2,boost:.1,d:'Does not attack. Nearby towers attack 20% faster and hit 10% harder. Every 15 s it rallies for 4 s, doubling the bonus. Only the strongest banner counts.',up:'30% faster and 15% harder.'},
  {n:'Royal Ballista',kind:'ballista',cost:450,dmg:600,rg:4,cd:.8,air:true,every:20,d:'Giant bolts that pierce a line, +50% against heavy enemies and bosses. Every 20 s: King\'s Judgement, a 5x bolt that ignores armour.'}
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
  {n:'Icicle Thrower',kind:'icicle',cost:20,dmg:12,rg:3,cd:.6,slow:.25,air:true,d:'Fast icicles that slow by 25% and add chill. At 5 chill the enemy freezes for 1.2 s.'},
  {n:'Frost Nova',kind:'nova',cost:50,dmg:30,rg:2.8,cd:1.2,splash:1.5,slow:.4,d:'A burst of frost that damages and slows a group by 40%. Every 4th burst freezes everything in it for 1.5 s. Ground only.'},
  {n:'Frost Wyrm Spire',kind:'wyrm',cost:90,dmg:45,rg:4,cd:.7,slow:.35,air:true,anti:true,d:'An ice wyrm that hunts flyers first and slows them by 35%. Half damage to ground enemies.'},
  {n:'Freezing Obelisk',kind:'obelisk',cost:70,dmg:8,rg:2.5,cd:.5,slow:.4,d:'An icy aura that slows every ground enemy in range by 40%. Enemies that stay 3 s freeze for 1 s. Extra obelisks do not slow further.',up:'Slow rises from 40% to 50%.'},
  {n:'Lich Throne',kind:'lich',cost:425,dmg:380,rg:3.5,cd:1,splash:1.5,slow:.5,air:true,every:20,d:'Exploding frost bolts, +50% against slowed or frozen enemies. Every 20 s: Absolute Zero freezes every ground enemy in your lane for 2 s, then shatters them.'}
 ]},
{n:'Siege',c:'#8fd14f',pen:0,role:'Physical destruction',
 strong:'Explosions, poison and armoured groups',weak:'Slow attacks and costly upgrades',
 passive:'Heavy Metal: every 5th attack of each tower deals 30% more damage.',
 play:[
  'Open with Spiked Barricades and Bolt Throwers. Line Bolt Throwers up with long straight corridors so bolts pierce several enemies.',
  'Add a Plague Cauldron where the path doubles back, so poison spreads through the crowd.',
  'Combo: Cauldron poisons, War Catapult hits the clump, Bolt Thrower cleans up.',
  'Flying waves: Harpoon Launchers ground flyers, letting mortars and catapults reach them.',
  'Bosses: poison them, then let the Doom Mortar fire on Strongest.'],
 t:[
  {n:'Spiked Barricade',kind:'wall',cost:7,d:'A spiked wooden wall. Blocks ground enemies.'},
  {n:'Bolt Thrower',kind:'pierce',cost:30,dmg:36,rg:3.5,cd:1,air:true,d:'Heavy bolts that pierce a line. +30% against heavy enemies and bosses. Every 4th bolt ignores armour.'},
  {n:'War Catapult',kind:'catapult',cost:80,dmg:100,rg:5.5,cd:2,splash:1.8,d:'Huge rocks with a wide blast. A direct hit stuns light and medium enemies for 0.8 s. Ground only.'},
  {n:'Harpoon Launcher',kind:'harpoon',cost:45,dmg:80,rg:4.5,cd:1.4,air:true,anti:true,d:'Picks flyers first. Slows them and pulls them down for 2 s so ground towers can hit them. Bosses cannot be grounded. Half damage to ground enemies.'},
  {n:'Plague Cauldron',kind:'cauldron',cost:60,rg:3,cd:1.5,splash:1.5,poison:12,d:'Toxic cloud that poisons for 4 s, stacking 3 times. +25% against heavy enemies and bosses. A poisoned enemy that dies spreads it. Ignores armour. Ground only.'},
  {n:'Doom Mortar',kind:'mortar',cost:550,dmg:900,rg:5,cd:2.2,splash:2,every:25,d:'Enormous shells with a huge blast. Every 25 s: Apocalypse Barrage, 3 extra shells on the toughest enemies that stun them for 1 s. Ground only.'}
 ]}
];
RACES.forEach(r=>r.t[ULT].ult=true);

const reach=(q,lv)=>q.rg?(q.rg+lv*.25)*2*RANGE_SCALE:0;
// the ultimate starts at the strength of the old second tier, so its one upgrade reaches the old third tier
const cost=(q,lv)=>lv?Math.round(q.cost*(q.ult?1.2:1.5)):q.cost;
const slug=n=>n.toLowerCase().replace(/'/g,'').replace(/ /g,'_');
const towerFile=(race,k)=>RACES[race].n.toLowerCase()+'/'+(k+1)+'_'+slug(RACES[race].t[k].n);
const portrait=(race,k)=>'assets/icons/'+towerFile(race,k)+'.png';

// numbers shown to the player, as [label, value at tier 1, value at tier 2]
function towerStats(ri,k){
  const q=RACES[ri].t[k],rows=[],up=v=>Math.round(v*UPGRADE_POWER),pc=v=>Math.round(v*100)+'%';
  if(q.kind=='wall')return rows;
  if(q.kind=='banner'){rows.push(['Attack speed bonus',pc(q.speed),pc(q.speed+.1)],['Damage bonus',pc(q.boost),pc(q.boost+.05)])}
  else{
    if(q.dmg){rows.push(['Damage per hit',q.dmg,up(q.dmg)],['Damage per second',Math.round(q.dmg/q.cd),Math.round(up(q.dmg)/q.cd)])}
    if(q.poison)rows.push(['Poison per second, per stack',q.poison,up(q.poison)],['Poison per second, 3 stacks',q.poison*3,up(q.poison)*3]);
    rows.push(['Attack every',q.cd+' s',q.cd+' s']);
  }
  rows.push(['Range (squares)',reach(q,0).toFixed(1),reach(q,1).toFixed(1)]);
  if(q.splash)rows.push(['Blast radius',(q.splash*2*RANGE_SCALE).toFixed(1),(q.splash*2*RANGE_SCALE).toFixed(1)]);
  rows.push(['Hits flyers',q.kind=='banner'?'-':q.air?'Yes':'No',q.kind=='banner'?'-':q.air?'Yes':'No']);
  return rows;
}
// one tower's card: tier = the tier it is now (0 or 1); null shows both tiers for comparison
function towerInfo(ri,k,tier=null){
  const q=RACES[ri].t[k],rows=towerStats(ri,k),two=maxLv(k)>0,now=tier??0;
  let h=`<h4><img src="${portrait(ri,k)}" alt="">${q.n}</h4><div class="role">${SLOTS[k]} · ${two?'Tier '+(now+1)+' of 2':'No upgrade'} · ${tier==null?q.cost+'g':'built'}</div><p>${q.d}</p>`;
  if(!rows.length)return h+'<p>Does no damage.</p>';
  const showUp=two&&now==0;
  h+='<table><tr><th></th><th>'+(now?'Tier 2':'Tier 1')+'</th>'+(showUp?'<th>Tier 2</th>':'')+'</tr>';
  for(const [label,a,b] of rows){
    const v=now?b:a,diff=showUp&&typeof a=='number'&&b>a?` <i>+${b-a}</i>`:'';
    h+=`<tr><td>${label}</td><td>${v}</td>${showUp?`<td class="${String(a)!=String(b)?'better':''}">${b}${diff}</td>`:''}</tr>`;
  }
  h+='</table>';
  if(showUp)h+=`<p class="better">Upgrade costs ${cost(q,1)}g.${q.up?' '+q.up:''}</p>`;
  return h;
}
