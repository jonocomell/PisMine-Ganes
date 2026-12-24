'use strict';
/* ===== extras.js - logika sistem progres, ekonomi, event, dan sosial ===== */
let weatherNow='Cerah', inCave=null;
const setWeather=w=>{weatherNow=w;};
const weatherPower=()=>inCave?0:({Hujan:.12,Badai:.19,Kabut:.05}[weatherNow]||0);
const weatherFactor=()=>({Hujan:.9,Badai:.8}[weatherNow]||1);
const nowMs=()=>Date.now();
const dayStamp=()=>new Date().toLocaleDateString('sv-SE');
function weekStart(){const d=new Date();const day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);return d.toLocaleDateString('sv-SE');}
function secondsLeft(t){return Math.max(0,Math.ceil((t-nowMs())/1000));}
function cdFmt(ms){const s=Math.max(0,Math.ceil(ms/1000));return s>=60?`${Math.floor(s/60)}m ${s%60}s`:`${s}s`;}

/* ---- Rate limit ---- */
const RATE_LIMITS={redeem:5000,adminGive:2000,adminReset:10000,buyItem:500,sellItem:500,craft:1000,dailyClaim:5000,eventRedeem:5000,chat:3000};
function rateOk(action){const ms=RATE_LIMITS[action];if(!ms)return true;state.rateLimits??={};const rec=state.rateLimits[action]||{lastAt:0};const t=nowMs();
 if(t-rec.lastAt<ms){toast(`Terlalu cepat. Tunggu ${Math.ceil((ms-(t-rec.lastAt))/1000)} detik.`);return false;}
 state.rateLimits[action]={lastAt:t,count:(rec.count||0)+1};return true;}
function authRateOk(kind,max,win){try{const k='pismine-rate-'+kind,arr=(readLocal(k,[])||[]).filter(t=>nowMs()-t<win);if(arr.length>=max){toast(`Terlalu cepat. Tunggu ${Math.ceil((win-(nowMs()-arr[0]))/1000)} detik.`);return false;}arr.push(nowMs());localStorage.setItem(k,JSON.stringify(arr));}catch{}return true;}

/* ---- Achievement ---- */
const ACH=[
 {id:'catch1',name:'Tangkapan Pertama',desc:'Tangkap 1 ikan',test:s=>s.count.catch>=1,money:50,exp:20},
 {id:'catch50',name:'Nelayan Muda',desc:'Tangkap 50 ikan',test:s=>s.count.catch>=50,money:100,exp:60},
 {id:'catch250',name:'Nelayan Andal',desc:'Tangkap 250 ikan',test:s=>s.count.catch>=250,money:200,exp:150},
 {id:'catch1000',name:'Nelayan Legendaris',desc:'Tangkap 1000 ikan',test:s=>s.count.catch>=1000,money:500,exp:400,title:'Nelayan Legendaris'},
 {id:'mine10',name:'Penambang Pemula',desc:'Tambang 10 batu',test:s=>s.count.mine>=10,money:50,exp:20},
 {id:'mine100',name:'Penambang Ulung',desc:'Tambang 100 batu',test:s=>s.count.mine>=100,money:150,exp:100},
 {id:'mine500',name:'Penambang Legendaris',desc:'Tambang 500 batu',test:s=>s.count.mine>=500,money:500,exp:400,title:'Penambang Legendaris'},
 {id:'journal10',name:'Kolektor',desc:'Daftar 10 ikan di jurnal',test:s=>Object.keys(s.journal).length>=10,money:150,exp:80,title:'Kolektor'},
 {id:'journalAll',name:'Kolektor Lengkap',desc:'Daftar semua ikan',test:s=>fish.every(f=>s.journal[f.name]),money:500,exp:300},
 {id:'money10k',name:'Juragan',desc:'Punya Rp 10.000',test:s=>s.money>=10000||s.totalMoneyEarned>=10000,money:200,exp:80},
 {id:'money100k',name:'Sultan',desc:'Punya Rp 100.000',test:s=>s.money>=100000||s.totalMoneyEarned>=100000,money:500,exp:200,title:'Sultan'},
 {id:'islands6',name:'Penjelajah',desc:'Kunjungi 6 pulau',test:s=>s.unlocked.length>=6,money:200,exp:100},
 {id:'islands12',name:'Penjelajah Sejati',desc:'Kunjungi semua 12 pulau',test:s=>s.unlocked.length>=12,money:500,exp:250,title:'Penjelajah Sejati'},
 {id:'perfect10',name:'Perfect!',desc:'Dapat 10 tangkapan Perfect',test:s=>(s.scores.Perfect||0)>=10,money:200,exp:100},
 {id:'mythicFish',name:'Mythic Hunter',desc:'Dapat 1 ikan Mythic',test:s=>s.count.mythicFish>=1,money:300,exp:150,title:'Mythic Hunter'},
 {id:'divineMiner',name:'Divine Miner',desc:'Dapat 1 mineral Divine',test:s=>(s.scores.divineMine||0)>=1,money:300,exp:150},
 {id:'pity5',name:'Pity Master',desc:'Aktifkan hard pity 5x',test:s=>(s.pityHard||0)>=5,money:250,exp:100}
];
function checkAchievements(){let changedAny=false;
 for(const a of ACH){const rec=state.achievements[a.id]??={unlocked:false,at:0};if(rec.unlocked)continue;
  if(a.test(state)){rec.unlocked=true;rec.at=nowMs();state.money+=a.money;state.totalMoneyEarned=(state.totalMoneyEarned||0)+a.money;if(a.exp)gain('f',a.exp);if(a.title)grantTitle(a.title);toast(`Achievement: ${a.name} \u00b7 +${priceFmt(a.money)}`);tone('gold');changedAny=true;}}
 if(changedAny){hud();if(panel.open&&menu==='achievements')renderPanel();}
 return changedAny;}
/* ---- Title ---- */
const TITLES=[
 {name:'Pendatang',src:'Progres awal',cond:()=>true},
 {name:'Nelayan Pemula',src:'Progres awal',cond:()=>state.f.level>=2},
 {name:'Penambang Pemula',src:'Progres awal',cond:()=>state.m.level>=2},
 {name:'Nelayan Kampung',src:'Progres awal',cond:()=>state.f.level>=5},
 {name:'Penambang Kampung',src:'Progres awal',cond:()=>state.m.level>=5},
 {name:'Nelayan Pro',src:'Progres awal',cond:()=>state.f.level>=10},
 {name:'Penambang Pro',src:'Progres awal',cond:()=>state.m.level>=10},
 {name:'Creator',src:'Admin',cond:()=>isAdmin()},
 ...['Nelayan Legendaris','Penambang Legendaris','Kolektor','Sultan','Penjelajah Sejati','Mythic Hunter'].map(n=>({name:n,src:'Achievement',cond:()=>!!state.achievements[Object.keys(state.achievements).find(k=>ACH.find(a=>a.id===k&&a.title===n))]?.unlocked})),
 {name:'Nusantara Legend',src:'Endgame',cond:()=>!!state.endgame?.unlocked}
];
function grantTitle(name){state.titles??={unlocked:['Pendatang'],active:'Pendatang'};if(!state.titles.unlocked.includes(name)){state.titles.unlocked.push(name);toast(`Title terbuka: ${name}`);}}
function checkTitles(){state.titles??={unlocked:['Pendatang'],active:'Pendatang'};for(const t of TITLES)if(!state.titles.unlocked.includes(t.name)&&t.cond()){state.titles.unlocked.push(t.name);toast(`Title terbuka: ${t.name}`);}
 for(let i=0;i<islandNames.length;i++)if(repLevel(i)>=10){const n=`${islandNames[i].slice(6)} Legend`;if(!state.titles.unlocked.includes(n)){state.titles.unlocked.push(n);toast(`Title terbuka: ${n}`);}}}
/* ---- Reputasi pulau ---- */
const REP_THRESH=[0,50,150,350,700,1200,2000,3200,5000,8000];
function repOf(i){return state.reputation?.[i]||{points:0,level:1};}
function repDiscount(i){const lv=repLevel(i);return [0,.05,.10,.15,.20,.25,.30,.30,.30,.30][Math.min(9,lv-1)];}
function sellBonus(i){const lv=repLevel(i);return lv>=10?.10:lv>=9?.05:0;}
function addRep(i,pts){state.reputation??={};const r=state.reputation[i]??={points:0,level:1};r.points+=pts;let lv=1;for(let k=0;k<REP_THRESH.length;k++)if(r.points>=REP_THRESH[k])lv=k+1;if(lv>r.level){r.level=lv;toast(`Reputasi ${islandNames[i].slice(6)} naik ke level ${lv}!`);tone('level');if([5,6,7,8,9,10].includes(lv))unlockRepFeature(i,lv);}hud();}
const repDialog={6:'"Pulau ini bangga padamu, penjelajah!"',9:'"Diskon spesial untukmu, kawan lama."'};
function unlockRepFeature(i,lv){if(lv===6)toast(`${islandNames[i].slice(6)}: NPC membuka dialog baru.`);if(lv===7)toast(`${islandNames[i].slice(6)}: Boss ikan mulai muncul di laut!`);if(lv===8)toast(`${islandNames[i].slice(6)}: Boss batu muncul di area tambang!`);if(lv===5)toast(`${islandNames[i].slice(6)}: Kontrak "Lokal" kini tersedia.`);}
/* ---- Pasar fluktuatif ---- */
const MARKET_MS=30*60*1000,SKIN_MS=30*60*1000;
function ensureMarket(silent=false){state.market??={updatedAt:0,multipliers:{},trend:{}};const m=state.market,t=nowMs();
 if(t-m.updatedAt>=MARKET_MS){const names=[...fish,...minerals,...exclusiveFish].map(x=>x.name);for(const n of names){const old=m.multipliers[n]??1,nv=+(0.8+Math.random()*0.4).toFixed(2);m.multipliers[n]=nv;m.trend[n]=nv>old+.02?'up':nv<old-.02?'down':'flat';}m.updatedAt=t;if(!silent)toast('Harga pasar diperbarui!');hud();if(panel.open&&lastPanelWas('market'))renderPanel();}}
function marketMult(item){const base=state.market?.multipliers?.[item.name]??1;let v=base;
 if(!inCave){if(item.kind==='Fish'&&item.r>=3&&(weatherNow==='Hujan'||weatherNow==='Badai'))v+=.10;if(item.kind==='Minerals'&&weatherNow==='Kabut')v+=.10;}
 return v;}
const trendArrow=n=>{const t=state.market?.trend?.[n];return t==='up'?'\u2191':t==='down'?'\u2193':'\u2192';};
/* ---- Event otomatis ---- */
let panelWas='';function lastPanelWas(n){return panelWas===n;}
function hijriParts(){try{const fmt=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric'});const p=fmt.formatToParts(new Date());return {day:+p.find(x=>x.type==='day').value,month:+p.find(x=>x.type==='month').value};}catch{return null;}}
function activeEvent(){const d=new Date(),m=d.getMonth()+1,day=d.getDate();
 if(m===12&&day>=18&&day<=31)return {key:'natal',name:'Event Natal',desc:'Tangkapan +20% harga',endLabel:'31 Des',bonus:.20,code:'NOELPISMINE',fish:'Christmas Fish',fx:'snow'};
 if((m===12&&day>=25)||(m===1&&day<=7))return {key:'tahunbaru',name:'Event Tahun Baru',desc:'Tangkapan +30% harga',endLabel:'7 Jan',bonus:.30,code:'NEWYEARPISMINE',fish:'Firework Fish',fx:'firework'};
 if(m===10&&day>=18&&day<=31)return {key:'halloween',name:'Event Halloween',desc:'Tangkapan +20% harga',endLabel:'31 Okt',bonus:.20,code:'HALLOWEENPISMINE',fish:'Ghost Fish',fx:'ghost'};
 const h=hijriParts();if(h&&h.month===9&&h.day>=1&&h.day<=14)return {key:'ramadhan',name:'Event Ramadhan',desc:'Tangkapan +15% harga',endLabel:'14 Ramadhan',bonus:.15,code:'RAMADHANPISMINE',fish:'Ramadhan Fish',fx:'lantern'};
 return null;}
/* ---- Reward diamond & skin ---- */
function rollDiamondReward(){return Math.floor(Math.random()*26)+5;}
function rollSkinPrice(){return Math.floor(Math.random()*101)+100;}
const SKINS=[
 {id:'api',name:'Skin Api',r:3,color:'#ff7a3d',fx:'fire',desc:'Partikel api'},
 {id:'es',name:'Skin Es',r:3,color:'#9fe6ff',fx:'snow',desc:'Partikel salju'},
 {id:'petir',name:'Skin Petir',r:4,color:'#ffe66b',fx:'spark',desc:'Percikan listrik'},
 {id:'pelangi',name:'Skin Pelangi',r:4,color:'#ff9be0',fx:'rainbow',desc:'Partikel pelangi'},
 {id:'galaksi',name:'Skin Galaksi',r:5,color:'#a385ff',fx:'stars',desc:'Bintang berkedip'},
 {id:'emas',name:'Skin Emas',r:5,color:'#ffd24a',fx:'gold',desc:'Partikel emas'},
 {id:'streamer',name:'Skin Streamer',r:9,color:'#00f5ff',fx:'neon',desc:'Cyan neon \u00b7 butuh rod/pick Streamer',req:'streamer'},
 {id:'owner',name:'Skin Owner',r:10,color:'#ffd700',fx:'god',desc:'Emas penuh \u00b7 butuh rod/pick Owner',req:'owner'}
];
function ensureSkinPrices(silent=false){state.skinPrices??={updatedAt:0,prices:{}};const sp=state.skinPrices,t=nowMs();
 if(t-sp.updatedAt>=SKIN_MS){for(const s of SKINS)sp.prices[s.id]=rollSkinPrice();sp.updatedAt=t;if(!silent)toast('Harga skin diperbarui!');}}
function skinById(id){return SKINS.find(s=>s.id===id);}
function canEquipSkin(s){if(!s)return false;if(s.req==='streamer')return !!(state.streamerRod||state.streamerPick);if(s.req==='owner')return !!(state.ownerRod||state.ownerPick);return true;}
function activeSkin(kind='rod'){const id=state.skins?.equipped?.[kind];return id?skinById(id):null;}
/* ---- Quest harian & mingguan ---- */
const DAILY_POOL=[['Tangkap 5 ikan',5,'catch',200,20,'f'],['Tambang 3 batu',3,'mine',200,20,'m'],['Jual 3 item',3,'sale',150,0],['Craft 1 item',1,'craft',250,0],['Pakai 2 bekal',2,'snack',150,0],['Kunjungi 2 pulau',2,'islandVisit',300,0],['Dapat 1 ikan Rare+',1,'rareFish',400,0,'f'],['Dapat 1 mineral Rare+',1,'rareMine',400,0,'m']];
const WEEKLY_POOL=[['Tangkap 50 ikan',50,'catch',2000,100,'f'],['Tambang 30 batu',30,'mine',2000,100,'m'],['Selesaikan 5 kontrak',5,'contract',2500,0],['Dapat 3 ikan Epic+',3,'epicFish',3000,0,'f'],['Dapat 3 mineral Epic+',3,'epicMine',3000,0,'m'],['Kunjungi 6 pulau',6,'islandVisit',2500,0],['Hasilkan Rp 10.000',10000,'earn',3000,0]];
function buildQuestList(pool,n,prefix){const shuffled=[...pool].sort(()=>Math.random()-.5).slice(0,n);return shuffled.map(([name,target,type,reward,exp,skill],i)=>({id:`${prefix}${i}`,name,type,target,reward,exp:exp||0,skill:skill||'f',progress:0,done:false,claimed:false}));}
function ensureDailyQuests(){const d=dayStamp();state.dailyQuests??={date:'',list:[]};if(state.dailyQuests.date!==d||!state.dailyQuests.list?.length){state.dailyQuests={date:d,list:buildQuestList(DAILY_POOL,3,'d')};}}
function ensureWeeklyQuests(){const w=weekStart();state.weeklyQuests??={weekStart:'',list:[]};if(state.weeklyQuests.weekStart!==w||!state.weeklyQuests.list?.length){state.weeklyQuests={weekStart:w,list:buildQuestList(WEEKLY_POOL,2,'w')};}}
function questScore(type){
 switch(type){case 'catch':return state.count.catch;case 'mine':return state.count.mine;case 'sale':return state.count.sale;case 'craft':return state.count.craft||0;case 'snack':return state.count.snack||0;case 'islandVisit':return Object.keys(state.visits).filter(k=>+k<12).length;case 'rareFish':return state.count.rareFish||0;case 'rareMine':return state.count.rareMine||0;case 'epicFish':return state.count.epicFish||0;case 'epicMine':return state.count.epicMine||0;case 'contract':return state.count.contracts||0;case 'earn':return state.totalMoneyEarned||0;}return 0;}
function questBump(){ensureDailyQuests();ensureWeeklyQuests();if(!profile)return;
 for(const q of [...state.dailyQuests.list,...state.weeklyQuests.list]){if(q.claimed)continue;if(q.progress>=q.target)continue;const v=questScore(q.type);if(v>q.progress){q.progress=Math.min(q.target,v);if(q.progress>=q.target){q.done=true;toast(`Quest selesai: ${q.name} \u00b7 ambil hadiah di menu Misi`);}}}
 checkAchievements();}
/* ---- First catch ---- */
function firstBonus(kind,name,price){const map=kind==='Fish'?'firstCatch':'firstMine';state[map]??={};if(state[map][name])return 0;state[map][name]=nowMs();flash();tone('fanfare');
 const bonus=Math.round(price*.5);addMoney(bonus);
 toast(kind==='Fish'?`First Catch! ${name} \u00b7 +${priceFmt(bonus)}`:`First Mine! ${name} \u00b7 +${priceFmt(bonus)}`);
 return bonus;}
/* ---- Daily login reward ---- */
const DAILY_TABLE=[[500,0],[1500,0],[3000,3],[4000,0],[4800,0],[5300,0],[15000,10]];
function dailyDue(){return state.daily?.lastClaim!==dayStamp();}
function dailyNextIndex(){const last=state.daily?.lastClaim;if(!last)return 0;const y=new Date(last),t=new Date();const diff=Math.round((new Date(t.getFullYear(),t.getMonth(),t.getDate())-new Date(y.getFullYear(),y.getMonth(),y.getDate()))/86400000);return diff===1?(state.daily.streak%7):0;}
function claimDaily(){if(!dailyDue()){toast('Hadiah harian sudah diklaim hari ini.');return;}if(!rateOk('dailyClaim'))return;const idx=dailyNextIndex();const [money,snack]=DAILY_TABLE[idx];addMoney(money);state.snacks+=snack;state.daily={lastClaim:dayStamp(),streak:idx+1};tone('gold');changed(`Hadiah hari ${idx+1}: ${priceFmt(money)}${snack?` + ${snack} bekal`:''}`);}
/* ---- Endgame ---- */
const ENDGAME_NEED=12;
function mythicMineralsByIsland(){const r=state.oreBook||{},found=new Set();for(const m of minerals)if(m.r===5&&(r[m.name]||0)>0&&m.island!==0)found.add(m.island);return found;}
function endgameProgress(){const found=mythicMineralsByIsland();return {have:found.size,found:[...found]};}
function checkEndgame(){state.endgame??={unlocked:false,progress:{}};const p=endgameProgress();state.endgame.progress=p;if(!state.endgame.unlocked&&p.have>=ENDGAME_NEED){state.endgame.unlocked=true;addMoney(50000);grantTitle('Nusantara Legend');toast('Monumen Nusantara selesai! Pulau Nirwana terbuka \u00b7 +Rp 50.000');tone('fanfare');if(!state.unlocked.includes(11))state.unlocked.push(11);}}
/* ---- Redeem ---- */
const REDEEM_CODES=['WELCOME','PISMINE','PISMINEONTOP','GONDEZZONTOP'];
function redeemCode(code){if(!profile){toast('Login dulu untuk memakai kode.');return null;}if(!rateOk('redeem'))return null;
 const ev=activeEvent(),allCodes=[...REDEEM_CODES,...(ev?[ev.code]:[])];
 if(!allCodes.includes(code)){toast('Kode tidak dikenali.');tone('deny');return null;}
 state.redeemed??={};const isEvent=ev&&code===ev.code;
 if(isEvent&&state.redeemedEvents?.includes(code)){toast('Kode event sudah dipakai.');return null;}
 if(!isEvent&&state.redeemed[code]){toast('Kode sudah pernah dipakai.');return null;}
 let result;if(isEvent){const d=rollDiamondReward(),m=(1+Math.floor(Math.random()*10))*1000,s=1+Math.floor(Math.random()*10);state.diamond=(state.diamond||0)+d;addMoney(m);state.snacks+=s;state.redeemedEvents=[...(state.redeemedEvents||[]),code];result=`${d} Diamond + ${priceFmt(m)} + ${s} bekal`;}
 else{const roll=Math.random();if(roll<.5){const d=rollDiamondReward();state.diamond=(state.diamond||0)+d;result=`${d} Diamond`;}else if(roll<.8){const m=(1+Math.floor(Math.random()*10))*1000;addMoney(m);result=priceFmt(m);}else{const s=1+Math.floor(Math.random()*10);state.snacks+=s;result=`${s} bekal`;}state.redeemed[code]=nowMs();}
 tone('gold');changed(`Redeem ${code} berhasil \u00b7 ${result}`);return result;}
/* ---- Leaderboard ---- */
function accountScore(s){if(!s)return 0;return (s.totalMoneyEarned||0)+(s.count?.catch||0)*10+(s.count?.mine||0)*10+Object.values(s.achievements||{}).filter(a=>a.unlocked).length*100;}
function syncGlobalLeaderboard(){const accounts=readLocal(accountsKey,{}),entries=[];
 for(const [id,acc] of Object.entries(accounts)){const s=id===profile?state:readLocal(`${key}:${id}`,{});entries.push({username:id,score:accountScore(s),title:s.titles?.active||'Pendatang',island:islandNames[(s.waypoint??0)]||'Pulau Kelapa',level:Math.max(s.f?.level||1,s.m?.level||1),updatedAt:nowMs(),isAdmin:!!acc.isAdmin});}
 entries.sort((a,b)=>b.score-a.score);state.globalLeaderboard={entries:entries.slice(0,50),lastSync:nowMs()};}
/* ---- Diamond shop ---- */
const WA_NUMBER='6285134777721';
const DIAMOND_PACKS=[[50,5000],[100,9000],[250,20000],[500,38000]];
function waLink(pack){const user=profile||'pemain';const [d,p]=pack;return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(`Halo Owner, saya ${user} mau beli ${d} diamond seharga Rp ${p.toLocaleString('id-ID')}. Mohon konfirmasi.`)}`;}
function logDiamondTx(tx){state.diamondTransactions=[...(state.diamondTransactions||[]),{...tx,at:nowMs()}].slice(-30);}
/* ---- Server & akun ---- */
function isAdmin(){const acc=readLocal(accountsKey,{})[profile]||{};return !!acc.isAdmin;}
function isOwner(){const acc=readLocal(accountsKey,{})[profile]||{};return !!acc.isOwner;}
function serverOf(){return readLocal(accountsKey,{})[profile]?.serverId||'';}
function serverMembers(serverId){const accounts=readLocal(accountsKey,{});return Object.entries(accounts).filter(([,a])=>a.serverId===serverId);}
function serverCount(serverId){return serverMembers(serverId).filter(([id,a])=>!a.isAdmin).length;}
function newServer(){const servers=readLocal(serversKey,{});let n=Object.keys(servers).length+1,id=`S${n}`;while(servers[id]){n++;id=`S${n}`;}servers[id]={id,players:[],createdAt:nowMs(),maxPlayers:6};localStorage.setItem(serversKey,JSON.stringify(servers));return id;}
function pickServerForNewPlayer(){const servers=readLocal(serversKey,{});for(const s of Object.values(servers))if(serverCount(s.id)<s.maxPlayers)return s.id;return newServer();}
