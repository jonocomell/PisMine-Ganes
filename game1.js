'use strict';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---- browser compatibility polyfills ---- */
if(!Object.fromEntries)Object.fromEntries=function(list){var o={};for(var i=0;i<list.length;i++)o[list[i][0]]=list[i][1];return o;};
if(!Array.prototype.flat)Array.prototype.flat=function(d){d=d===undefined?1:d;var out=[];for(var i=0;i<this.length;i++){var v=this[i];if(Array.isArray(v)&&d>0)out=out.concat(v.flat(d-1));else out.push(v);}return out;};
if(!Array.prototype.flatMap)Array.prototype.flatMap=function(f){var out=[];for(var i=0;i<this.length;i++)out=out.concat(f(this[i],i,this));return out;};
if(window.CanvasRenderingContext2D&&!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){r=Math.min(Number(r)||0,w/2,h/2);this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath();return this;};
/* ---- global panel: always available even if another script fails ---- */
var panel=document.getElementById('panel');
if(!panel){panel=document.createElement('dialog');panel.id='panel';panel.innerHTML='<div class="dialog-head"><h2 id="panelTitle"></h2><button class="close" id="close" aria-label="Tutup">X</button></div><div class="dialog-body" id="panelBody"></div>';document.body.appendChild(panel);}
if(!panel.showModal){panel.showModal=function(){this.setAttribute('open','');this.classList.add('modal-fallback');};panel.close=function(){this.removeAttribute('open');this.classList.remove('modal-fallback');};try{Object.defineProperty(panel,'open',{get:function(){return this.hasAttribute('open');},configurable:true});}catch(e){}}
window.panel=panel;
const paths={anchor:'M12 22V8m-4 4h8m-4 10c-5 0-9-4-9-8m9 8c5 0 9-4 9-8M3 14l3 2m15-2-3 2M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',coin:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-4v8m3-6h-4a1 1 0 0 0 0 2h2a1 1 0 0 1 0 2H9',compass:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-5-4-2 6-6 2 2-6Z',scroll:'M6 20h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3h4m0 0V6a2 2 0 0 0-2-2m4 7h6m-6 4h4M8 9v9a2 2 0 0 1-2 2H4',bag:'M5 8h14l2 13H3L5 8Zm4 0V6a3 3 0 0 1 6 0v2m-6 5h6',book:'M12 6C9 3 5 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-7-1-10 2Zm0 0v15',shop:'M3 10l2-6h14l2 6M3 10c0 4 6 4 6 0 0 4 6 4 6 0 0 4 6 4 6 0M5 13v8h14v-8m-9 8v-5h4v5',save:'m5 12 4 4L19 6M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'};
for(const el of document.querySelectorAll('[data-icon]')) el.innerHTML=`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[el.dataset.icon]}"/></svg>`;
const tiers=['Common','Uncommon','Rare','Epic','Legendary','Mythic','Secret','Divine','Eternal','Streamer','Owner'];
const colors=['#b4cbd3','#80e8a8','#77d0ff','#d4a3ff','#ffcf59','#ff94a1','#81f5e8','#ffb67d','#fff5bc','#00f5ff','#ffd700'];
const sizes=['Big','Large','Huge','Giant','Massive','Titanic','Gigantic','Monsters','Infinite'];
const islandNames=['Kelapa','Karang','Batu','Bintang','Embun','Ombak','Lava','Giok','Badai','Kristal','Bayangan','Nirwana'].map(n=>'Pulau '+n);
const islandCoords=[[0,0],[45,-65],[-55,-65],[75,-95],[-75,-95],[0,-110],[100,-50],[-100,-50],[60,-140],[-60,-140],[130,-100],[-130,-100]];
const islandLevels=[1,2,4,6,8,10,12,14,16,18,20,22],rodCaps=[10,10,11,11,12,12,13,13,14,14,15,15],pickCaps=[12,12,13,13,13,14,14,14,15,15,15,15],mineLevels=[10,12,14,16,18,20,22,24,26,28,30,32],upper=[10,11,13,15,17,19,21,23,25,27,30,32];
const themes=['Kayu,Bambu,Fiberglass,Karbon,Kristal,Nebula','Karang,Kapur,Kuarsa,Kristal Karang,Mutiara,Karang Raja','Batu,Granit,Marmer,Basalt,Obsidian,Batu Langit','Perak,Emas,Bintang Kecil,Bintang,Supernova,Galaksi','Embun,Kabut,Awan,Hujan,Petir,Badai Embun','Ombak,Arus,Gelombang,Tsunami,Pusaran,Ombak Raksasa','Lava,Magma,Api,Bara,Letusan,Inti Bumi','Giok,Jade,Zamrud,Safir,Ruby,Giok Kaisar','Angin,Badai,Topan,Siklon,Tornado,Badai Abadi','Kristal,Kuarsa,Berlian,Kristal Raja,Kristal Dewa,Kristal Waktu','Bayang,Senja,Malam,Gerhana,Void,Bayangan Abadi','Nirwana,Fajar,Mentari,Alam Semesta,Keabadian,Nirwana Sejati'].map(x=>x.split(','));
const palettes=['946746,77a75d,84d5f6','ed8258,fff6e0,0d83aa','768589,a3aaae,294961','ccd5ef,f6cc63,9874dd','eef4ff,aad8ed,83929b','287eca,45eaee,f4fff9','f5513a,ffac42,312735','2eb677,e7bf53,eaffed','525868,56a3e9,edfaff','56e6ec,ad86f4,e9fbff','342b42,874bb3,8c8a99','ffd865,fff8eb,ed8bb7'].map(x=>x.split(',').map(c=>'#'+c));
const islandFish=[[1,'Karang'],[2,'Batu'],[3,'Bintang'],[4,'Embun'],[5,'Ombak'],[6,'Lava'],[7,'Giok'],[8,'Badai'],[9,'Kristal'],[10,'Bayangan'],[11,'Nirwana']];
const fish=[['Teri','Belanak','Kembung'],['Kakap','Baronang','Tongkol'],['Kerapu','Tuna Sirip Kuning'],['Tenggiri Emas','Marlin Biru'],['Ikan Layar Raja'],['Arwana Laut'],['Koi Bulan'],['Naga Karang'],['Paus Bintang']].flatMap((list,r)=>{
 const genus=['Belanak','Kakap','Tuna','Marlin','Ikan Layar','Arwana','Koi','Naga Laut','Paus'][r],entries=[...list.map(name=>[name,0]),...islandFish.map(([id,place])=>[`${genus} ${place}${genus==='Paus'&&place==='Bintang'?' Karang':''}`,id])];
 return entries.map(([name,island],i)=>({name,island,r,base:7+7*i+19*r*r,xp:13+3*i+r*11,bonus:1+(r>3?1:0),skill:i%2?'xp':'price',weight:1/(1+i*.12)}));
});
const exclusiveFish=[['Ikan Kelapa',2],['Ikan Karang',2],['Ikan Batu',3],['Ikan Bintang',3],['Ikan Embun',3],['Ikan Ombak',4],['Ikan Lava',4],['Ikan Giok',4],['Ikan Badai',5],['Ikan Kristal',5],['Ikan Bayangan',5],['Ikan Nirwana',5]].map(([name,r],island)=>({name,r,island,base:80+r*70+island*18,xp:30+r*14,excl:true,bonus:1,skill:island%2?'price':'xp',weight:0}));
const eventFish=[{name:'Christmas Fish',r:4,event:'natal'},{name:'Firework Fish',r:4,event:'tahunbaru'},{name:'Ramadhan Fish',r:4,event:'ramadhan'},{name:'Ghost Fish',r:4,event:'halloween'}].map(f=>({...f,island:0,base:260,xp:70,eventFish:true,bonus:1,skill:'price',weight:0}));
const bossFishRows=[['Ikan Raksasa',0],['Karang Hidup',1],['Hiu Batu',2],['Ikan Bintang',3],['Ikan Kabut',4],['Ikan Ombak',5],['Ikan Magma',6],['Ikan Giok',7],['Ikan Badai',8],['Ikan Kristal',9],['Ikan Bayangan',10],['Ikan Nirwana',11]];
const bossFish=bossFishRows.map(([name,island])=>({name,island,r:clamp(4+Math.floor(island/3),4,8),base:900+island*420,xp:180+island*30,boss:island,tier:island,bonus:1,skill:'price',weight:0}));
const caveFish=[{name:'Ikan Gua',r:2,w:5},{name:'Ikan Kristal',r:3,w:3},{name:'Ikan Gelap',r:4,w:1.4},{name:'Ikan Bayangan',r:5,w:.45}].map(f=>({...f,island:0,base:110+f.r*80,xp:40+f.r*16,cave:true,bonus:1,skill:'price',weight:0}));
const minerals=['Stone,Clay,Sand,Gravel,Coal,Wood,Leather,Bones,Limestone,Salt,Copper,Tin,Iron','Bronze,Steel,Silver,Quartz,Granite,Marble,Sulfur,Gold,Resin,Coral,Pearl,Amber,Basalt','Diamond,Emerald,Ruby,Sapphire,Topaz,Garnet,Onyx,Opal,Jade,Amethyst,Crystal,Obsidian,Platinum,Titanium','Adamantite,Orichalcum,Mythril,Moonstone,Sunstone,Star Metal,Netherite','Adamantium,Bloodstone,Soulstone,Etherium,Voidstone','Primordial Ore,Celestial Ingot,Chaos Core,Divine Fragment,Reality Shard','Ancient Core,Phantom Ore,Abyss Crystal,Dragonstone,Forgotten Relic','Heavenly Ore,Godstone,Sacred Crystal,Eternal Flame Ore,Astral Core','Infinity Ore,Genesis Crystal,Eternity Stone,Omniscient Core,Absolute Zero Ore'].flatMap((s,r)=>s.split(',').map((name,i)=>({name,r,base:5+2*i+22*r*r,xp:14+i+r*11,weight:1/(1+i*.12),island:r>=3&&i<4?i+1:0,tint:i===0?colors[r]:`hsl(${(r*49+i*23)%360}, 55%, ${49+i%5*6}%)`})));
const quests=[['Tangkapan Pertama','Tangkap 3 ikan',3,'catch',70,'f'],['Batu Pertama','Tambang 5 batu',5,'mine',100,'m'],['Hasil Laut','Jual 1 ikan',1,'sale',90,'f'],['Jejak Tembaga','Dapatkan Copper',1,'copper',110,'m'],['Nelayan Andal','Capai level memancing 2',2,'level',160,'f'],['Perairan Langka','Tangkap 4 ikan Rare+',4,'Rare+',220,'f'],['Pukulan Presisi','Raih 8 Perfect',8,'Perfect',270,'m'],['Pelaut Nusantara','Kunjungi 3 pulau berbeda',3,'islands',360,'f']];
const pitySpecs={fish:[[2,30,10,20],[3,80,40],[4,200,100]],mine:[[2,25,8,15],[3,60,30],[4,150,75]]},pityKeys={fish:['fish','fishEpic','fishLegend'],mine:['mine','mineEpic','mineLegend']};
const SAVE_VERSION=6;
const fresh=()=>({version:SAVE_VERSION,money:150,f:{level:1,xp:0},m:{level:1,xp:0},inv:{},journal:{},rod:1,bait:1,pick:1,boat:false,snacks:1,q:0,count:{catch:0,mine:0,sale:0,copper:0},energy:100,oreBook:{},visits:{},contracts:{},scores:{},islandGear:{},unlocked:[0],quality:'Medium',aquarium:{},pet:false,ship:false,activeContract:null,position:null,equipped:{rod:0,pick:0},tutorial:{completed:false,step:0},rodByIsland:{0:0},pickByIsland:{0:0},unlockedTiers:{},streamerRod:false,streamerPick:false,ownerRod:false,ownerPick:false,pity:Object.fromEntries(Object.values(pityKeys).flat().map(k=>[k,{count:0}])),rodEquipped:{islandId:0,tier:0},pickEquipped:{islandId:0,tier:0},waypoint:0,
 achievements:{},daily:{lastClaim:'',streak:0},titles:{unlocked:['Pendatang'],active:'Pendatang'},endgame:{unlocked:false,progress:{}},market:{updatedAt:0,multipliers:{},trend:{}},reputation:{},bosses:{},caves:{},caveBoss:{},globalLeaderboard:{entries:[],lastSync:0},diamond:0,diamondTransactions:[],redeemed:{},redeemedEvents:[],skinPrices:{updatedAt:0,prices:{}},skins:{owned:[],equipped:{}},rateLimits:{},dailyQuests:{date:'',list:[]},weeklyQuests:{weekStart:'',list:[]},firstCatch:{},firstMine:{},totalMoneyEarned:0,totalEarned:0,pityHard:0,eventFishCaught:0,caveFishCaught:0,hud:{showStats:true,showQuest:true,showMinimap:true},favorites:{},chat:{global:[],server:[],caught:[],rate:{}},pendingAdmin:false,controls:{mode:'dynamic'},audio:{bgm:true,sfx:true}});
const key='pismine-v1',legacyKeys=['nusantara-fishing-mining-v1'];
const profileKey='pismine-profile',accountsKey='pismine-accounts',serversKey='pismine-servers',lastAccountKey='pismine-lastAccount';
const readLocal=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
let profile=readLocal(profileKey,''),graphics='Medium',applyGraphics=()=>{};
{ // migrate legacy un-suffixed save (rename nusantara -> pismine)
 try{for(const old of legacyKeys){const raw=localStorage.getItem(old);if(raw&&!localStorage.getItem(key))localStorage.setItem(key,raw);if(raw)localStorage.removeItem(old);}if(localStorage.getItem(profileKey)===null&&localStorage.getItem(lastAccountKey)){profile=localStorage.getItem(lastAccountKey);localStorage.setItem(profileKey,JSON.stringify(profile));}}catch{}
}
const saveKey=()=>profile?`${key}:${profile}`:key;
const serverIdOf=id=>(readLocal(accountsKey,{})[id]||{}).serverId||'';
function migrate(old){old=old&&typeof old==='object'&&!Array.isArray(old)?old:{};const b=fresh(),v={...b};for(const k of Object.keys(old)){if(old[k]!==undefined&&old[k]!==null)v[k]=old[k];}v.hud={showStats:true,showQuest:true,showMinimap:true,...(old.hud||{})};v.favorites=old.favorites||{};v.chat={global:[],server:[],caught:[],rate:{},...(old.chat||{})};v.controls={mode:'dynamic',...(old.controls||{})};v.audio={bgm:true,sfx:true,...(old.audio||{})};v.pity={...b.pity,...(old.pity||{})};v.titles={...b.titles,...(old.titles||{})};v.tutorial={...b.tutorial,...(old.tutorial||{})};v.daily={...b.daily,...(old.daily||{})};v.dailyQuests={...b.dailyQuests,...(old.dailyQuests||{})};v.weeklyQuests={...b.weeklyQuests,...(old.weeklyQuests||{})};v.market={...b.market,...(old.market||{})};v.skins={...b.skins,...(old.skins||{})};v.endgame={...b.endgame,...(old.endgame||{}),progress:{...((old.endgame&&old.endgame.progress)||{})}};if(old.version>=5){v.version=SAVE_VERSION;return v;}for(const kind of ['rod','pick']){const tool=kind+'ByIsland',eq=kind+'Equipped',tier=clamp((Number(old[kind])||1)-1,0,(kind==='rod'?rodCaps:pickCaps)[0]);v[tool]={0:tier};(v.unlockedTiers[0]??={rod:[0],pick:[0]})[kind]=Array.from({length:tier+1},(_,j)=>j);v[eq]={islandId:0,tier};for(const [id,grade] of Object.entries(old.islandGear||{})){const [i,k]=id.split(':');if(k===kind&&+i>0){const t=clamp(grade-1,0,(kind==='rod'?rodCaps:pickCaps)[i]);v[tool][i]=t;(v.unlockedTiers[i]??={rod:[0],pick:[0]})[kind]=Array.from({length:t+1},(_,j)=>j);}}}if(old.pity){v.pity={...v.pity,...old.pity};}else{v.pity.fish.count=clamp(old.pityFish||0,0,30);v.pity.mine.count=clamp(old.pityOre||0,0,25);}v.version=SAVE_VERSION;return v;}
/* ---- save safety: backup + recovery so updates never wipe player progress ---- */
const isSaveObj=s=>s&&typeof s==='object'&&!Array.isArray(s);
const hasProgress=s=>isSaveObj(s)&&(typeof s.money==='number'&&s.money>150||(s.f&&s.f.level>1)||(s.m&&s.m.level>1)||(s.inv&&Object.keys(s.inv).length>0)||(s.count&&(s.count.catch>0||s.count.mine>0||s.count.sale>0))||(Array.isArray(s.unlocked)&&s.unlocked.length>1)||(s.diamond>0));
let lastBackupAt=0;
function writeBackup(raw){try{if(!profile)return;const now=Date.now();if(now-lastBackupAt<8000)return;lastBackupAt=now;localStorage.setItem(saveKey()+':bak',raw||JSON.stringify(state));}catch{}}
function loadSave(id){
 const k=id?`${key}:${id}`:key,bakKey=k+':bak';
 let parsed=null;
 try{const raw=localStorage.getItem(k);if(raw)parsed=JSON.parse(raw);}catch{parsed=null;}
 let bak=null;try{bak=JSON.parse(localStorage.getItem(bakKey)||'null');}catch{bak=null;}
 if(isSaveObj(parsed)&&(hasProgress(parsed)||!hasProgress(bak)))return {state:migrate(parsed),recovered:false};
 if(isSaveObj(bak)&&hasProgress(bak)){try{localStorage.setItem(k,JSON.stringify(bak));}catch{}return {state:migrate(bak),recovered:true};}
 return {state:migrate(isSaveObj(parsed)?parsed:{}),recovered:false};
}
let state=loadSave(profile).state;graphics=state.quality;
window.pismineSaveVersion=SAVE_VERSION;
function pityBonus(kind){return pitySpecs[kind].map(([,hard,soft,next],i)=>{const n=state.pity[pityKeys[kind][i]].count;return n>=hard?1:next&&n>=next?.25:n>=soft?.10:0;});}
function pityRoll(kind,base,power,roll){let rank=roll(base,power),boosted=false;pityBonus(kind).forEach((chance,i)=>{const target=pitySpecs[kind][i][0];if(rank<target&&chance&&Math.random()<chance){rank=target;boosted=true;}});return {rank,boosted};}
function pityUpdate(kind,rank){let ready=false;pitySpecs[kind].forEach(([min,hard],i)=>{const counter=state.pity[pityKeys[kind][i]],before=counter.count;counter.count=rank>=min?0:Math.min(hard,before+1);if(i===0&&before<hard&&counter.count===hard){ready=true;state.pityHard=(state.pityHard||0)+1;}});return ready;}
const baselines=[[0,0,1],[20,6,3],[42,12,6],[65,19,10],[88,26,14],[112,34,19],[138,42,24],[165,51,30],[194,60,37],[224,70,45],[256,80,54],[290,91,64]];
const gearName=kind=>kind==='rod'?'Joran':'Beliung',capFor=(kind,i)=>(kind==='rod'?rodCaps:pickCaps)[i],byIsland=kind=>state[kind+'ByIsland'];
const kelapaNames=['Kayu Polos','Bambu','Fiberglass','Karbon Muda','Karbon','Kristal Kecil','Kristal','Kristal Raja','Nebula Muda','Nebula','Nebula Raja'];
function gear(kind,which=state[kind+'Equipped']){
 if(typeof which==='string'){const owner=which==='owner';return {name:gearName(kind)+(owner?' Owner':' Streamer'),special:which,r:owner?10:9,luck:owner?999999:400,speed:owner?999999:110,strength:owner?999999:35};}
 const {islandId:i,tier:t}=which,cap=capFor(kind,i),[luck,speed,strength]=baselines[i],phase=t*5/cap,theme=themes[i][Math.floor(phase)],name=gearName(kind)+' '+(!i&&kind==='rod'?kelapaNames[t]:theme+(t&&t<cap&&phase%1?` ${['I','II','III'][Math.floor(phase%1*3)]}`:''));
 const exact=!i&&kind==='rod'&&t<=9;
 return {name,luck:exact?[0,10,22,36,52,70,90,112,136,162][t]:!i&&kind==='rod'?182:luck+t*(i===0?18:i<=2?19:20),speed:speed+t*[6,6,7,7,8,8,9,9,10,10,11,12][i],strength:exact?[1,2,4,6,8,11,14,17,20,24][t]:!i&&kind==='rod'?28:Math.round(strength+t*[2.5,2.5,3,3,3.5,3.5,4,4,4.5,4.5,5,5][i]),r:Math.min(8,Math.round(t*5/cap)+Math.floor(i/4)),tag:exact?['Common','Common+','Uncommon','Uncommon+','Rare','Rare+','Epic','Epic+','Legendary','Mythic'][t]:null};
}
const gearText=(kind,v)=>`Luck ${v.luck} \u00b7 ${kind==='pick'?'Mine':'Reel'} ${v.speed}% \u00b7 Strength ${v.strength}`;
const gearPrice=(kind,i,t)=>!i&&kind==='rod'?[0,120,320,620,1100,1850,2950,4500,6700,9500,12500][t]:Math.round((120+85*i)*t**1.95*(1+i*.19)/10)*10;
const gearReq=(kind,i,t)=>t===0?islandLevels[i]:!i&&kind==='rod'?Math.min(10,t+1):Math.min(kind==='rod'?upper[i]:mineLevels[i],islandLevels[i]+Math.ceil(t*((kind==='rod'?upper[i]:mineLevels[i])-islandLevels[i])/capFor(kind,i)));
function setTier(kind,i,t){byIsland(kind)[i]=t;const own=state.unlockedTiers[i]??={rod:[0],pick:[0]};own[kind]=Array.from({length:t+1},(_,j)=>j);state[kind+'Equipped']={islandId:i,tier:t};}
const record=(k,n=1)=>state.scores[k]=(state.scores[k]||0)+n;
let search='',rarityFilter='',journalTab='Fish';
const matches=(name,r)=>name.toLowerCase().includes(search.trim().toLowerCase())&&(rarityFilter===''||r===Number(rarityFilter));
function filters(parent){const group=document.createElement('div');group.className='inputs';const q=document.createElement('input');q.type='text';q.inputMode='search';q.placeholder='Cari nama item';q.value=search;q.setAttribute('aria-label','Cari item');const select=document.createElement('select');select.setAttribute('aria-label','Filter kelangkaan');['Semua rarity',...tiers].forEach((name,i)=>select.add(new Option(name,i?i-1:'')));select.value=rarityFilter;q.oninput=()=>{search=q.value;const cursor=q.selectionStart;renderPanel();const next=parent.querySelector('input');next.focus();if(next.type!=='search'&&cursor!==null)next.setSelectionRange(cursor,cursor);};select.onchange=()=>{rarityFilter=select.value;renderPanel();parent.querySelector('select').focus();};group.append(q,select);parent.append(group);}
function sha256Hex(text){
  const bytes=[];
  for(let i=0;i<text.length;i++){let c=text.charCodeAt(i);if(c<128)bytes.push(c);else if(c<2048)bytes.push(192|c>>6,128|c&63);else bytes.push(224|c>>12,128|(c>>6)&63,128|c&63);}
  const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2],H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const bitLen=bytes.length*8;bytes.push(128);while(bytes.length%64!==56)bytes.push(0);
  const hi=Math.floor(bitLen/4294967296),lo=bitLen>>>0;
  bytes.push(hi>>>24&255,hi>>>16&255,hi>>>8&255,hi&255,lo>>>24&255,lo>>>16&255,lo>>>8&255,lo&255);
  const w=new Array(64),rotr=(x,n)=>(x>>>n)|(x<<(32-n));
  for(let off=0;off<bytes.length;off+=64){
    for(let i=0;i<16;i++)w[i]=(bytes[off+i*4]<<24)|(bytes[off+i*4+1]<<16)|(bytes[off+i*4+2]<<8)|bytes[off+i*4+3];
    for(let i=16;i<64;i++){const s0=rotr(w[i-15],7)^rotr(w[i-15],18)^(w[i-15]>>>3),s1=rotr(w[i-2],17)^rotr(w[i-2],19)^(w[i-2]>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;}
    let a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
    for(let i=0;i<64;i++){
      const S1=rotr(e,6)^rotr(e,11)^rotr(e,25),ch=(e&f)^(~e&g),t1=(h+S1+ch+K[i]+w[i])>>>0;
      const S0=rotr(a,2)^rotr(a,13)^rotr(a,22),maj=(a&b)^(a&c)^(b&c),t2=(S0+maj)>>>0;
      h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
    }
    H[0]=(H[0]+a)>>>0;H[1]=(H[1]+b)>>>0;H[2]=(H[2]+c)>>>0;H[3]=(H[3]+d)>>>0;H[4]=(H[4]+e)>>>0;H[5]=(H[5]+f)>>>0;H[6]=(H[6]+g)>>>0;H[7]=(H[7]+h)>>>0;
  }
  return H.map(x=>('00000000'+x.toString(16)).slice(-8)).join('');
}
function jsHash(password,salt){let h=salt+':'+password;for(let i=0;i<4000;i++)h=sha256Hex(h+'|'+i);return 'js$'+h;}
async function localHash(password,salt){
  try{
    if(typeof crypto!=='undefined'&&crypto.subtle&&typeof TextEncoder!=='undefined'){
      const input=new TextEncoder().encode(password),raw=await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveBits']);
      const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:120000},raw,256);
      return Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join('');
    }
  }catch{}
  return jsHash(password,salt);
}
function makeSalt(){try{if(typeof crypto!=='undefined'){if(crypto.randomUUID)return crypto.randomUUID();if(crypto.getRandomValues){const b=new Uint8Array(16);crypto.getRandomValues(b);return Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');}}}catch{}return Date.now().toString(16)+Math.random().toString(16).slice(2)+Math.random().toString(16).slice(2);}
let pismineFlash='';
function setFlash(msg){pismineFlash=msg;try{sessionStorage.setItem('pismineMessage',msg);}catch{}}
function takeFlash(){let msg=pismineFlash;pismineFlash='';try{msg=sessionStorage.getItem('pismineMessage')||msg;sessionStorage.removeItem('pismineMessage');}catch{}return msg;}
