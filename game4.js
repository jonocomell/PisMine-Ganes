'use strict';
/* ===== game4.js - simulasi dunia, memancing, menambang, boss, gua, minimap ===== */
function startSim(){
const T=game.T,scene=game.scene,camera=game.camera,renderer=game.renderer,world=game.world,canvas=game.canvas,hemi=game.hemi,sun=game.sun;
const land=game.land,solids=game.solids,labels=game.labels,npcs=game.npcs,nodes=game.nodes,regions=game.regions,boat=game.boat;
const B=game.B,D=game.D,O=game.O,R=game.R,group=game.group,shape=game.shape,mat=game.mat;
const label=game.label,ell=game.ell,islandAt=game.islandAt,dockAt=game.dockAt,dock=game.dock,ground=game.ground,islandOpen=game.islandOpen,labelPoint=game.labelPoint;
let elapsed=0,last=0,saveIn=0,uiIn=0,mapIn=0,yaw=.26,pitch=.48,face=0,jumping=0,velY=0,onBoat=false,walk=0;
let fishing=null,mini=null,express='',expressUntil=0,hitAt=-10,mineSwing=-10,nearestRock=null,fishSpot=null,bossNear=null,tunnelObj=null;
const pos=game.player.position,player=game.player,limbs=game.limbs,shadow=game.shadow;
const findIsland=id=>land.find(l=>l.id===id);

/* ---- tool models ---- */
let rodModel,pickModel,drawn='';
function toolPalette(kind,t){const special=typeof t==='string',c=t==='owner'?'#ffd700':'#00f5ff';const skin=state.skins?.equipped?.[kind];const sk=skin?skinById(skin):null;if(special)return [c,c,c];if(sk&&canEquipSkin(sk))return [sk.color,sk.color,'#ffffff'];return [palettes[state[kind+'Equipped']?.islandId||0][0],palettes[state[kind+'Equipped']?.islandId||0][1],palettes[state[kind+'Equipped']?.islandId||0][2]];}
function buildRodModel(i,t){const g=new T.Group(),[base,accent,tip]=toolPalette('rod',t),glow=typeof t==='string'||t>=8||!!activeSkin('rod');g.position.set(0,-.36,-.23);g.rotation.x=-.23;B(base,0,0,-.34,.06,.06,.82,g,typeof t==='string');O(accent,.044,-.035,-.21,.14,.13,.15,g,glow);B(tip,0,0,-.81,.035,.037,.21,g,glow);if(t)D(accent,0,0,-.54,.095,.12,.095,g,glow).rotation.x=Math.PI/2;return g;}
function buildPickModel(i,t){const g=new T.Group(),[base,accent,tip]=toolPalette('pick',t),glow=typeof t==='string'||t>=8||!!activeSkin('pick');g.position.set(0,-.38,-.25);B(base,0,0,-.26,.07,.07,.68,g,typeof t==='string');B(accent,0,0,-.56,.44,.095,.11,g,glow);B(tip,.18,.02,-.57,.12,.12,.12,g,glow);if(t)B(accent,0,0,-.13,.095,.095,.12,g,glow);return g;}
function refreshTools(){const sig=JSON.stringify([state.rodEquipped,state.pickEquipped,state.skins?.equipped]);if(sig===drawn)return;drawn=sig;for(const kind of ['rod','pick']){const eq=state[kind+'Equipped'],model=(kind==='rod'?buildRodModel:buildPickModel)(eq.islandId||0,eq.tier??eq);if(kind==='rod'){if(rodModel)limbs[3].remove(rodModel);rodModel=model;}else{if(pickModel)limbs[3].remove(pickModel);pickModel=model;}limbs[3].add(model);}}

/* ---- bobber ---- */
const bobber=O('#f5f2dc',0,.13,-30,.24,.30,.24),cap=O('#ee7851',0,.25,-30,.24,.17,.24);
const ripple=D('#a2eee3',0,-.021,-30,.6,.025,.6,scene,true);
const lineGeometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(new Float32Array(6),3));
const line=new T.Line(lineGeometry,new T.LineBasicMaterial({color:0xfaf3dc,transparent:true,opacity:.66}));line.frustumCulled=false;scene.add(line);
const grains=Array.from({length:12},()=>({o:B('#e8bd73',0,0,0,.11,.1,.11),life:0,dx:0,dy:0,dz:0}));for(const {o} of grains)o.visible=false;
const snow=Array.from({length:40},()=>O('#ffffff',0,0,0,.09,.09,.09,scene,true));for(const s of snow)s.visible=false;
const rain=Array.from({length:34},()=>B('#9bd2e0',0,0,0,.022,.43,.024,scene,true));
const firework=Array.from({length:22},()=>O('#ffd24a',0,0,0,.12,.12,.12,scene,true));for(const f of firework)f.visible=false;


/* ---- cave world (separate scene) ---- */
const caveScene=new T.Scene();caveScene.background=new T.Color('#07080f');caveScene.fog=new T.Fog('#07080f',10,44);
const caveCam=new T.PerspectiveCamera(58,1,.1,120);caveCam.position.set(0,5,10);caveScene.add(new T.HemisphereLight(0x35405c,0x0c0d14,.55));
const caveTorchLight=new T.PointLight(0xffb066,1.4,22);caveTorchLight.position.set(0,3,4);caveScene.add(caveTorchLight);
caveScene.add((()=>{const d=new T.Mesh(new T.CylinderGeometry(16,16,0.5,36),mat('#2a2a35'));d.position.y=-.25;return d;})());
const cavePool=new T.Mesh(new T.CylinderGeometry(5.4,5.4,.26,36),mat('#16536b',true));cavePool.position.set(0,.02,-2);caveScene.add(cavePool);
let caveInfo={island:0},caveBossState=null,caveBossMesh=null;
for(let i=0;i<8;i++){const a=i*Math.PI/4+.4,x=Math.cos(a)*11,z=Math.sin(a)*11-.6;const p=new T.Mesh(new T.CylinderGeometry(.28,.36,4,7),mat('#4b4552'));p.position.set(x,2,z);caveScene.add(p);const c=new T.Mesh(new T.OctahedronGeometry(.55),mat(colors[1+i%4],true));c.position.set(x,4.6,z);caveScene.add(c);}
const caveExit=new T.Mesh(new T.BoxGeometry(2.4,2.4,.5),mat('#5a4a3a'));caveExit.position.set(0,1.2,6.4);caveScene.add(caveExit);
const caveRocks=Array.from({length:2},(_,i)=>{const g=new T.Group();g.position.set(-6.2+i*.7,.6,4.5-i*1.2);caveScene.add(g);const r=new T.Mesh(new T.SphereGeometry(.75,8,5),mat('#7b7f8c'));r.scale.set(1.4,1.2,1.2);r.position.y=.5;g.add(r);const gem=new T.Mesh(new T.OctahedronGeometry(.4),mat('#8fe3ff',true));gem.position.set(.25,.9,-.15);g.add(gem);return {g,gem,x:g.position.x,z:g.position.z,ready:0,hp:6,full:6,name:'Batu Gua',ore:{name:'Quartz',r:2,xp:30,base:42,tint:'#8fe3ff'},area:{island:caveInfo.island},boss:false};});
/* ---- bosses ---- */
const bossFishMeshes={},bossRockNodes=[];
function bossReq(i,kind){const l=findIsland(i);const lv=kind==='fish'?islandLevels[i]+1:mineLevels[i];const rep=kind==='fish'?7:8;return {lv,rep,tier:kind==='fish'?Math.min(rodCaps[i],Math.max(1,Math.floor(i*0.8))):Math.min(pickCaps[i],Math.max(1,Math.floor(i*0.8)))};}
function ensureBosses(){state.bosses??={};const t=nowMs();
 for(let i=0;i<12;i++){const b=state.bosses[i]??={fish:{alive:false,nextSpawn:0,lastKilled:0},rock:{alive:false,nextSpawn:0,lastKilled:0}};
  for(const kind of ['fish','rock'])if(!b[kind].alive&&t>=b[kind].nextSpawn){const req=bossReq(i,kind);if(repLevel(i)>=req.rep&&state.unlocked.includes(i)){b[kind].alive=true;toast(`Boss ${kind==='fish'?'ikan':'batu'} muncul di ${islandNames[i].slice(6)}!`);}}}
}
function spawnBossVisuals(){const t=nowMs();for(let i=0;i<12;i++){const b=state.bosses?.[i];if(!b)continue;const l=findIsland(i);
 if(b.fish.alive&&!bossFishMeshes[i]){const g=new T.Group();g.position.set(l.x+l.rx+17,.25,l.z+6);const body=O(bossFishRows[i][0].includes('Nirwana')?'#ffe08a':'#e2574c',0,0,0,3.4,1.5,1.1,g,true);O('#f0b463',-2.1,0,0,1.2,1.1,.6,g,true);O('#1c2a33',1,.25,-.55,.24,.24,.2,g,true);O('#fff5d0',1.7,-.05,-.35,.5,.3,.2,g,true);game.scene.add(g);bossFishMeshes[i]={g,body};}
 if(!b.fish.alive&&bossFishMeshes[i]){game.scene.remove(bossFishMeshes[i].g);delete bossFishMeshes[i];}
 if(b.rock.alive&&!bossRockNodes.find(n=>n.islandId===i)){const area=regions[i]||regions[0];const g=group(area.x+3.6,.66,area.z-2.4);R('#6b6f7a',0,.8,0,2.3,2.1,1.9,g);const gem=R('#ff6b5e',.4,1.5,-.2,.6,.7,.6,g);const node={g,gem,x:area.x+3.6,z:area.z-2.4,ready:0,hp:22,full:22,name:bossFishRows[i][1]+' Raksasa',min:22,max:22,pool:[minerals.find(m=>m.name==='Adamantite'),minerals.find(m=>m.name==='Diamond'),minerals.find(m=>m.name==='Gold')],area:{island:i,level:mineLevels[i]},islandId:i,boss:true,ore:minerals.find(m=>m.r===2)};bossRockNodes.push(node);nodes.push(node);}
 }
}
function clearBossVisuals(){for(const k in bossFishMeshes){game.scene.remove(bossFishMeshes[k].g);delete bossFishMeshes[k];}for(const n of bossRockNodes){nodes.splice(nodes.indexOf(n),1);n.g.visible=false;}bossRockNodes.length=0;}
/* ---- caves entrance meshes ---- */
const caveEntrances=[];
for(let i=1;i<12;i++){const l=findIsland(i);const x=l.x-l.rx*.72,z=l.z+l.rz*.34;const g=group(x,.66,z);R('#3c4550',0,1.2,0,4.2,3.4,3.4,g);B('#0a1620',0,1,1.5,1.7,2,.5,g);B('#7e8b92',0,2.55,1.55,.5,.32,.5,g,true);label('Gua '+l.name.slice(6),x,3.7,z);caveEntrances.push({island:i,x,z,g});}

/* ---- fishing helpers ---- */
function heading(x,z){return Math.atan2(-x,-z);}
function weighted(list){let pick=Math.random()*list.reduce((n,it)=>n+it.weight,0);return list.find(it=>(pick-=it.weight)<=0)||list[list.length-1];}
function rankRoll(base,power){let r=base;for(;r<8&&Math.random()<clamp(.23+power-(r-base)*.066,.035,.66);r++);return r;}
function expression(name){express=name;expressUntil=elapsed+2.4;}
function playFace(data,mood,tempo){const moodSet={senang:[1.15,.13,.96],sedih:[.4,-.21,1.1],terkejut:[1.8,.05,.42],marah:[.6,.45,1.02],fokus:[.7,.25,.86],idle:[1,0,.85]},[eye,brow,mouth]=moodSet[mood]||moodSet.idle;
 data.eyes.forEach(o=>o.scale.y=.043*((elapsed+tempo)%4.8<.12?.12:eye));data.brows.forEach((o,i)=>o.rotation.z=(i?1:-1)*brow);data.mouth.scale.x=.095*mouth;data.mouth.scale.y=mood==='terkejut'?.057:mood==='senang'?.034:.019;}
const inCaveCheck=()=>inCave;

/* ---- progression hooks ---- */
function addCount(k,n=1){state.count[k]=(state.count[k]||0)+n;}
function recordLabel(name,r){record(name);if(r>=2)record('Rare+');}
function progressHooks(){if(typeof questBump==='function')questBump();checkAchievements();checkTitles();ensureMarket(true);ensureSkinPrices(true);ensureDailyQuests();ensureWeeklyQuests();checkEndgame();}
window.onProgress=progressHooks;

function chooseFish(a){
 const stats=a.stats,deep=a.name==='Laut Dalam',ev=activeEvent(),stats2={};
 let power=state.f.level*.034+stats.luck*.0018+state.bait*.023+Math.min(.65,(a.island||0)*.085)+(deep?.22:0)+(state.pet?.065:0)+weatherPower()+((inCave&&inCave!==0)?.08:0);
 // boss fish
 if(!inCave&&onBoat&&bossNear&&state.bosses?.[bossNear.i]?.fish?.alive){const req=bossReq(bossNear.i,'fish');if(state.f.level>=req.lv&&(byIsland('rod')[bossNear.i]||0)>=req.tier&&repLevel(bossNear.i)>=7){if(Math.random()<.35){return {f:bossFish[bossNear.i],size:3,kg:9+Math.random()*4,boosted:false,boss:b.true,island:bossNear.i,reward:Math.random()};}}}
 // exclusive fish
 if(!deep&&!inCave&&a.island!==undefined&&Math.random()<.075){const ex=exclusiveFish[a.island];if(ex)return {f:ex,size:Math.min(6,1+Math.floor(Math.random()*3)),kg:2.4+Math.random()*3.2,boosted:false,island:a.island};}
 // event fish
 if(!deep&&!inCave&&ev&&Math.random()<.12){const f=eventFish.find(x=>x.event===ev.key);if(f)return {f,size:2,kg:3.2+Math.random()*2.6,boosted:false,event:ev.key};}
 // cave fish
 if(inCave&&inCave!==0){if(!deep&&Math.random()<.13){const cf=weighted(caveFish.map(x=>({...x,weight:x.w})));return {f:cf,size:Math.min(6,1+Math.floor(Math.random()*3)),kg:1.5+Math.random()*2,boosted:false,cave:true};}
  const {rank,boosted}=pityRoll('fish',0,power,rankRoll),list=fish.filter(it=>it.r===rank);return {f:weighted(list.length?list:fish),size:Math.floor(Math.random()*3),kg:(.25+Math.random()*.45)*(1+rank*.46)*2,boosted};}
 const {rank,boosted}=deep?{rank:rankRoll(0,power),boosted:false}:pityRoll('fish',0,power,rankRoll);
 const local=fish.filter(it=>it.r===rank&&it.island===(a.island||0)),common=fish.filter(it=>it.r===rank&&!it.island);
 const f=weighted(local.length&&(a.island?Math.random()<.78:true)?local:common);let size=0;while(size<8&&Math.random()<Math.min(.63,.28+power*.3))size++;
 return {f,size,boosted,kg:(.25+Math.random()*.45)*(1+rank*.46)*2.05**size};
}
function finishFish(success,perfect=false){
 const attempt=fishing,wasReeling=!!mini;fishing=null;mini=null;
 if(!success){expression('sedih');toast(wasReeling?'Kail putus! Ketuk semua lingkaran sebelum waktu habis.':'Ikan lepas.');updateHint();return;}
 const {f,size,kg,boosted}=attempt.prize;let priceBonus=0,xpBonus=10*0;
 for(const entry of [...fish,...exclusiveFish,...caveFish,...eventFish,...bossFish])if(state.journal[entry.name]){const b=entry.excl?10:entry.bonus;if(entry.skill==='price')priceBonus+=b;else xpBonus+=b;}
 const ev=activeEvent();let evBonus=1+(ev?.bonus||0);
 const special=attempt.stats.special,price=Math.ceil((f.base+kg*3)*(1+priceBonus/100)*(perfect?1.2:1)*(special==='owner'?10:special==='streamer'?1.25:1)*evBonus);
 put({...f,kind:'Fish',kg,size:sizes[size],price});
 if(f.r>=6&&typeof pushCaughtChat==='function')pushCaughtChat(profile,{name:f.name,r:f.r,size:sizes[size],kg});
 const rec=state.journal[f.name]??={n:0,max:0};rec.n++;rec.max=Math.max(rec.max,kg);
 const ready=!special&&attempt.name!=='Laut Dalam'&&!attempt.prize.boss&&pityUpdate('fish',f.r);
 addCount('catch');if(f.r>=2){recordLabel(f.name,f.r);addCount('rareFish');}if(f.r>=3)addCount('epicFish');if(f.r>=5)addCount('mythicFish');if(kg>=2)record('Ikan Besar');
 if((500+elapsed*3.3)%1440>=1140||(500+elapsed*3.3)%1440<=330)record('Tangkapan Malam');if(perfect)record('Perfect');record(`pulau:${attempt.island||0}:ikan`);
 if(attempt.island!==undefined&&!inCave)addRep(attempt.island,1);
 if(attempt.cave||inCave){addCount('caveFishCaught');if(caveInfo.island)state.caves[caveInfo.island]??={unlocked:true,fishCaught:0,bossDefeated:false};if(state.caves[caveInfo.island])state.caves[caveInfo.island].fishCaught++;}
 if(f.event)addCount('eventFishCaught');
 if(attempt.prize.boss){const bid=attempt.prize.island;state.bosses[bid].fish.alive=false;state.bosses[bid].fish.lastKilled=nowMs();state.bosses[bid].fish.nextSpawn=nowMs()+10*60*1000;addRep(bid,30);toast(`Boss ${f.name} ditaklukkan! +30 reputasi ${islandNames[bid].slice(6)}`);spawnBossVisuals();}
 gain('f',Math.ceil(f.xp*(1+xpBonus/100)*(perfect?1.2:1)));
 if(inCave&&caveInfo.bossAlive)caveBossHit();
 const fb=firstBonus('Fish',f.name,price);
 hud();save();expression(f.r>=4?'terkejut':'senang');
 toast(`${boosted?'Pity! \u00b7 ':perfect?'Perfect! \u00b7 ':''}+1 ${f.name} \u00b7 ${tiers[f.r]} \u00b7 ${kg.toFixed(2)} kg${ready?' \u00b7 Pity aktif!':''}`);
 readVicinity();updateHint();
 if(panel.open&&menu==='journal')renderPanel();
}
function prepareRock(node){if(!node.ore)node.ore=weighted(node.practice?minerals.filter(v=>['Stone','Clay','Sand','Copper'].includes(v.name)):node.pool);node.hp=node.full=node.boss?22:(node.practice?3:node.min+Math.floor(Math.random()*(node.max-node.min+1)));node.gem.material=mat(node.ore.tint);}
function finishMine(node,result,stats){
 const i=node.area.island,power=state.m.level*.014+stats.luck*.0018+(state.pet?.09:0)+weatherPower();
 let {rank,boosted}=pityRoll('mine',node.ore.r,power,rankRoll);
 if(node.boss){rank=Math.max(rank,3);boosted=!!boosted;}
 const regional=node.pool.filter(v=>v.r===rank),global=minerals.filter(v=>v.r===rank);
 let it=rank===node.ore.r?node.ore:weighted(regional.length&&Math.random()<.8?regional:global);if(!it)it=node.ore;
 const qty=1+Math.floor(Math.random()*3),ready=pityUpdate('mine',it.r);
 const totalPrice=Math.ceil(it.base*(result===2?1.25:1)*(node.boss?2:1));
 put({...it,kind:'Minerals',price:totalPrice},qty);
 if(it.r>=6&&typeof pushCaughtChat==='function')pushCaughtChat(profile,{name:it.name,r:it.r,size:'-',kg:qty});
 addCount('mine');if(it.name==='Copper')addCount('copper',qty);state.oreBook[it.name]=(state.oreBook[it.name]||0)+qty;record(it.name,qty);record(`pulau:${i}:tambang`);
 if(it.r>=2)addCount('rareMine',qty);if(it.r>=3)addCount('epicMine',qty);if(it.r>=7)record('divineMine',qty);
 addRep(i,node.boss?30:2);
 if(it.r>=7)addCount('divineMine',qty);
 if(node.boss){const b=state.bosses[i];if(b&&b.rock){b.rock.alive=false;b.rock.lastKilled=nowMs();b.rock.nextSpawn=nowMs()+15*60*1000;}toast(`Boss ${node.name} dihancurkan!`);node.boss=false;node.g.visible=false;node.ready=1e9;const bi=bossRockNodes.indexOf(node);if(bi>=0)bossRockNodes.splice(bi,1);const ni=nodes.indexOf(node);if(ni>=0)nodes.splice(ni,1);}
 else if(stats.special==='owner')prepareRock(node);else{node.ready=elapsed+3+Math.random()*2;node.g.visible=false;node.g.scale.setScalar(1);}
 gain('m',Math.ceil(it.xp*qty*(result===2?1.25:1)));
 const fb=firstBonus('Minerals',it.name,totalPrice*qty);
 expectEndgame(it);
 save();hud();expression(it.r>=4?'terkejut':'senang');
 toast(`${boosted?'Pity! \u00b7 ':it.r>=4?'TEMUAN LANGKA! \u00b7 ':result===2?'Perfect! \u00b7 ':''}+${qty} ${it.name} \u00b7 ${tiers[it.r]}${ready?' \u00b7 Pity tambang aktif!':''}`);
 readVicinity();updateHint();
}
function expectEndgame(it){if(it.r===5&&(state.oreBook[it.name]||0)>0)checkEndgame();}
function strike(result){
 const {node,stats}=mini;mini=null;hitAt=elapsed;
 if(!result){expression('marah');toast('Miss \u00b7 pukulan meleset.');return;}
 tone('hit');sfx('mine');mineSwing=elapsed;node.hp-=stats.strength+(result===2?1:0);if(result===2)record('Perfect');
 const particle=stats.special==='streamer'?'#00f5ff':stats.special==='owner'?'#ffd700':node.ore.tint;
 for(const p of grains){p.life=.3+Math.random()*.38;p.dx=(Math.random()-.5)*4;p.dy=1.2+Math.random()*3;p.dz=(Math.random()-.5)*4;p.o.material=mat(particle,!!stats.special);p.o.position.set(node.x,1.05,node.z);p.o.visible=true;}
 if(node.hp<=0){sfx('rockbreak');finishMine(node,result,stats);}
 else{save();toast(`${result===2?'Perfect':'Good'} \u00b7 Batu ${Math.max(0,node.hp)}/${node.full} HP`);}
 readVicinity();updateHint();
}
function startStrike(node){
 const [tier,lv]=miningReq(node),i=node.area.island,stats=gear('pick');
 if(state.m.level<lv){toast(`Tambang di pulau ini butuh Lv. Tambang ${lv}.`);return;}
 if(node.boss&&repLevel(i)<8){toast(`Boss batu butuh reputasi ${islandNames[i].slice(6)} level 8.`);return;}
 if(elapsed-hitAt<.6/(1+stats.speed/100)||stats.special!=='owner'&&!spend(3))return;
 expression('fokus');face=heading(node.x-pos.x,node.z-pos.z);
 mini={type:'mine',node,start:elapsed,needle:0,center:.4+Math.random()*.2,width:Math.max(.1,.24-(node.ore.r||0)*.013),stats,dur:node.boss?11:8};
 if(stats.special)strike(2);
}
function miningReq(node){if(node.practice)return [0,1];const isl=node.area&&typeof node.area.island==='number'?node.area.island:0;const lv=isl===0?1:Math.max(1,islandLevels[isl]||1);return [0,lv];}

/* ---- tap minigame ---- */
const tapField=$('tapField'),tapButton=$('fishTap'),tapCount=6;
function tapPosition(random=Math.random,prior=null){const next={x:20+random()*60,y:36+random()*35};if(prior&&Math.hypot(next.x-prior.x,next.y-prior.y)<21)return {x:prior.x<50?77:23,y:prior.y<53?69:38};return next;}
function nextTap(a,total=tapCount){a.target=tapPosition(Math.random,a.target);tapButton.style.left=a.target.x+'%';tapButton.style.top=a.target.y+'%';tapButton.textContent=String(a.hits+1);tapButton.setAttribute('aria-label',`Ketuk lingkaran ${a.hits+1} dari ${total}`);}
function confirmTap(){const a=mini;if(a?.type!=='fish'||panel.open)return;if(elapsed>=a.end){finishFish(false);return;}a.hits++;if(a.hits>=a.total){finishFish(true,elapsed-a.start<=(a.end-a.start)*.58);return;}nextTap(a,a.total);}
tapButton.addEventListener('click',confirmTap);
function minigame(){
 const a=mini,tapping=a?.type==='fish';$('mini').hidden=!a;tapField.hidden=!tapping;$('miniTrack').hidden=tapping;$('tapMeter').hidden=!tapping;if(!a)return;
 const t=elapsed-a.start;
 if(tapping){if(elapsed>=a.end){finishFish(false);return;}
  $('miniTitle').textContent=a.boss?'Boss! Tarik ikan':(a.cave?'Tarik ikan gua':'Tarik ikan \u00b7 ketuk 1-6');$('tapTime').style.width=100*clamp((a.end-elapsed)/(a.end-a.start),0,1)+'%';
  const text=`${a.hits}/${a.total} \u00b7 ${Math.ceil(a.end-elapsed)} dtk`;if($('miniText').textContent!==text)$('miniText').textContent=text;return;}
 const center=a.center,width=a.width;let needle=(t*(.57+(a.node.ore?.r||0)*.055+a.stats.speed*.003))%2;needle=needle>1?2-needle:needle;a.good=Math.abs(center-needle)<=width/2;a.perfect=Math.abs(center-needle)<=width/5;
 if(t>=a.dur){strike(0);return;}
 $('miniTitle').textContent=a.node.boss?'Boss Batu!':'Minigame Menambang';$('miniText').textContent=`${a.perfect?'Perfect':a.good?'Good':'Bidik zona'} \u00b7 ${Math.max(0,Math.ceil(a.dur-t))} dtk`;
 $('miniGood').style.left=(center-width/2)*100+'%';$('miniGood').style.width=width*100+'%';$('miniPerfect').style.left=(center-width/5)*100+'%';$('miniPerfect').style.width=width*40+'%';$('miniNeedle').style.left=needle*100+'%';
}

/* ---- vicinity ---- */
function readVicinity(){
 near=null;nearestRock=null;fishSpot=null;bossNear=null;tunnelObj=null;
 if(inCave){for(const n of caveRocks)if(!n.ready&&dist(n.x,n.z)<2.05&&(!nearestRock||dist(n.x,n.z)<dist(nearestRock.x,nearestRock.z)))nearestRock=n;
  if(dist(0,5.6)<2.1)tunnelObj={exit:true};
  if(dist(0,-2)<6.2)fishSpot={x:0,z:-7.4,name:'Kolam Gua '+islandNames[inCave].slice(6),need:0,island:inCave,cave:true};
  if(caveInfo.bossAlive&&dist(0,-4)<6.4)fishSpot&&(fishSpot.boss=true);
  return;}
 if(onBoat){fishSpot={x:pos.x-Math.sin(face)*4.5,z:pos.z-Math.cos(face)*4.5,name:pos.z<-150?'Laut Dalam':'Laut Nusantara',need:pos.z<-150?5:1,island:land.find(l=>l.id&&islandOpen(l)&&ell(pos.x,pos.z,l)<1.8)?.id||0};
  if(ground(fishSpot.x,fishSpot.z)!==null){fishSpot.x=pos.x+Math.sin(face)*4.5;fishSpot.z=pos.z+Math.cos(face)*4.5;}
  if(ground(fishSpot.x,fishSpot.z)!==null)fishSpot=null;
  for(let i=0;i<12;i++){const b=state.bosses?.[i]?.fish;if(b?.alive&&bossFishMeshes[i]&&Math.hypot(pos.x-bossFishMeshes[i].g.position.x,pos.z-bossFishMeshes[i].g.position.z)<9){bossNear={i};break;}}
  return;}
 for(const npc of npcs)if(dist(npc.x,npc.z)<1.95&&(!near||dist(npc.x,npc.z)<dist(near.x,near.z)))near=npc;
 for(const node of nodes)if(!node.ready&&dist(node.x,node.z)<2.05&&(!nearestRock||dist(node.x,node.z)<dist(nearestRock.x,nearestRock.z)))nearestRock=node;
 for(const c of caveEntrances)if(dist(c.x,c.z)<2.4)tunnelObj={cave:c.island};
 fishSpot=beachTarget();
}
function beachTarget(){
 const d=dockAt(pos.x,pos.z);if(d&&(d.id||pos.z<-22.4))return {x:d.id?d.x:pos.x*.55,z:d.id?d.z+d.rz+4:-35.5,name:d.id?'Dermaga '+d.name.slice(6):'Dermaga Kelapa',need:d.req,island:d.id};
 const l=islandAt(pos.x,pos.z);if(!l||ell(pos.x,pos.z,l)<.79)return null;
 const dx=pos.x-l.x,dz=pos.z-l.z,n=Math.hypot(dx,dz)||1;
 return {x:pos.x+dx/n*7,z:pos.z+dz/n*7,name:'Pantai '+l.name.slice(6),need:l.req,island:l.id};
}

/* ---- hint ---- */
function updateHint(){
 const targetIsland=land[state.waypoint]||land[0],dx=targetIsland.x-pos.x,dz=targetIsland.z-pos.z,distance=Math.round(Math.hypot(dx,dz)),direction=['S','SE','E','NE','N','NW','W','SW'][(Math.round(Math.atan2(dx,dz)/(Math.PI/4))+8)%8];
 $('waypoint').textContent=`${direction} ${targetIsland.name.slice(6)} \u00b7 ${distance} m`;
 let text,sub;const hot=fishing?.phase==='bite'||!!mini?.perfect;
 if(mini){text=mini.type==='fish'?'Ketuk lingkaran':'Pukul sekarang';sub=mini.type==='fish'?'Ketuk lingkaran 1 sampai 6':'E atau sentuh tombol pada zona tengah';}
 else if(fishing){text=hot?'Tarik sekarang!':fishing.phase==='fly'?'Melempar kail...':'Menunggu sambaran...';sub=hot?'Tekan E atau sentuh sebelum ikan lepas':'Tarik ketika indikator berubah kuning';}
 else if(near){text=`Bicara \u00b7 ${near.name}`;sub=near.role==='nelayan'?'Tips memancing':near.role==='quest'?'Misi kampung':'Layanan kampung';}
 else if(tunnelObj&&tunnelObj.cave){text=`Masuk gua \u00b7 ${islandNames[tunnelObj.cave].slice(6)}`;sub=`Butuh Lv. ${islandLevels[tunnelObj.cave]+6} \u00b7 dapatkan ikan gua eksklusif`;}
 else if(tunnelObj&&tunnelObj.exit){text='Keluar gua';sub='Kembali ke permukaan';}
 else if(!inCave&&dist(-5,-4.1)<2.15&&!onBoat){text='Buka akuarium';sub='Pamerkan hasil tangkapan';}
 else if(nearestRock){const [tier,lv]=miningReq(nearestRock);text=`Bidik pukulan \u00b7 ${nearestRock.boss?nearestRock.name:nearestRock.practice?'Batu Latihan':inCave?'Batu Gua':nearestRock.name}`;sub=`HP ${nearestRock.hp}/${nearestRock.full}${state.m.level<lv?` \u00b7 Butuh Lv. Tambang ${lv}`:''}`;}
 else if(fishSpot){text='Lempar kail';sub=(onBoat?'B untuk turun dekat tepian':inCave?'Mancing di kolam gua':dist(boat.position.x,boat.position.z)<4.1?'B untuk naik perahu':`Pancing di ${fishSpot.name}`)+(bossNear?' \u00b7 Boss ikan di dekatmu!':'');}
 else{text='Lihat arah';sub=touch?'Geser dunia untuk kamera \u00b7 cari tepian air':'WASD \u00b7 Shift lari \u00b7 Spasi lompat \u00b7 seret kamera';}
 $('hint').textContent=text;$('hintSub').textContent=sub;$('action').classList.toggle('hot',hot);
 const l=dockAt(pos.x,pos.z)||islandAt(pos.x,pos.z);$('place').textContent=inCave?`Gua ${islandNames[inCave].slice(6)}`:onBoat?(pos.z<-150&&Math.abs(pos.x)<30?'Laut Dalam':'Laut Nusantara'):`${l?.name||'Pulau Kelapa'} \u00b7 ${dock(pos.x,pos.z)?'Dermaga':l?.id?'Pesisir':pos.z<-1?'Pantai':'Kampung'}`;
}

/* ---- boat ---- */
function toggleBoat(){
 if(panel.open||inCave)return;if(fishing||mini){toast('Selesaikan memancing sebelum berpindah.');return;}
 if(onBoat){
  let shore=null;for(let i=0;i<16&&!shore;i++){const a=i*Math.PI/8,x=pos.x+Math.cos(a)*2.5,z=pos.z+Math.sin(a)*2.5,y=ground(x,z);if(y!==null&&!blocked(x,z))shore={x,y,z,l:dockAt(x,z)||islandAt(x,z)};}
  if(!shore){toast('Dekati dermaga atau pantai untuk turun.');return;}
  if(!islandOpen(shore.l)){toast(`${shore.l.name} memerlukan level ${shore.l.req}.`);return;}
  onBoat=false;pos.set(shore.x,shore.y,shore.z);const id=shore.l?.id||0;if(!state.unlocked.includes(id))state.unlocked.push(id);state.visits[id]=(state.visits[id]||0)+1;questBump('islandVisit');checkTitles();checkAchievements();save();toast(`Tiba di ${shore.l?.name||'Pulau Kelapa'}.`);addRep(id,1);
 }else{
  if(dist(boat.position.x,boat.position.z)>4.1){toast('Dekati perahu untuk naik.');return;}
  if(!state.boat){toast('Beli perahu dari Mbak Rani di kampung.');return;}
  onBoat=true;face=boat.rotation.y;pos.set(boat.position.x,.42,boat.position.z);toast('Perahu siap. Gunakan kontrol gerak untuk berlayar.');
 }
 readVicinity();updateHint();
}
function spend(n){if(state.energy<n){toast('Energi kurang. Tunggu pulih atau pakai bekal.');return false;}state.energy-=n;hud();save();return true;}
function blocked(x,z,boatMode=false){const margin=boatMode?.38:.22;return solids.some(o=>Math.abs(x-o.x)<o.wx+margin&&Math.abs(z-o.z)<o.wz+margin)||(boatMode?false:npcs.some(n=>Math.hypot(x-n.x,z-n.z)<.48)||nodes.some(n=>!n.ready&&Math.hypot(x-n.x,z-n.z)<.72));}
const dist=(x,z)=>Math.hypot(pos.x-x,pos.z-z);

/* ---- action ---- */
function action(){
 if(panel.open)return;
 if(mini){if(mini.type==='mine')strike(mini.perfect?2:mini.good?1:0);return;}
 if(fishing){if(fishing.phase==='bite'){fishing.prize=chooseFish(fishing);const {f,size}=fishing.prize,stats=fishing.stats;
   if(stats.special){finishFish(true,true);return;}
   const total=f.boss?9:(inCave?7:tapCount),dur=clamp(8.5-f.r*.22-size*.19+stats.strength*.085+stats.speed*.034*weatherFactor(),5,15);
   mini={type:'fish',start:elapsed,end:elapsed+dur,hits:0,total,boss:!!f.boss,cave:!!f.cave||!!inCave};nextTap(mini,total);expression('fokus');}
  else if(fishing.phase==='wait')toast('Belum menyambar; tunggu indikator kuning.');return;}
 readVicinity();
 if(inCave){
  if(tunnelObj?.exit){leaveCave();return;}
  if(nearestRock){startStrike(nearestRock);return;}
  if(fishSpot){startFishing();return;}
  toast('Gua gelap. Cari kolam atau batu tambang.');return;
 }
 if(near){say(`${near.name}: ${near.dialog}`);expression('senang');if(near.role==='quest')openMenu('quest');else if(near.role==='market')openMenu('market');else if(shopAccess())openMenu('shop');else openMenu('contracts');return;}
 if(tunnelObj?.cave){enterCave(tunnelObj.cave);return;}
 if(!onBoat&&dist(-5,-4.1)<2.15){openMenu('aquarium');return;}
 if(nearestRock){startStrike(nearestRock);return;}
 if(!fishSpot){toast(`${$('place').textContent} \u00b7 Cari tepian air, warga, atau batu tambang.`);return;}
 startFishing();
}
function startFishing(){
 if(state.f.level<fishSpot.need){toast(`Spot ini terbuka pada level memancing ${fishSpot.need}.`);return;}
 const stats=gear('rod');if(stats.special!=='owner'&&!spend(5))return;tone('cast');
 const flight=.5,wait=2.0,bite=1.2;
 fishing={...fishSpot,stats,start:elapsed,flight,biteAt:elapsed+flight+wait,end:elapsed+flight+wait+bite,phase:'fly',fromX:pos.x,fromZ:pos.z,fromY:pos.y};
 face=heading(fishSpot.x-pos.x,fishSpot.z-pos.z);
 updateHint();
}

/* ---- caves ---- */
const fade=$('fade');
function fadeTo(fn){fade.hidden=false;fade.style.transition='none';fade.style.opacity='0';requestAnimationFrame(()=>{fade.style.transition='opacity .5s';fade.style.opacity='1';setTimeout(()=>{fn();setTimeout(()=>{fade.style.opacity='0';setTimeout(()=>fade.hidden=true,520);},80);},520);});}
function enterCave(island){
 if(state.f.level<islandLevels[island]+6&&state.m.level<islandLevels[island]+6){toast(`Gua ${islandNames[island].slice(6)} butuh level ${islandLevels[island]+6}.`);return;}
 state.caves[island]??={unlocked:true,fishCaught:0,bossDefeated:false};state.caves[island].unlocked=true;
 fadeTo(()=>{inCave=island;caveInfo.island=island;state.visits['gua:'+island]=(state.visits['gua:'+island]||0)+1;
  for(const r of caveRocks){r.ready=0;r.hp=r.full=6;r.g.visible=true;r.ore={name:['Quartz','Crystal','Opal'][island%3],r:Math.min(5,2+Math.floor(island/3)),xp:26+island*3,base:40+island*12,tint:colors[Math.min(5,1+island%4)]};r.gem.material=mat(r.ore.tint);r.area={island};}
  game.scene.remove(player);caveScene.add(player);checkCaveBoss(island);pos.set(0,.7,2.4);face=Math.PI;fishing=null;mini=null;hud();toast(`Masuk Gua ${islandNames[island].slice(6)}`);readVicinity();updateHint();});
}
function leaveCave(){
 const isl=inCave;fadeTo(()=>{inCave=null;caveScene.remove(player);game.scene.add(player);const c=caveEntrances.find(c=>c.island===isl);pos.set(c.x+.8,ground(c.x+.8,c.z)??.66,c.z+2.2);caveInfo.island=0;fishing=null;mini=null;hud();toast('Kembali ke permukaan');readVicinity();updateHint();});
}
function checkCaveBoss(island){
 state.caveBoss??={};const cb=state.caveBoss[island]??={nextAt:0,bossDefeated:false,hp:3};
 if(caveBossMesh){caveScene.remove(caveBossMesh);caveBossMesh=null;}
 const ready=!cb.bossDefeated?nowMs()>=cb.nextAt:nowMs()>=cb.nextAt;
 caveInfo.bossAlive=ready&&cb.hp>0;
 if(caveInfo.bossAlive){const g=new T.Group();g.position.set(0,.5,-4.6);const body=new T.Mesh(new T.SphereGeometry(1.1,10,7),mat(colors[4],true));body.scale.set(1.9,1.1,.9);g.add(body);const eye=new T.Mesh(new T.SphereGeometry(.15,6,4),mat('#111'));eye.position.set(.9,.2,-.55);g.add(eye);caveScene.add(g);caveBossMesh=g;caveInfo.bossHp=cb.hp;toast('Boss gua muncul di kolam!');}
}
function caveBossHit(){const isl=inCave;if(!isl)return;const cb=state.caveBoss[isl];if(!cb||cb.hp<=0)return;
 cb.hp=Math.max(0,cb.hp-1);caveInfo.bossHp=cb.hp;
 if(cb.hp<=0){cb.bossDefeated=true;cb.nextAt=nowMs()+20*60*1000;cb.hp=3;caveInfo.bossAlive=false;if(caveBossMesh){caveScene.remove(caveBossMesh);caveBossMesh=null;}
  const drop=minerals.filter(m=>m.r===3)[isl%minerals.filter(m=>m.r===3).length];put({...drop,kind:'Minerals',price:drop.base*2},1);state.oreBook[drop.name]=(state.oreBook[drop.name]||0)+1;
  const fishDrop={...caveFish[3],name:'Ikan Gua Raksasa',kind:'Fish',kg:8.2,size:sizes[3],price:1200};put(fishDrop,1);state.journal[fishDrop.name]??={n:0,max:8.2};state.journal[fishDrop.name].n++;state.journal[fishDrop.name].max=8.2;
  addMoney(1500);tone('fanfare');toast(`Boss gua dikalahkan! +1 ${drop.name}, Ikan Gua Raksasa, Rp 1.500`);}
 save();hud();}

/* ---- input ---- */
const motionKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space','KeyE','KeyB','ArrowLeft','ArrowRight']);
const keys=new Set(),joystick=$('joystick');let joyId=null,jx=0,jz=0,camId=null,oldX=0,oldY=0;
const touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;
$('app').classList.toggle('touch',touch);if(touch)$('action').querySelector('kbd').textContent='A';
function inputReset(){keys.clear();jx=jz=0;joyId=camId=null;setNub(0,0);hideJoy();clearTapTarget();}
window.addEventListener('blur',inputReset);panel.addEventListener('close',inputReset);
window.addEventListener('keydown',e=>{if(!motionKeys.has(e.code)||panel.open||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();keys.add(e.code);
 if(!e.repeat){if(e.code==='KeyE')action();if(e.code==='KeyB')toggleBoat();if(e.code==='Space'){if(mini?.type==='mine'||(!mini&&!fishing&&nearestRock&&!near))action();else jump();}}});
window.addEventListener('keyup',e=>keys.delete(e.code));
function inMoveZone(cx,cy){
 const r=world.getBoundingClientRect();
 return cx<r.left+r.width*0.5&&cy>r.top+r.height*0.35;
}
canvas.addEventListener('pointerdown',e=>{if(panel.open||camId!==null||e.button!==0)return;if(controlMode()==='dynamic'&&inMoveZone(e.clientX,e.clientY))return;camId=e.pointerId;oldX=e.clientX;oldY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(e.pointerId!==camId)return;yaw-=(e.clientX-oldX)*.006;pitch=clamp(pitch+(e.clientY-oldY)*.004,.13,.8);oldX=e.clientX;oldY=e.clientY;});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{if(e.pointerId===camId)camId=null;});
/* ---- control modes: dynamic (default) | classic | tap ---- */
let joyOrigin=null,tapTarget=null,tapMarker=null,tapDown=null;
function controlMode(){return (state.controls&&state.controls.mode)||'dynamic';}
function setNub(dx,dz){const nub=$('nub');if(nub)nub.style.transform='translate('+(dx*33)+'px,'+(dz*33)+'px)';}
function showJoy(x,y){
 const j=joystick,wr=world.getBoundingClientRect();
 j.style.left=(x-wr.left-50)+'px';j.style.bottom=(wr.bottom-y-50)+'px';j.classList.add('active');
}
function hideJoy(){
 const j=joystick;j.classList.remove('active');j.style.left='';j.style.bottom='';setNub(0,0);
}
function stickTo(e){
 let x,z;
 if(controlMode()==='dynamic'&&joyOrigin){x=e.clientX-joyOrigin.x;z=e.clientY-joyOrigin.y;}
 else{const r=joystick.getBoundingClientRect();x=e.clientX-(r.left+r.width/2);z=e.clientY-(r.top+r.height/2);}
 const n=Math.max(33,Math.hypot(x,z));jx=clamp(x/n,-1,1);jz=clamp(z/n,-1,1);setNub(jx,jz);
}
/* classic joystick on the element itself */
joystick.addEventListener('pointerdown',e=>{
 if(controlMode()!=='classic'||joyId!==null||panel.open)return;
 joyId=e.pointerId;try{joystick.setPointerCapture(joyId);}catch(err){}
 stickTo(e);
});
joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyId)stickTo(e);});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(ev,e=>{
 if(e.pointerId===joyId){joyId=null;jx=jz=0;setNub(0,0);}
});
/* dynamic joystick: touch/click in the lower-left movement zone spawns a stick under the finger */
world.addEventListener('pointerdown',e=>{
 if(controlMode()!=='dynamic'||joyId!==null||panel.open)return;
 if(e.target&&e.target.closest&&e.target.closest('button,canvas#minimap,dialog'))return;
 if(!inMoveZone(e.clientX,e.clientY))return;
 joyId=e.pointerId;joyOrigin={x:e.clientX,y:e.clientY};
 showJoy(e.clientX,e.clientY);try{world.setPointerCapture(joyId);}catch(err){}
 jx=jz=0;setNub(0,0);
},true);
world.addEventListener('pointermove',e=>{if(joyId!==null&&controlMode()==='dynamic'&&e.pointerId===joyId)stickTo(e);});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])world.addEventListener(ev,e=>{
 if(e.pointerId===joyId&&controlMode()==='dynamic'){joyId=null;joyOrigin=null;jx=jz=0;hideJoy();}
});
/* tap-to-move */
function screenToGround(cx,cy){
 const rect=world.getBoundingClientRect();
 const nx=((cx-rect.left)/rect.width)*2-1,ny=-((cy-rect.top)/rect.height)*2+1;
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(nx,ny),camera);
 const dir=ray.ray.direction,o=ray.ray.origin;
 if(Math.abs(dir.y)<1e-4)return null;
 const t=(0.66-o.y)/dir.y;if(t<0)return null;
 return {x:o.x+dir.x*t,z:o.z+dir.z*t};
}
function setTapMarker(x,z){
 if(!tapMarker){
  tapMarker=new T.Group();
  const ring=new T.Mesh(new T.RingGeometry(.5,.68,24),new T.MeshBasicMaterial({color:0xffcf59,side:T.DoubleSide,transparent:true,opacity:.85}));
  ring.rotation.x=-Math.PI/2;tapMarker.add(ring);
  const dot=new T.Mesh(new T.CircleGeometry(.16,12),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9}));
  dot.rotation.x=-Math.PI/2;dot.position.y=.01;tapMarker.add(dot);
  tapMarker.userData.at=elapsed;scene.add(tapMarker);
 }
 tapMarker.position.set(x,.72,z);tapMarker.userData.at=elapsed;tapMarker.visible=true;
}
canvas.addEventListener('pointerdown',e=>{if(controlMode()==='tap'&&!panel.open&&e.button===0)tapDown={x:e.clientX,y:e.clientY};});
canvas.addEventListener('pointerup',e=>{
 if(controlMode()!=='tap'||!tapDown||panel.open)return;
 const moved=Math.hypot(e.clientX-tapDown.x,e.clientY-tapDown.y);tapDown=null;
 if(moved>9)return;
 const p=screenToGround(e.clientX,e.clientY);
 if(p){tapTarget={x:p.x,z:p.z};setTapMarker(p.x,p.z);}
});
function clearTapTarget(){tapTarget=null;if(tapMarker)tapMarker.visible=false;if(controlMode()==='tap'){jx=0;jz=0;}}
function jump(){if(!panel.open&&!onBoat&&!inCave&&!fishing&&!mini&&jumping===0)velY=5.2;}
$('action').onclick=action;$('touchAct').onclick=action;$('touchJump').onclick=jump;$('touchBoat').onclick=toggleBoat;

/* ---- audio: BGM + SFX ---- */
let bgmNodes=null,bgmTimer=null,bgmOn=false;
function audioState(){return state.audio||(state.audio={bgm:true,sfx:true});}
function sfxOn(){return audioState().sfx!==false;}
function ensureAudio(){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;if(!audio)audio=new AC();if(audio.state==='suspended')audio.resume().catch(function(){});return audio;}catch(e){return null;}}
function startBgm(){
 const ac=ensureAudio();if(!ac||!audioState().bgm||bgmOn)return;
 try{
  const master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
  master.gain.linearRampToValueAtTime(.14,ac.currentTime+2.0);
  const chord=[220,277.18,329.63,440];
  const pairs=chord.map(function(freq,i){
   const o=ac.createOscillator();o.type=i%2?'sine':'triangle';o.frequency.value=freq;
   const g=ac.createGain();g.gain.value=.12/(i+1);
   o.connect(g);g.connect(master);o.start();return {o:o,g:g};
  });
  bgmNodes={master:master,osc:pairs};bgmOn=true;
  let step=0;const roots=[220,261.63,293.66,329.63];
  bgmTimer=setInterval(function(){
   if(!bgmOn||!audioState().bgm)return;
   const ac2=audio;if(!ac2)return;
   step=(step+1)%roots.length;
   bgmNodes.osc.forEach(function(pair,i){
    try{pair.o.frequency.linearRampToValueAtTime(roots[step]*(i===0?1:(i===1?1.25:1.5)),ac2.currentTime+1.5);}catch(e){}
   });
  },8000);
 }catch(e){}
}
function stopBgm(){
 if(bgmTimer){clearInterval(bgmTimer);bgmTimer=null;}
 if(bgmNodes){try{bgmNodes.osc.forEach(function(p){try{p.o.stop();}catch(e){}});}catch(e){}bgmNodes=null;}
 bgmOn=false;
}
function applyAudio(){if(audioState().bgm)startBgm();else stopBgm();}
window.addEventListener('pointerdown',function once(){if(audioState().bgm)startBgm();window.removeEventListener('pointerdown',once);},{once:true});
window.addEventListener('keydown',function onceK(){if(audioState().bgm)startBgm();window.removeEventListener('keydown',onceK);},{once:true});
function applyControlMode(){
 const app=$('app'),mode=controlMode();
 if(app){app.classList.remove('ctl-dynamic','ctl-classic','ctl-tap');app.classList.add('ctl-'+mode);}
 clearTapTarget();joyId=null;joyOrigin=null;jx=jz=0;hideJoy();
}
applyControlMode();applyAudio();
window.applyControlMode=applyControlMode;window.applyAudio=applyAudio;window.sfxOn=sfxOn;window.sfx=sfx;

/* ---- SFX for events / actions ---- */
function sfx(kind){
 if(!sfxOn())return;
 try{const ac=ensureAudio();if(!ac)return;
  const map={event:[660,990],mine:[180,90],rockbreak:[120,60],fish:[520,880],pickup:[700,1100],shop:[440,660],ui:[520,520],eventWin:[523,1046],respawn:[300,600]};
  const pair=map[kind]||[440,440];
  const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
  o.type=kind==='event'||kind==='eventWin'?'triangle':'square';
  o.frequency.setValueAtTime(pair[0],t);o.frequency.exponentialRampToValueAtTime(pair[1],t+.18);
  g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);
  o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.26);
 }catch(e){}
}
window.addEventListener('click',function(e){const b=e.target&&e.target.closest?e.target.closest('button'):null;if(b)sfx('ui');},true);

/* ---- movement ---- */
function canWalk(x,z){
 if(inCave){return Math.hypot(x,z+.6)<14.4&&Math.hypot(x,z+.2)>2.2;}
 return Math.abs(x)<140&&z>-155&&z<60&&(!onBoat||state.ship||(z>=-150&&Math.abs(x)<=140))&&!blocked(x,z,onBoat)&&(onBoat?ground(x,z)===null:ground(x,z)!==null&&(dist(boat.position.x,boat.position.z)>1||Math.hypot(x-boat.position.x,z-boat.position.z)>.85));
}
function move(dt){
 if(panel.open)return;
 if(inCave&&inCave!==0&&state.caves[inCave]&&caveBossMesh&&caveInfo.bossAlive){caveBossMesh.position.y=.5+Math.sin(elapsed*2)*.15;caveBossMesh.position.x=Math.sin(elapsed*.8)*2.4;}
 yaw+=((keys.has('ArrowLeft')?1:0)-(keys.has('ArrowRight')?1:0))*dt*1.5;
 if(tapTarget&&controlMode()==='tap'&&!fishing&&!mini&&!onBoat&&!inCave){
  const ddx=tapTarget.x-pos.x,ddz=tapTarget.z-pos.z,dd=Math.hypot(ddx,ddz);
  if(dd<.35){clearTapTarget();jx=0;jz=0;}
  else{jx=ddx/dd;jz=ddz/dd;}
 }
 let x=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+jx,z=(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0)+jz;
 const rate=Math.min(1,Math.hypot(x,z));const sprint=keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(jx,jz)>.93;
 let stepping=0,dx=0,dz=0;
 if(rate>.085&&!fishing&&!mini){const n=Math.hypot(x,z);x/=n;z/=n;dx=x*Math.cos(yaw)+z*Math.sin(yaw);dz=-x*Math.sin(yaw)+z*Math.cos(yaw);face=heading(dx,dz);
  const speed=(onBoat?(state.ship?18:11):inCave?3.6:sprint?7:4.2)*rate*dt;
  const nx=pos.x+dx*speed,nz=pos.z+dz*speed;
  if(canWalk(nx,pos.z)){pos.x=nx;stepping=rate;}if(canWalk(pos.x,nz)){pos.z=nz;stepping=rate;}
  if(onBoat&&!inCave){boat.position.x=pos.x;boat.position.z=pos.z;boat.rotation.y=face;}
 }
 if(!onBoat&&!inCave&&(velY||jumping)){jumping+=velY*dt;velY-=11*dt;if(jumping<=0){jumping=0;velY=0;}}
 pos.y=inCave?.7:onBoat?boat.position.y+.25:(ground(pos.x,pos.z)??.64)+jumping;
 player.rotation.y=face;walk+=dt*(sprint?13:9)*stepping;
 const wave=!onBoat&&stepping?Math.sin(walk)*(sprint?.72:.48):0;
 limbs[0].rotation.x=jumping?.3:wave;limbs[2].rotation.x=jumping?-.43:-wave;limbs[1].rotation.x=-wave;limbs[3].rotation.x=wave;
}

/* ---- weather ---- */
const weatherCycle=['Cerah','Hujan','Cerah','Kabut','Cerah','Badai','Cerah','Cerah'];
let rainStarted=false;
function weatherAt(){if(inCave)return 'Cerah';return weatherCycle[Math.floor(elapsed/60)%weatherCycle.length];}

/* ---- minimap ---- */
const mm=$('minimap'),mctx=mm.getContext('2d');
function drawMinimap(){
 const size=mm.width,S=size/300,ox=size/2,oy=size*.44,X=x=>ox+x*S,Z=z=>oy+z*S;
 mctx.clearRect(0,0,size,size);mctx.fillStyle='rgba(10,40,55,.92)';mctx.beginPath();mctx.roundRect(0,0,size,size,12);mctx.fill();
 mctx.fillStyle='#124b63';mctx.beginPath();mctx.arc(X(0),Z(-160),9,0,7);mctx.fill();
 mctx.fillStyle='rgba(60,160,190,.35)';mctx.beginPath();mctx.arc(X(0),Z(-160),16,0,7);mctx.fill();
 for(const l of land){mctx.fillStyle=l.id===0?'#ffd66e':state.unlocked.includes(l.id)?'#67e0b6':'#5d7f8c';mctx.beginPath();mctx.arc(X(l.x),Z(l.z),l.id===0?5:4,0,7);mctx.fill();
  if(l.id===0||l.id===state.waypoint){mctx.fillStyle='#eaf6f8';mctx.font='700 8px system-ui';mctx.fillText(l.name.slice(6),X(l.x)+6,Z(l.z)+3);}}
 mctx.fillStyle='#f5d76e';for(const n of npcs){if(n.island&&!state.unlocked.includes(n.island))continue;mctx.fillRect(X(n.x)-1,Z(n.z)-1,2,2);}
 mctx.fillStyle='#b9c7cf';for(const n of nodes){if(n.ready)continue;const isl=n.area.island;if(isl&&!state.unlocked.includes(isl))continue;mctx.fillRect(X(n.x)-1,Z(n.z)-1,2,2);}
 for(let i=0;i<12;i++){const b=state.bosses?.[i];if(b?.fish.alive){mctx.fillStyle='#ff5a52';mctx.beginPath();mctx.arc(X(land[i].x+land[i].rx+17),Z(land[i].z+6),3.5,0,7);mctx.fill();}if(b?.rock.alive){mctx.fillStyle='#ff5a52';mctx.beginPath();mctx.arc(X(land[i].x+2.6),Z(land[i].z+2),3.5,0,7);mctx.fill();}}
 mctx.fillStyle='#111';for(const c of caveEntrances)mctx.fillRect(X(c.x)-1.5,Z(c.z)-1.5,3,3);
 if(activeEvent()){mctx.fillStyle='#c58bff';mctx.beginPath();mctx.arc(X(0),Z(0),4,0,7);mctx.fill();}
 mctx.fillStyle='#ff9d4d';mctx.beginPath();mctx.arc(X(boat.position.x),Z(boat.position.z),3,0,7);mctx.fill();
 // player triangle
 if(!inCave){mctx.save();mctx.translate(X(pos.x),Z(pos.z));mctx.rotate(-face);mctx.fillStyle='#6eff8f';mctx.beginPath();mctx.moveTo(0,-6);mctx.lineTo(4.5,4);mctx.lineTo(-4.5,4);mctx.closePath();mctx.fill();mctx.restore();}
 mctx.fillStyle='rgba(255,255,255,.65)';mctx.font='700 8px system-ui';mctx.fillText('Peta',8,size-7);
}
mm.addEventListener('click',()=>openMenu('islands'));

/* ---- animate ---- */
function animate(dt){
 weatherNow=weatherAt();
 const land2=land;
 // tank fish
 const entries=Object.values(state.aquarium||{}),signature=entries.map(it=>it.name+it.n).join('/');
 if(game.tankCount!==signature){game.tankCount=signature;const visible=entries.flatMap(it=>Array.from({length:it.n},()=>it));game.tankFish.forEach(({g,body},i)=>{g.visible=!!visible[i];if(g.visible)body.material=mat(colors[Math.min(10,visible[i].r)],true);});}
 game.tankFish.forEach(({g},i)=>{if(g.visible){const t=elapsed*(.61+(i%4)*.11)+i*2.1;g.position.set(Math.sin(t)*1.09,.55+(i%4)*.15+Math.sin(t*1.7)*.07,-.38+(i%3)*.31);g.rotation.y=Math.cos(t)<0?Math.PI:0;}});
 const wet=!inCave&&(weatherNow==='Hujan'||weatherNow==='Badai'),foggy=!inCave&&weatherNow==='Kabut';
 scene.fog.near=foggy?30:inCave?8:wet?70:120;scene.fog.far=foggy?120:inCave?30:wet?190:260;
 rain.forEach((o,i)=>{o.visible=wet&&gfxDetail>=1;if(o.visible)o.position.set(pos.x+(i*7.91)%22-11,8-(elapsed*9+i*.67)%8,pos.z+(i*5.3)%21-10);});
 const ev=activeEvent();
 if(ev&&game.lastEventKey!==ev.key){game.lastEventKey=ev.key;sfx('event');toast('['+ev.name.replace('Event ','')+'] '+ev.name+' aktif \u00b7 '+ev.desc);}
 if(!ev)game.lastEventKey='';
 snow.forEach((o,i)=>{const on=ev?.key==='natal'||ev?.key==='halloween';o.visible=on&&gfxDetail>=1;if(o.visible)o.position.set(pos.x+(i*3.7)%18-9,7-(elapsed*(ev.key==='natal'?1.1:2)+i*.5)%7,pos.z+(i*5.1)%18-9);});
 firework.forEach((o,i)=>{const on=ev?.key==='tahunbaru'&&gfxDetail>=1;o.visible=on;if(on){o.position.set(pos.x+Math.sin(elapsed*.6+i)*11,4+((elapsed*2.2+i)%7),pos.z+Math.cos(elapsed*.5+i)*11);}});
 game.pet.visible=state.pet&&!onBoat&&!inCave;if(game.pet.visible)game.pet.position.set(pos.x+.52+Math.sin(walk)*.07,pos.y-.04,pos.z+.42);
 boat.position.y=.13+Math.sin(elapsed*2.1)*.057;boat.rotation.z=Math.sin(elapsed*1.6)*(weatherNow==='Badai'?.115:.035);boat.scale.setScalar(state.ship?1.38:1);
 for(const [o,x,z,p] of game.waves){o.position.x=x+Math.sin(elapsed*.6+p)*.53;o.position.z=z+Math.cos(elapsed*.65+p)*.27;}
 for(const n of npcs){n.limbs[1].rotation.x=Math.sin(elapsed*2+n.x)*.13;n.marker.position.y=2.18+Math.sin(elapsed*2.2+n.z)*.16;playFace(n.g.userData.face,n.role==='mine'?'fokus':n.role==='quest'?'idle':'senang',n.index*.7);}
 playFace(player.userData.face,elapsed<expressUntil?express:mini?'fokus':'idle',0);
 for(const node of nodes)if(node.ready&&node.ready<1e8&&elapsed>=node.ready){node.ready=0;node.hp=node.full;node.g.visible=true;prepareRock(node);node.g.scale.setScalar(.01);node.popAt=elapsed;sfx('respawn');}
 for(const node of nodes)if(node.popAt&&node.g.visible){const pt=(elapsed-node.popAt)/.35;if(pt>=1){node.g.scale.setScalar(1);node.popAt=0;}else node.g.scale.setScalar(.01+.99*pt*(2-pt));}
 for(const node of caveRocks)if(node.ready&&elapsed>=node.ready){node.ready=0;node.hp=node.full;node.g.visible=true;}
 if(tapMarker&&tapMarker.visible){const age=elapsed-tapMarker.userData.at;tapMarker.rotation.y=age*2.2;tapMarker.scale.setScalar(1+Math.sin(age*7)*.12);if(age>6)tapMarker.visible=false;}
 for(const node of nodes)if(node.g&&node.g.visible===false&&node.popAt)node.popAt=0;
 for(const p of grains)if(p.life>0){p.life-=dt;p.dy-=8*dt;p.o.position.x+=p.dx*dt;p.o.position.y+=p.dy*dt;p.o.position.z+=p.dz*dt;p.o.visible=p.life>0;}
 if(fishing){
  const a=fishing,previous=a.phase;
  a.phase=mini?.type==='fish'?'reel':elapsed<a.start+a.flight?'fly':elapsed<a.biteAt?'wait':'bite';
  if(a.phase==='bite'&&previous!=='bite'){tone('bite');sfx('fish');if(a.stats.special){a.prize=chooseFish(a);finishFish(true,true);return;}}
  if(!mini&&elapsed>=a.end)finishFish(false);
  else{
   const t=clamp((elapsed-a.start)/a.flight,0,1),x=T.MathUtils.lerp(a.fromX,a.x,t),z=T.MathUtils.lerp(a.fromZ,a.z,t),dip=a.phase==='bite'?Math.sin(elapsed*18)*.1:Math.sin(elapsed*3)*.035,y=(inCave?.18:.16)+Math.sin(t*Math.PI)*1.89+dip;
   bobber.position.set(x,y,z);cap.position.set(x,y+.1,z);ripple.position.set(x,inCave?.13:-.021,z);const s=(a.phase==='bite'?1.8:1)+Math.sin(elapsed*5)*.24;ripple.scale.set(s,.025,s*.72);
   limbs[3].rotation.x=a.phase==='fly'?-1.5+t*.65:-1.02;
   if(a.phase==='reel'){limbs[3].rotation.x=-1.1+Math.sin(elapsed*12)*.16;ripple.scale.multiplyScalar(1.3);}
   bobber.visible=cap.visible=line.visible=!!fishing;
   if(!inCave){rodTip.set(0,0,-.9);rodModel.localToWorld(rodTip);const attr=lineGeometry.getAttribute('position');attr.setXYZ(0,rodTip.x,rodTip.y,rodTip.z);attr.setXYZ(1,x,y,z);attr.needsUpdate=true;}
  }
 } else {bobber.visible=cap.visible=line.visible=false;ripple.visible=false;}
 const mining=elapsed-mineSwing<.43;
 if(mining&&!inCave&&!fishing)limbs[3].rotation.x=-1.66*Math.sin(Math.PI*clamp((elapsed-mineSwing)/.43,0,1));
 if(pickModel)pickModel.visible=!fishing&&(mining||!!nearestRock);if(rodModel)rodModel.visible=!pickModel.visible;
 if(!fishing&&!mining&&!nearestRock)limbs[3].rotation.x-=.28;
 shadow.visible=!onBoat&&!inCave;shadow.position.set(pos.x,(ground(pos.x,pos.z)??.64)+.011,pos.z);
 // time of day (cave dark override)
 const minutes=(500+elapsed*3.3)%1440,hour=Math.floor(minutes/60),min=Math.floor(minutes%60),light=inCave?0:clamp((Math.sin((minutes/1440-.24)*2*Math.PI)+.17)*2,0,1);
 const sunset=inCave?0:clamp(1-Math.abs(minutes-1070)/115,0,1);
 game.nightObjects.visible=game.lamps.visible=!inCave&&light<.28;
 scene.background.copy(skyNight).lerp(skyDay,light).lerp(skySunset,sunset*.85);sun.color.setRGB(1,1-sunset*.23,1-sunset*.43);scene.fog.color.copy(scene.background);game.water.material.color.copy(seaNight).lerp(seaDay,light);game.hemi.intensity=(.49+light*.76)*gfxBoost;sun.intensity=(.16+light*.89)*gfxBoost;
 if(inCave){caveTorchLight.intensity=1.1+Math.sin(elapsed*7)*.25;}
 if(uiIn<=0){$('clock').textContent=`${String(hour).padStart(2,'0')}:${String(min).padStart(2,'0')}`;$('daylight').textContent=inCave?'Gua gelap':weatherNow!=='Cerah'?weatherNow:light<.25?'Malam tenang':hour<11?'Pagi cerah':hour<16?'Siang cerah':'Sore tropis';}
}
const skyDay=new T.Color('#90dced'),skyNight=new T.Color('#10192f'),skySunset=new T.Color('#ef966b'),seaDay=new T.Color('#078da8'),seaNight=new T.Color('#113d52');
const rodTip=new T.Vector3(),target=new T.Vector3();
applyGraphics=()=>{
 const list=['Performance','Low','Medium','HD','Ultra'];let q=list.indexOf(graphics);if(q<0)q=2;
 const detail=q;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,[.55,.8,1.15,1.5,2][q]));
 gfxDetail=detail;gfxBoost=[.82,1.0,1.1,1.2,1.3][q];
 game.waves.forEach(([o],i)=>o.visible=i<(detail+1)*game.waves.length/4);
 renderer.shadowMap.enabled=detail>=3;renderer.shadowMap.type=T.PCFSoftShadowMap;game.sun.castShadow=detail>=3;
 if(detail>=3){const c=game.sun.shadow.camera;c.left=c.bottom=-50;c.right=c.top=50;c.near=.1;c.far=120;c.updateProjectionMatrix();game.sun.shadow.mapSize.set(detail>=4?2048:1024,detail>=4?2048:1024);game.sun.shadow.normalBias=.05;player.traverse(o=>{if(o.isMesh)o.castShadow=true;});for(const o of scene.children){if(o.isInstancedMesh||o.isMesh)o.receiveShadow=true;}}
 try{if(T.ACESFilmicToneMapping){renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=detail>=3?1.12:1.0;}}catch(e){}
 try{if(T.sRGBEncoding&&'outputEncoding' in renderer)renderer.outputEncoding=T.sRGBEncoding;}catch(e){}
 const app=$('app');if(app){for(const k of list)app.classList.remove('gfx-'+k);app.classList.add('gfx-'+list[q]);}
 game.resize();};

let slowIn=0,mapTick=0,gfxDetail=2,gfxBoost=1.1;
function frame(ms){
 const dt=last?Math.min(.05,(ms-last)/1000):0;last=ms;if(!panel.open)elapsed+=dt;uiIn-=dt;slowIn-=dt;mapTick-=dt;
 refreshTools();
 move(dt);readVicinity();minigame();animate(panel.open?0:dt);
 if(state.energy<100&&!fishing&&!panel.open){const rate=1.45*(weatherNow==='Badai'?.7:weatherNow==='Hujan'?.85:1)*(inCave?.7:1)*(onBoat?1.2:1);state.energy=Math.min(100,state.energy+dt*rate);}
 if(slowIn<=0){slowIn=1;ensureBosses();spawnBossVisuals();ensureMarket();ensureSkinPrices();ensureDailyQuests();ensureWeeklyQuests();if(profile&&state.rateLimits?.mis){delete state.rateLimits.mis;}}
 if(mapTick<=0){mapTick=.5;drawMinimap();editMinimap();}
 if(uiIn<=0){uiIn=.085;updateHint();hud();}
 saveIn+=dt;if(saveIn>=5){saveIn=0;save();}
 const radius=camera.aspect<.8?8.4:8.0,act=inCave?caveCam:camera;
 target.set(pos.x+Math.sin(yaw)*radius*Math.cos(pitch),pos.y+1.15+radius*Math.sin(pitch),pos.z+Math.cos(yaw)*radius*Math.cos(pitch));
 if(!dt||act.position.distanceToSquared(target)>95)act.position.copy(target);else act.position.lerp(target,1-Math.exp(-dt*11));
 act.lookAt(pos.x-Math.sin(yaw)*1.25,pos.y+1.16,pos.z-Math.cos(yaw)*1.25);
 if(renderer.shadowMap.enabled&&!inCave){sun.target.position.set(pos.x,0,pos.z);const sunset=Math.max(0,1-Math.abs((500+elapsed*3.3)%1440-1070)/115);sun.position.set(pos.x-28-sunset*40,44-sunset*26,pos.z-34);}
 syncCaveVisual();
 if(inCave){caveCam.aspect=camera.aspect;caveCam.updateProjectionMatrix();renderer.render(caveScene,caveCam);}
 else renderer.render(scene,camera);
 drawLabels();requestAnimationFrame(frame);
}
function editMinimap(){const mm=$('minimap');const h=state.hud||{showMinimap:true};mm.style.display=h.showMinimap===false?'none':'';}
function drawLabels(){
 for(const l of labels){
  if(l.player&&!inCave){labelPoint.set(pos.x,pos.y+2.05,pos.z).project(camera);}
  else labelPoint.set(l.x,l.y,l.z).project(camera);
  const distTo=Math.hypot(pos.x-l.x,pos.z-l.z);
  const visible=!inCave&&labelPoint.z>-1&&labelPoint.z<1&&Math.abs(labelPoint.x)<1.08&&Math.abs(labelPoint.y)<1.04&&(l.island?distTo<80:distTo<26);
  l.el.hidden=!visible;
  if(visible)l.el.style.transform=`translate(${(labelPoint.x*.5+.5)*world.clientWidth}px,${(.5-labelPoint.y*.5)*world.clientHeight}px) translate(-50%,-50%)`;}
}
const caveBobber=new T.Mesh(new T.SphereGeometry(.13,8,6),mat('#f5f2dc',true));caveScene.add(caveBobber);caveBobber.visible=false;
const _animate=animate;
function syncCaveVisual(){if(!inCave){caveBobber.visible=false;return;}caveBobber.visible=!!fishing;if(fishing&&fishing.phase!=='fly'){caveBobber.position.set(fishing.x,.22+Math.sin(elapsed*4)*.04,fishing.z);}else if(fishing){caveBobber.position.set(pos.x,.6,pos.z-1);}}

/* ---- initialise ---- */
ensureMarket(true);ensureSkinPrices(true);ensureDailyQuests();ensureWeeklyQuests();ensureBosses();spawnBossVisuals();for(const node of nodes)prepareRock(node);
state.daily??={lastClaim:'',streak:0};state.titles??={unlocked:['Pendatang'],active:'Pendatang'};state.skins??={owned:[],equipped:{}};
state.firstCatch??={};state.firstMine??={};state.caves??={};state.caveBoss??={};state.redeemed??={};state.redeemedEvents??=[];
if(!Array.isArray(state.skins.owned))state.skins.owned=[];
applyGraphics();
snapshot=()=>state.position={x:pos.x,z:pos.z,sailing:onBoat,bx:boat.position.x,bz:boat.position.z};
{const r=state.position;if(r&&Number.isFinite(r.x)&&Number.isFinite(r.z)){const g=ground(r.x,r.z);if(r.sailing&&state.boat&&g===null){onBoat=true;boat.position.x=r.x;boat.position.z=r.z;pos.set(r.x,.4,r.z);}else if(g!==null&&!blocked(r.x,r.z)){pos.set(r.x,g,r.z);}}}
// player is the only group in main scene; caves reuse same player group
readVicinity();updateHint();hud();drawMinimap();
requestAnimationFrame(frame);
}


if(window.THREE)boot();else if($('threeCdn')){$('threeCdn').addEventListener('load',boot,{once:true});$('threeCdn').addEventListener('error',()=>loadFailure('CDN Three.js tidak dapat dijangkau.'),{once:true});}else loadFailure('Three.js tidak dapat dimuat.');
