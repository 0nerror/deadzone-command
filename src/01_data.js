/* ================= DATA ================= */
const FIRST=['Alex','Sam','Jordan','Riley','Casey','Morgan','Dana','Jesse','Avery','Quinn','Marcus','Elena','Tomas','Priya','Hiro','Nadia','Owen','Grace','Diego','Zara','Viktor','Lena','Malik','Ines','Bram','Kofi','Yuki','Rosa','Felix','Mae','Darius','Hana','Luis','Ada','Reza','Tess','Omar','Ivy','Cole','Nina','Abel','Sunny','Wren','Ezra'];
const LAST=['Reyes','Okafor','Lindqvist','Hale','Moreau','Tanaka','Kowalski','Brennan','Vasquez','Adeyemi','Novak','Park','Silva','Mercer','Haddad','Fischer','Ward','Ibarra','Quist','Sato','Doyle','Achebe','Romano','Kaur','Volkov','Grant','Nyberg','Ortega','Pike','Calloway','Abara','Strand'];
const SKINS=['#f1c9a5','#e0ac7e','#c68a5a','#9c6a43','#6e4a2e','#4a3221'];
const HELM=['#3d4630','#4a4a3c','#2f3a3f','#5b4a35','#383838'];
const RANKS=['Private','Corporal','Sergeant','Lieutenant','Captain','Major','Colonel'];
const RANKS_S=['PVT','CPL','SGT','LT','CPT','MAJ','COL'];
const RANK_XP=[0,3,7,12,18,26,36];
const WIN_REQ=8, TS=32, MW=32, MH=22; let SIGHT=9, ZSIGHT=7;

const CLASSES={
  rookie:{name:'Rookie',color:'#a8a594',hp:0,aim:0,mob:0,abil:null,desc:'Untrained survivor. Gets to pick a specialty on reaching Corporal, or can be trained into one at the Training Center.'},
  assault:{name:'Assault',color:'#e0892b',hp:1,aim:0,mob:1,abil:'machete',desc:'+1 HP, +1 mobility. Machete: silent, guaranteed melee hit for 4–6 that costs only one action.'},
  sniper:{name:'Sharpshooter',color:'#5aa9e6',hp:-1,aim:10,mob:0,abil:'headshot',desc:'+10 aim, −1 HP. Headshot: +15 aim and a guaranteed critical hit.'},
  heavy:{name:'Heavy',color:'#d0624c',hp:2,aim:-5,mob:-1,abil:'rocket',desc:'+2 HP, −5 aim, −1 mobility. Rocket: one blast per mission that levels cover and walls.'},
  medic:{name:'Medic',color:'#ece6d2',hp:0,aim:0,mob:0,abil:'triage',desc:'Triage: heal an adjacent ally 5 HP or get a downed ally back on their feet. 2 charges. +1 medkit use.'},
  scout:{name:'Scout',color:'#4fc1b0',hp:0,aim:5,mob:2,abil:'hitrun',desc:'+2 mobility, +5 aim. Hit & Run: the next shot this turn costs one action instead of ending the turn.'},
};
const ABIL2={assault:'rungun',sniper:'mark',heavy:'suppress',medic:'adrenal',scout:'decoy'};
const AB2_RANK=2;
const AIMS={body:{name:'Body',hit:0,crit:0,desc:'Steady aim, normal damage.'},head:{name:'Head',hit:-20,crit:35,dmg:1,desc:'-20 to hit, +35 crit, +1 damage.'},legs:{name:'Legs',hit:-5,crit:-100,dmg:-1,slow:true,desc:'-1 damage, no crit. Target moves at half speed next turn.'}};
const ABIL={rungun:{name:'Run & Gun',cd:4,desc:'+1 action this turn.'},mark:{name:'Mark',cd:3,desc:'The whole squad gets +20 aim and +1 damage against the target this turn.'},suppress:{name:'Suppress',cd:3,desc:'Pin a target: it loses its next turn. Uses 2 rounds.'},adrenal:{name:'Adrenaline',cd:3,desc:'Give an adjacent ally +1 action.'},decoy:{name:'Decoy',cd:4,desc:'Throw a noisemaker. Infected nearby chase it next turn.'},machete:{name:'Machete',cd:2},headshot:{name:'Headshot',cd:3},rocket:{name:'Rocket'},triage:{name:'Triage'},hitrun:{name:'Hit & Run',cd:3}};
const WEAPONS={
  pistol:{name:'Pistol',dmg:[2,3],clip:6,crit:5,range:'pistol',noise:8,cost:0,std:true,desc:'Sidearm. Weak but plentiful.'},
  rifle:{name:'Assault Rifle',dmg:[3,5],clip:4,crit:10,range:'mid',noise:12,cost:0,std:true,desc:'Standard issue. Reliable at most ranges.'},
  smg:{name:'SMG',dmg:[2,4],clip:5,crit:8,range:'close',noise:10,mob:1,cost:40,desc:'+1 mobility. Strong up close.'},
  shotgun:{name:'Shotgun',dmg:[4,6],clip:3,crit:20,range:'close',noise:14,cost:45,desc:'Devastating within 4 tiles, poor at range.'},
  crossbow:{name:'Crossbow',dmg:[4,5],clip:1,crit:20,range:'mid',noise:0,cost:55,desc:'Silent: never draws the horde. Reload after every shot.'},
  sniper:{name:'Sniper Rifle',dmg:[4,7],clip:3,crit:25,range:'long',noise:14,still:true,cost:70,desc:'Fires only if the soldier has not moved. Hits anything the squad can see.'},
  lmg:{lock:'ballistics',name:'LMG',dmg:[4,6],clip:6,crit:5,range:'mid',noise:16,aim:-5,mob:-1,cost:75,desc:'Big magazine. −5 aim, −1 mobility. Very loud.'},
  revolver:{name:'Revolver',dmg:[3,5],clip:6,crit:25,range:'pistol',noise:10,cost:45,desc:'Heavy sidearm with a big critical chance.'},
  hunting:{name:'Hunting Rifle',dmg:[4,6],clip:4,crit:20,range:'long',noise:12,cost:60,desc:'Deadly at long range, and unlike the sniper rifle it fires after moving.'},
  autoshot:{lock:'ballistics',name:'Auto Shotgun',dmg:[4,6],clip:6,crit:15,range:'close',noise:15,cost:110,desc:'Full-auto shotgun with a six-shell drum.'},
  launcher:{lock:'ballistics',name:'Grenade Launcher',dmg:[3,5],clip:2,crit:0,range:'mid',noise:16,area:1,cost:120,desc:'Fires explosive rounds at a tile: 3x3 blast that wrecks cover. Can hit allies.'},
  flamer:{lock:'thermite',name:'Flamethrower',dmg:[3,4],clip:3,crit:0,range:'close',noise:8,cone:4,cost:130,desc:'Burns everything in a 4-tile cone and leaves it on fire. Stops Patient Zero healing.'},
  u_widow:{unique:true,name:'Widowmaker',dmg:[6,9],clip:3,crit:40,range:'long',noise:12,still:true,cost:0,desc:'Legendary sniper rifle. Hits like a train.'},
  u_faithful:{unique:true,name:'Old Faithful',dmg:[4,6],clip:5,crit:15,range:'mid',noise:11,aim:10,cost:0,desc:'Legendary rifle. +10 aim, never jams.'},
  u_boom:{unique:true,name:'Boomstick',dmg:[5,8],clip:4,crit:25,range:'close',noise:14,cost:0,desc:'Legendary double-barrel. Point at problem.'},
  u_hush:{unique:true,name:'Hushpuppy',dmg:[4,5],clip:8,crit:30,range:'pistol',noise:0,cost:0,desc:'Legendary silenced pistol. Makes no noise at all.'},
  u_dragon:{unique:true,name:"Dragon's Breath",dmg:[4,5],clip:4,crit:0,range:'close',noise:8,cone:5,cost:0,desc:'Legendary flamethrower. Longer, hotter cone.'},
  u_reaper:{unique:true,name:'Grim Reaper',dmg:[5,7],clip:6,crit:20,range:'mid',noise:16,aim:-5,mob:-1,cost:0,desc:'Legendary LMG with a skull on the stock.'},
  rig:{hidden:true,name:'Mounted MG',dmg:[3,5],clip:99,crit:10,range:'mid',noise:16,cost:0,desc:''},
  battle:{lock:'ballistics',name:'Battle Rifle',dmg:[5,7],clip:4,crit:15,range:'mid',noise:13,cost:140,desc:'Military grade. The best all-rounder.'},
};
const ARMORS={
  clothes:{name:'Street Clothes',hp:0,def:0,mob:0,cost:0,std:true,desc:'No protection.'},
  vest:{name:'Kevlar Vest',hp:2,def:0,mob:0,cost:40,desc:'+2 HP.'},
  riot:{name:'Riot Gear',hp:3,def:5,mob:0,cost:85,desc:'+3 HP, +5 defense. Bite-proof sleeves.'},
  plate:{lock:'plating',name:'Plated Armor',hp:5,def:5,mob:-1,cost:150,desc:'+5 HP, +5 defense, −1 mobility.'},
  hazmat:{lock:'plating',name:'Hazmat Suit',hp:4,def:10,mob:0,cost:130,desc:'+4 HP, +10 defense. Sealed against bites and acid.'},
};
const ITEMS={
  medkit:{name:'Medkit',uses:2,cost:25,desc:'Heal self or an adjacent ally 4 HP, or stabilize. 2 uses.'},
  frag:{name:'Frag Grenade',uses:1,cost:30,radius:1,range:7,desc:'3–4 damage in a 3×3 area. Destroys cover. Loud.'},
  molotov:{name:'Molotov',uses:1,cost:20,radius:1,range:7,desc:'Sets a 3×3 area ablaze for 3 turns: 2 damage each turn.'},
  scope:{name:'Scope',uses:0,cost:35,desc:'Passive: +10 aim.'},
  chainsaw:{name:'Chainsaw',uses:3,cost:60,desc:'Melee: 6–8 damage to an adjacent zombie for one action. 3 uses. Loud.'},
  stim:{lock:'stims',name:'Stim Pack',uses:1,cost:30,desc:'+1 action and +2 HP. Using it costs no action.'},
  thermite:{lock:'thermite',name:'Thermite',uses:1,cost:40,radius:1,range:7,desc:'5–6 damage in a 3×3 area, then it keeps burning.'},
};
const ZOMBIES={
  walker:{name:'Walker',hp:4,mob:5,dmg:[2,3],hit:70,def:0,xp:1,body:'#5d6b45',skin:'#8fa070'},
  runner:{name:'Runner',hp:3,mob:9,dmg:[2,3],hit:65,def:10,xp:1,body:'#6b5440',skin:'#a2a77a'},
  spitter:{name:'Spitter',hp:4,mob:4,dmg:[2,3],hit:60,def:0,range:7,xp:2,body:'#4f5c2e',skin:'#b6d44a'},
  bloater:{name:'Bloater',hp:6,mob:3,dmg:[2,3],hit:65,def:0,xp:2,explode:true,body:'#6f6b3c',skin:'#a9a46a'},
  brute:{name:'Brute',hp:12,mob:5,dmg:[4,6],hit:75,def:0,armor:1,xp:3,body:'#4b4236',skin:'#7f8b66'},
  crawler:{name:'Crawler',hp:3,mob:4,dmg:[2,3],hit:70,def:20,xp:1},
  screamer:{name:'Screamer',hp:4,mob:4,dmg:[1,2],hit:55,def:0,xp:2},
  riot:{name:'Riot Zombie',hp:6,mob:4,dmg:[2,4],hit:70,def:5,armor:2,xp:2},
  hunter:{name:'Hunter',hp:5,mob:10,dmg:[3,4],hit:75,def:20,xp:2},
  matriarch:{name:'The Matriarch',hp:30,mob:3,dmg:[4,6],hit:80,def:0,range:6,xp:8,boss:true},
  juggernaut:{name:'The Juggernaut',hp:34,mob:4,dmg:[5,7],hit:80,def:0,armor:2,xp:8,boss:true},
  nest:{name:'Hive Nest',hp:10,mob:0,dmg:[0,0],hit:0,def:0,xp:2},
  patientzero:{name:'Patient Zero',hp:30,mob:6,dmg:[4,6],hit:80,def:15,armor:1,xp:10,boss:true},
};
const OBJ={
  wall:{cover:2,los:true,name:'Wall'}, window:{cover:1,los:false,name:'Window'}, car:{cover:1,los:false,name:'Car'},
  sandbag:{cover:1,los:false,name:'Sandbags'}, crate:{cover:1,los:false,name:'Crate'}, dumpster:{cover:2,los:false,name:'Dumpster'},
  desk:{cover:1,los:false,name:'Furniture'}, tree:{cover:1,los:false,name:'Shrubs'}, barrel:{cover:1,los:false,name:'Barrel'}, tires:{cover:1,los:false,name:'Tire stack'},
  container:{cover:2,los:true,name:'Shipping container'}, fence:{cover:1,los:false,name:'Fence'}, jersey:{cover:1,los:false,name:'Concrete barrier'}, bench:{cover:1,los:false,name:'Bench'},
  bed:{cover:1,los:false,name:'Bed'}, grave:{cover:1,los:false,name:'Gravestone'}, bigtree:{cover:1,los:false,name:'Tree'},
  bookshelf:{cover:2,los:true,name:'Bookshelf'}, shelf:{cover:2,los:true,name:'Shelves'}, pew:{cover:1,los:false,name:'Pew'}, altar:{cover:1,los:false,name:'Altar'},
  lockers:{cover:2,los:true,name:'Lockers'}, schooldesk:{cover:1,los:false,name:'School desk'}, counter:{cover:1,los:false,name:'Counter'}, bars:{cover:1,los:false,name:'Cell bars'},
  tank:{cover:2,los:true,name:'Tank'}, machine:{cover:1,los:false,name:'Machinery'}, vending:{cover:2,los:false,name:'Vending machine'}, planter:{cover:1,los:false,name:'Planter'},
  table:{cover:1,los:false,name:'Table'}, cart:{cover:1,los:false,name:'Shopping cart'}, slide:{cover:1,los:false,name:'Slide'},
};
const LOCS=['Mercy General Hospital','Route 9 Overpass','Eastgate Mall','Harbor Freight Depot',"St. Brendan's Church",'Lincoln High School','Precinct 14','Riverside Apartments','Old Cannery','Union Station','Kessler Pharmacy','Northside Water Works','Gallo Hardware','Cedar Motel','Ironbridge Rail Yard','City Library','Bayview Projects','Southgate Supermarket','Maple Elementary','Halvern Park','Greenway Cemetery','Interstate 40 Ramp'];
const OPA=['Grim','Silent','Iron','Pale','Broken','Ashen','Hollow','Last','Red','Black','Cold','Rusted'];
const OPN=['Lantern','Harvest','Anvil','Shepherd','Gate','Ember','Tide','Vigil','Spade','Bell','Thicket','Hammer'];
const MTYPES={
  scavenge:{name:'Scavenge',desc:'Recover supply caches from the area, then get out.'},
  rescue:{name:'Rescue',desc:'Survivors are holed up nearby. Reach them and bring them back alive. They join your roster.'},
  clear:{name:'Clear',desc:'Wipe out every infected on the map. No evac needed.'},
  purge:{name:'Purge',desc:'Hive nests are spawning infected. Burn all three, then get out.'},
  defend:{name:'Hold the Line',desc:'Civilians are trapped with you. Keep at least one alive for 6 turns and they join the outpost.'},
  final:{name:'Evacuation',desc:'Signal the military helicopter. Hold the landing zone for 8 turns, then extract. Ends the campaign.'},
};

