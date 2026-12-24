'use strict';
/* ===== extras2.js - panel UI sistem baru ===== */
function renderTutorialPanel(body){
 const guide=[['Selamat datang di PisMine!','Kendalikan pemain dengan WASD atau joystick. Seret layar untuk memutar kamera. Di perangkat sentuh gunakan tombol kanan bawah.'],['Gerakkan karaktermu','Berjalanlah mengelilingi kampung. Tekan Shift untuk berlari, Spasi untuk lompat, B untuk naik perahu di dermaga.'],['Cara memancing','Tekan E atau tombol Aksi di tepian air. Saat ikan menyambar (indikator kuning), tekan lagi lalu ketuk lingkaran 1-6 sebelum waktu habis.'],['Cara menambang','Dekati batu tambang lalu tekan E atau Spasi. Pukul saat jarum berada di zona hijau untuk hasil Good/Perfect.'],['Jual hasil','Temui Bu Sari di pasar untuk menjual ikan dan mineral. Beli joran, beliung, dan bekal dari warga sekitar.']];
 const idx=clamp(state.tutorial?.step||0,0,guide.length-1),[title,text]=guide[idx];block('p',`Langkah ${idx+1}/${guide.length}`,body);block('h3',title,body);block('p',text,body).className='tips';
 const nav=document.createElement('div');nav.className='tutbtn';body.append(nav);
 if(idx>0)nav.append(snippet('Kembali',()=>{state.tutorial.step--;save();renderPanel();}));
 nav.append(snippet(idx===guide.length-1?'Mulai bermain':'Lanjut',()=>{if(idx<guide.length-1){state.tutorial.step++;save();renderPanel();}else{finishTutorial();}}));
 nav.append(snippet('Lewati',()=>finishTutorial()));
}
function finishTutorial(){state.tutorial={completed:true,step:0};save();panel.close();}
function renderSkins(body){
 ensureSkinPrices(true);const owned=state.skins?.owned||[];
 block('p',`Diamond tersedia: ${state.diamond||0} \u00b7 Harga skin di-roll ulang setiap 30 menit. Skin hanya kosmetik.`,body);
 const grid=document.createElement('div');grid.className='cards skin-top';body.append(grid);
 for(const s of SKINS){
  const id=s.id,have=owned.includes(s.id),price=state.skinPrices?.prices?.[s.id]||rollSkinPrice(),equippedRod=state.skins?.equipped?.rod===id,equippedPick=state.skins?.equipped?.pick===id,ok=canEquipSkin(s);
  const rowEl=row(grid,`${s.name}`,s.desc,have?`${tiers[s.r]} \u00b7 Spesial${s.req?` \u00b7 hanya untuk ${s.req==='owner'?'Owner':'Streamer'} rod/pick`:''}`:`${tiers[s.r]} \u00b7 ${price} Diamond \u00b7 ${s.req?`hanya untuk ${s.req==='owner'?'Owner':'Streamer'} rod/pick`:'semua rod'}`,s.r);
  rowEl.style.borderTopColor=s.color;
  const wrap=document.createElement('div');wrap.className='chips';
  if(!have)wrap.append(snippet(`Beli \u00b7 ${price} Diamond`,()=>{if(!rateOk('buyItem'))return;if((state.diamond||0)<price){toast('Diamond tidak cukup. Beli lewat WhatsApp di menu Diamond.');tone('deny');return;}if(s.req&&!canEquipSkin(s)){toast(`Butuh ${s.req==='owner'?'Owner':'Streamer'} rod/pick dari Admin Panel.`);return;}state.diamond-=price;state.skins.owned.push(id);state.skins.equipped.rod=id;state.skins.equipped.pick=id;changed(`${s.name} dibeli dan dipasang.`,'gold');},(state.diamond||0)<price));
  if(have&&ok)wrap.append(snippet(equippedRod&&equippedPick?'Dipakai':'Pakai',()=>{state.skins.equipped.rod=id;state.skins.equipped.pick=id;changed(`${s.name} dipasang.`);},equippedRod&&equippedPick));
  if(have&&!ok)wrap.append(snippet('Terkunci',()=>{},true));
  if(have&&(equippedRod||equippedPick))wrap.append(snippet('Lepas',()=>{state.skins.equipped={};changed(`${s.name} dilepas.`);}));
  rowEl.append(wrap);
 }
 if(!grid.children.length)block('p','Belum ada skin.',grid);
}
function renderAchievements(body){
 const unlocked=Object.values(state.achievements||{}).filter(a=>a.unlocked).length;
 block('p',`${unlocked}/${ACH.length} achievement terbuka \u00b7 reward berupa uang dan EXP, tanpa diamond.`,body);
 if(!unlocked)block('p','Belum ada achievement yang terbuka.',body);
 const grid=document.createElement('div');grid.className='cards';body.append(grid);
 for(const a of ACH){const rec=state.achievements?.[a.id];row(grid,a.name,rec?.unlocked?'Terbuka':'Terkunci',`${a.desc} \u00b7 +${priceFmt(a.money)}${a.exp?` + ${a.exp} EXP`:''}${a.title?` \u00b7 Title ${a.title}`:''}`,rec?.unlocked?4:0);}
}
function renderTitles(body){
 checkTitles();state.titles??={unlocked:['Pendatang'],active:'Pendatang'};
 block('p',`Title aktif: ${state.titles.active} \u00b7 terbuka ${state.titles.unlocked.length}/${TITLES.length}`,body);
 const grid=document.createElement('div');grid.className='cards';body.append(grid);
 for(const t of TITLES){const has=state.titles.unlocked.includes(t.name),on=state.titles.active===t.name;
  row(grid,t.name,t.src,has?'Bisa dipakai':'Belum terbuka',0,has?snippet(on?'Aktif':'Pakai',()=>{state.titles.active=t.name;changed(`Title aktif: ${t.name}`,'buy');},on):null);}
 const grid2=document.createElement('div');grid2.className='cards';body.append(grid2);
 for(let i=0;i<islandNames.length;i++){const n=`${islandNames[i].slice(6)} Legend`,has=state.titles.unlocked.includes(n),on=state.titles.active===n;
  row(grid2,n,`Reputasi ${islandNames[i].slice(6)} Lv. 10`,has?'Bisa dipakai':`Butuh reputasi ${islandNames[i].slice(6)} level 10`,0,has?snippet(on?'Aktif':'Pakai',()=>{state.titles.active=n;changed(`Title aktif: ${n}`,'buy');},on):null);}
}
function renderDaily(body){
 const due=dailyDue(),idx=dailyNextIndex();
 block('p',`Streak ${state.daily?.streak||0} hari${state.daily?.lastClaim?` \u00b7 terakhir ${state.daily.lastClaim}`:''} \u00b7 klaim 1x per hari (tanggal lokal).`,body);
 const grid=document.createElement('div');grid.className='cards';body.append(grid);
 DAILY_TABLE.forEach(([money,snack],i)=>{row(grid,`Hari ${i+1}`,i===idx?'Hadiah berikutnya':'',`${priceFmt(money)}${snack?` + ${snack} bekal`:''}`,i===6?4:0);});
 const btn=snippet(due?`Klaim Hadiah Hari ${idx+1}`:'Sudah diklaim hari ini',claimDaily,!due);body.append(btn);
}
function renderEndgame(body){
 checkEndgame();const p=endgameProgress(),unlocked=state.endgame?.unlocked;
 block('p',`Monumen Nusantara: kumpulkan 12 mineral Mythic (1 per pulau) untuk membuka akses Pulau Nirwana. Progres ${p.have}/${ENDGAME_NEED}.`,body);
 const grid=document.createElement('div');grid.className='cards';body.append(grid);
 const byIsland={};for(const m of minerals)if(m.r===5&&m.island)byIsland[m.island]=m;
 for(let i=1;i<12;i++){const m=byIsland[i],have=p.found.includes(i);row(grid,islandNames[i],have?'Terkumpul':'Belum',`${m?m.name:'Mineral Mythic'} \u00b7 tambang di ${islandNames[i]}`,5);}
 body.append(snippet(unlocked?'Pulau Nirwana terbuka!':'Belum selesai',()=>{if(unlocked)openMenu('islands');},!unlocked));
}
function renderLeaderboard(body){
 syncGlobalLeaderboard();const entries=state.globalLeaderboard.entries;
 block('p',`Skor = uang diperoleh + ikanx10 + mineralx10 + achievementx100. ${entries.length} pemain tercatat.`,body);
 const grid=document.createElement('div');grid.className='cards';body.append(grid);
 if(!entries.length)block('p','Belum ada pemain di server ini.',grid);
 entries.slice(0,50).forEach((e,i)=>row(grid,`${i<3?'#'+(i+1):i+1+'.'} ${e.username}`,e.title||'Pendatang',`Skor ${e.score.toLocaleString('id-ID')} \u00b7 ${e.island} \u00b7 Lv. ${e.level}`,i<3?4:0));
}
function renderEventPanel(body){
 const ev=activeEvent();block('p',ev?`${ev.name} aktif \u00b7 ${ev.desc} \u00b7 kode ${ev.code}`:'Tidak ada event yang aktif saat ini.',body);
 const grid=document.createElement('div');grid.className='cards';body.append(grid);
 const list=[['Natal','18-31 Desember','+20% harga \u00b7 Christmas Fish \u00b7 salju','NOELPISMINE'],['Tahun Baru','25 Des - 7 Jan','+30% harga \u00b7 Firework Fish \u00b7 kembang api','NEWYEARPISMINE'],['Ramadhan','1-14 Ramadhan','+15% harga \u00b7 Ramadhan Fish \u00b7 lampu hias','RAMADHANPISMINE'],['Halloween','18-31 Oktober','+20% harga \u00b7 Ghost Fish \u00b7 partikel hantu','HALLOWEENPISMINE']];
 for(const [name,date,desc,code] of list)row(grid,name,ev?.code===code?'AKTIF':'Kalender',`${date} \u00b7 ${desc} \u00b7 kode ${code}`,ev?.code===code?5:2);
 body.append(snippet('Buka panel Redeem',()=>openMenu('redeem')));
}
function renderServerPanel(body){
 const accounts=readLocal(accountsKey,{}),acc=accounts[profile]||{},sid=acc.serverId||'-',servers=readLocal(serversKey,{});
 block('p',`Kamu di Server ${sid}${acc.isAdmin?' (admin - tidak dihitung dalam batas 6)':''}. Server adalah grup maksimal 6 pemain.`,body);
 const grid=document.createElement('div');grid.className='cards';body.append(grid);
 const members=acc.serverId?serverMembers(acc.serverId):[];row(grid,`Server ${sid||'-'}`,`${acc.isAdmin?'Admin':'Pemain'}`,`${members.length} akun terdaftar \u00b7 maks ${servers[sid]?.maxPlayers||6} pemain non-admin`,0);
 for(const [id,a] of members)row(grid,id,a.isAdmin?'Admin/Owner':'Pemain',a.title||'Pendatang',a.isAdmin?5:1);
 if(acc.isAdmin){block('p','Admin dapat memindahkan pemain ke server lain.',body);for(const [id,a] of Object.entries(accounts))if(id!==profile){const sel=selectOf('Server untuk '+id,Object.keys(servers).map(s=>[s,s]));sel.value=a.serverId||Object.keys(servers)[0];const rowEl=document.createElement('div');rowEl.className='card';rowEl.append(sel,snippet('Pindahkan',()=>{if(!rateOk('adminGive'))return;accounts[id].serverId=sel.value;localStorage.setItem(accountsKey,JSON.stringify(accounts));changed(`${id} dipindah ke Server ${sel.value}.`);}));grid.append(rowEl);}}
}
function renderDiamond(body){
 block('p',`Diamond kamu: ${state.diamond||0}. Pembelian diamond hanya melalui WhatsApp Owner (uang asli) - admin menambahkan manual setelah konfirmasi.`,body);
 const grid=document.createElement('div');grid.className='cards';body.append(grid);
 for(const pack of DIAMOND_PACKS){const [d,p]=pack;const rowEl=row(grid,`${d} Diamond`,`Rp ${p.toLocaleString('id-ID')}`,'Beli via WhatsApp \u00b7 konfirmasi manual admin',5);
  const a=document.createElement('a');a.className='buy';a.href=waLink(pack);a.target='_blank';a.rel='noopener';a.textContent='Beli Diamond';a.onclick=()=>{logDiamondTx({type:'request',diamond:d,price:p});};rowEl.append(a);}
 block('p','Alur: pilih paket \u2192 Beli \u2192 WhatsApp terbuka dengan pesan otomatis \u2192 admin konfirmasi \u2192 admin menambahkan diamond via Admin Panel.',body);
 block('p',`Riwayat transaksi (${(state.diamondTransactions||[]).length}/30):`,body);
 for(const tx of [...(state.diamondTransactions||[])].reverse().slice(0,10))block('p',`${new Date(tx.at).toLocaleString('id-ID')} \u00b7 ${tx.type==='request'?'Permintaan':'Admin'} \u00b7 ${tx.diamond} diamond \u00b7 Rp ${(tx.price||0).toLocaleString('id-ID')}`,body);
}
function renderRedeem(body){
 const ev=activeEvent();block('p','Masukkan kode redeem. Kode case-sensitive dan hanya 1x per akun. ',body);
 const input=document.createElement('input');input.placeholder='Contoh: WELCOME';input.setAttribute('aria-label','Kode redeem');input.style.width='100%';
 const out=document.createElement('p');out.setAttribute('role','status');
 const btn=snippet('Klaim Kode',()=>{const r=redeemCode(input.value.trim());out.textContent=r?`Berhasil: ${r}`:'Kode tidak valid atau sudah dipakai.';input.value='';hud();renderPanel();});
 body.append(input,btn,out);
 block('p',`Kode tersedia: ${REDEEM_CODES.join(', ')}${ev?` \u00b7 Event aktif: ${ev.code}`:''}`,body);
 block('p',`Reward acak: 5-30 diamond, Rp 1.000-10.000, atau 1-10 bekal. Kode event: 5-30 diamond + Rp 1.000-10.000 + 1-10 bekal.`,body);
 if(!profile)block('p','Kamu harus login untuk memakai kode redeem.',body);
}
function accountPanel(body){
  const acc=readLocal(accountsKey,{})[profile]||{};
  const status=acc.isOwner?'Owner':acc.isAdmin?'Admin':'Player';
  const grid=document.createElement('div');grid.className='cards';body.append(grid);
  row(grid,`Akun \u00b7 ${profile||'-'}`,'Status: '+status,`Title: ${state.titles?.active||acc.title||'Pendatang'} \u00b7 Diamond: ${state.diamond||0}`,acc.isOwner?10:acc.isAdmin?5:1);
  row(grid,`Server ${acc.serverId||'-'}`,'Server',`Username: ${profile||'-'} \u00b7 Status: ${status}`,1);
  block('p',`Akun \u00b7 ${profile||'-'} \u00b7 Server ${acc.serverId||'-'} \u00b7 Title: ${state.titles?.active||'Pendatang'} \u00b7 Diamond: ${state.diamond||0} \u00b7 Status: ${status}`,body);
  if(profile)body.append(snippet('Logout',()=>{save();localStorage.removeItem(profileKey);try{localStorage.removeItem(lastAccountKey);}catch{}location.reload();}));
}
function adminPanel(body){
 block('p','Alat bantu pengujian - bukan untuk pemain.',body);
 if(!isAdmin()){block('p','Admin Panel hanya untuk akun admin/owner. Akun dengan nama "owner" atau "admin" otomatis menjadi admin di penyimpanan lokal.',body);body.append(snippet('Jadikan akun ini admin (lokal)',()=>{const accounts=readLocal(accountsKey,{});accounts[profile].isAdmin=true;localStorage.setItem(accountsKey,JSON.stringify(accounts));checkTitles();changed('Akun ini sekarang admin.');}));return;}
 const grid=document.createElement('div');grid.className='cards admin';body.append(grid);
 const group=title=>{const section=document.createElement('section');section.className='card';block('strong',title,section);grid.append(section);return section;};
 const number=(parent,label,value,min=1,max=10000000)=>{const el=document.createElement('input');Object.assign(el,{type:'number',placeholder:label,min,max,value});el.setAttribute('aria-label',label);parent.append(el);return el;};
 const value=el=>clamp(Math.round(Number(el.value)||0),+el.min,+el.max);
 const btn=(parent,label,fn)=>parent.append(snippet(label,fn));
 const pickIsland=parent=>{const el=selectOf('Pulau',islandChoices());parent.append(el);return el;};
 let g=group('Reset data');btn(g,'Reset semua data',()=>{if(!rateOk('adminReset'))return;if(!confirm('Hapus semua progres PisMine?'))return;state=fresh();snapshot=null;try{localStorage.removeItem(saveKey()+':bak');}catch(e){}localStorage.setItem(saveKey(),JSON.stringify(state));location.reload();});
 g=group('Beri uang');const money=number(g,'Jumlah uang','',1);btn(g,'Tambah uang',()=>{state.money+=value(money);changed('Uang ditambahkan.');});
 g=group('Beri item');const kind=selectOf('Kategori item',[['Fish','Ikan'],['Minerals','Mineral']]),item=selectOf('Nama item',[]);g.append(kind,item);const qty=number(g,'Jumlah item',1,1,9999);const options=()=>item.replaceChildren(...(kind.value==='Fish'?fish:minerals).map((it,i)=>new Option(it.name,i)));kind.onchange=options;options();btn(g,'Beri item',()=>{const it=(kind.value==='Fish'?fish:minerals)[+item.value];put({...it,kind:kind.value,size:sizes[0],kg:kind.value==='Fish'?1:0,price:it.base},value(qty));changed('Item diberikan.');});
 g=group('Set level');const f=number(g,'Level memancing',state.f.level,1,99),m=number(g,'Level menambang',state.m.level,1,99);btn(g,'Set level',()=>{state.f={level:value(f),xp:0};state.m={level:value(m),xp:0};changed('Level di-set.');});
 g=group('Set tier');const tool=selectOf('Perlengkapan',[['rod','Joran'],['pick','Beliung']]);g.append(tool);const i=pickIsland(g),tier=selectOf('Tier',[]);g.append(tier);const levels=()=>tier.replaceChildren(...Array.from({length:capFor(tool.value,+i.value)+1},(_,t)=>new Option(t,t)));levels();i.onchange=tool.onchange=levels;btn(g,'Set tier',()=>{if(!state.unlocked.includes(+i.value))state.unlocked.push(+i.value);setTier(tool.value,+i.value,+tier.value);changed('Tier di-set.');});
 g=group('Buka pulau');btn(g,'Buka semua pulau',()=>{state.unlocked=islandNames.map((_,k)=>k);changed('Semua pulau terbuka.');});
 g=group('Energi');btn(g,'Isi energi penuh',()=>{state.energy=100;changed('Energi penuh.');});
 g=group('Perlengkapan');for(const [k,label] of [['pet','Pet'],['boat','Perahu'],['ship','Kapal']])btn(g,label,()=>{state[k]=!state[k];if(k==='ship'&&state.ship)state.boat=true;changed(`${label} ${state[k]?'aktif':'nonaktif'}.`);});
 g=group('Bekal');const snacks=number(g,'Jumlah bekal',5);btn(g,'Beri bekal',()=>{state.snacks+=value(snacks);changed('Bekal ditambahkan.');});
 g=group('Diamond');const dia=number(g,'Jumlah diamond',50,1,100000);btn(g,'Beri Diamond',()=>{if(!rateOk('adminGive'))return;const d=value(dia);state.diamond=(state.diamond||0)+d;logDiamondTx({type:'admin',diamond:d,price:0});changed(`+${d} Diamond diberikan.`,'gold');});
 g=group('Perlengkapan khusus');for(const v of ['streamer','owner'])for(const k of ['Rod','Pick']){const label=v[0].toUpperCase()+v.slice(1)+' '+k;btn(g,label,()=>{state[v+k]=true;state[k.toLowerCase()+'Equipped']=v;changed(`${label} diberikan.`);});}
 g=group('Buka tambang');const mine=pickIsland(g);btn(g,'Unlock tambang pulau ini',()=>{const j=+mine.value;if(!state.unlocked.includes(j))state.unlocked.push(j);setTier('pick',j,pickCaps[j]);state.m.level=Math.max(state.m.level,mineLevels[j]);changed('Tambang pulau terbuka.');});
 g=group('Pity');for(const [k,label] of [['fish','Ikan'],['mine','Tambang']]){btn(g,'Reset Pity '+label,()=>{pityKeys[k].forEach(x=>state.pity[x].count=0);changed(`Pity ${label.toLowerCase()} di-reset.`);});const n=number(g,'Set Pity '+label,state.pity[k].count,0,pitySpecs[k][0][1]);btn(g,'Set Pity '+label,()=>{state.pity[k].count=value(n);changed(`Pity ${label.toLowerCase()} di-set.`);});}
 g=group('Server');btn(g,'Buat server baru',()=>{const id=newServer();const accounts=readLocal(accountsKey,{});accounts[profile].serverId=id;localStorage.setItem(accountsKey,JSON.stringify(accounts));changed(`Server ${id} dibuat.`);});
 g=group('Boss');btn(g,'Reset boss semua pulau',()=>{state.bosses={};changed('Boss di-reset.');});
 if(isOwner()){g=group('Jadikan Admin');block('p','Pemain yang ditunjuk wajib mendaftar ulang akun admin baru (username + PIN 6 angka). Akun lama tetap tersimpan dan bisa login terpisah.',g);
 {const accounts=readLocal(accountsKey,{});const candidates=Object.entries(accounts).filter(([id,a])=>id!==profile&&!a.isAdmin&&!a.pendingAdmin);
  if(!candidates.length)block('p','Belum ada pemain non-admin.',g);
  for(const [id] of candidates){const b=snippet('Jadikan Admin \u00b7 '+id,()=>{if(!rateOk('adminGive'))return;const accs=readLocal(accountsKey,{});if(accs[id]){accs[id].pendingAdmin=true;localStorage.setItem(accountsKey,JSON.stringify(accs));toast(`${id} ditunjuk sebagai Admin. Ia wajib daftar ulang akun admin baru saat login.`);renderPanel();}});g.append(b);}}}
}
const recipes=[['Bekal energi',{Salt:1,Wood:1},()=>state.snacks++],['Umpan',{Clay:2,Wood:1},()=>state.bait++,()=>state.bait<4],['Joran kayu',{Wood:3,Copper:2},()=>setTier('rod',0,(byIsland('rod')[0]||0)+1),()=>(byIsland('rod')[0]||0)<3],['Beliung tembaga',{Stone:3,Copper:2},()=>setTier('pick',0,(byIsland('pick')[0]||0)+1),()=>(byIsland('pick')[0]||0)<3],['Kepiting penunjuk',{Coral:1,Wood:2},()=>state.pet=true,()=>!state.pet]];
let craftTab='Resep';
function upgradeReq(kind,tier){const needRarity=clamp(Math.floor(tier/2),0,5);const pool=minerals.filter(m=>m.r===needRarity);return {mineral:pool[Math.min(pool.length-1,Math.max(0,tier%pool.length))],need:2+Math.floor(tier/3),price:0};}
function upgradeCost(kind,i,t){return Math.round(gearPrice(kind,i,t)*.6);}
function gearUpgradePanel(body,grid){
 const i=toolIsland;for(const kind of ['rod','pick']){const cur=byIsland(kind)[i]||0,cap=capFor(kind,i),next=cur+1;
  if(next>cap){row(grid,`${gearName(kind)} ${islandNames[i].slice(6)}`,'Tier maksimum',`Tier ${cur}/${cap}`,0);continue;}
  const now=gear(kind,{islandId:i,tier:cur}),nx=gear(kind,{islandId:i,tier:next}),req=upgradeReq(kind,next),cost=upgradeCost(kind,i,next),have=state.inv[req.mineral.name]?.n||0,skill=kind==='rod'?'f':'m',lv=gearReq(kind,i,next),ok=have>=req.need&&state.money>=cost&&state[skill].level>=lv;
  const el=row(grid,`${nx.name} \u00b7 ${nx.tag||tiers[nx.r]}`,`Tier ${cur} \u2192 ${next}` ,`${gearText(kind,now)} \u2192 ${gearText(kind,nx)} \u00b7 ${req.need}x ${req.mineral.name} (${have}/${req.need}) + ${priceFmt(cost)}${state[skill].level<lv?` \u00b7 Butuh Lv. ${lv}`:''}`,nx.r,snippet('Upgrade',()=>{if(!ok)return;if(!rateOk('craft'))return;const slot=state.inv[req.mineral.name];slot.value=Math.floor(slot.value*(slot.n-req.need)/slot.n);slot.n-=req.need;if(!slot.n)delete state.inv[req.mineral.name];spendMoney(cost);setTier(kind,i,next);state.count.craft=(state.count.craft||0)+1;questBump('craft',1);changed(`${nx.name} berhasil di-upgrade.`,'level');},!ok));
 }
}
function extras(body){
 const grid=document.createElement('div');grid.className='cards';body.append(grid);
 if(menu==='islands'){
  const p=endgameProgress(),openNirwana=state.endgame?.unlocked||false;
  islandNames.forEach((name,i)=>{const unlocked=state.unlocked.includes(i)||(i===11&&openNirwana),r=repOf(i),rep=r.points||0,lv=r.level||1;
   const landmark=islandLandmarks[i],mining=miningLevel(i)?`Tambang Lv. ${miningLevel(i)}`:'Tambang tanpa syarat level';
   const details=unlocked?`${state.visits[i]||0} kunjungan · ${state.scores[`pulau:${i}:ikan`]||0} ikan · ${state.scores[`pulau:${i}:tambang`]||0} batu · Rep ${rep}${lv<10?` / ${REP_THRESH[lv]}`:''}`:`Akses pulau: memancing atau menambang Lv. ${islandLevels[i]}`;
   const target=state.waypoint===i;
   row(grid,name,unlocked?`Dikunjungi · Rep Lv. ${lv}`:`Akses Lv. ${islandLevels[i]}`,`${landmark} · ${mining} · ${details}`,Math.min(8,i),snippet(target?'Waypoint aktif':'Arahkan',()=>{state.waypoint=i;save();panel.close();},target));});
  row(grid,'Laut Dalam','Ekspedisi','Gunakan kapal besar ke utara Pulau Batu (0, -160).',6);
  block('p',`Monumen Nusantara: ${p.have}/${ENDGAME_NEED} mineral Mythic \u00b7 ${openNirwana?'Pulau Nirwana terbuka!':'belum selesai'}`,body);return;}
 if(menu==='ranking'){block('p','Peringkat hanya membandingkan profil yang tersimpan di browser ini.',body);const all=['',...Object.keys(readLocal(accountsKey,{}))].map(id=>({id,s:id===profile?state:readLocal(id?`${key}:${id}`:key,{})}));all.sort((a,b)=>(b.s.money||0)-(a.s.money||0));for(const [i,{id,s}] of all.entries())row(grid,`${i<3?'#'+(i+1):i+1+'.'} ${id||'Tamu'}`,`${priceFmt(s.money||0)}`, `${s.count?.catch||0} ikan \u00b7 ${s.count?.mine||0} batu \u00b7 Lv. ${s.f?.level||1}/${s.m?.level||1} \u00b7 ${s.titles?.active||'Pendatang'}`);return;}
 if(menu==='craft'){
  chips(body,['Resep','Upgrade Gear'],craftTab,v=>craftTab=v);
  const select=selectOf('Pilih pulau',islandChoices(state.unlocked));select.value=toolIsland;select.onchange=()=>{toolIsland=+select.value;renderPanel();};grid.append(select);
  if(craftTab==='Upgrade Gear'){gearUpgradePanel(body,grid);return;}
  for(const [name,needs,make,available=()=>true] of recipes){const ok=available()&&Object.entries(needs).every(([n,q])=>(state.inv[n]?.n||0)>=q);row(grid,name,available()?'Resep':'Batas tercapai',Object.entries(needs).map(([n,q])=>`${state.inv[n]?.n||0}/${q} ${n}`).join(' \u00b7 '),0,snippet('Buat',()=>{if(!ok)return;if(!rateOk('craft'))return;for(const [n,q] of Object.entries(needs)){const slot=state.inv[n];slot.value=Math.floor(slot.value*(slot.n-q)/slot.n);slot.n-=q;if(!slot.n)delete state.inv[n];}make();state.count.craft=(state.count.craft||0)+1;questBump('craft',1);changed(`${name} berhasil dibuat.`);},!ok));}return;}
 if(menu==='aquarium'){
  const total=Object.values(state.aquarium).reduce((n,it)=>n+it.n,0);block('p',`${total}/12 ikan dipamerkan \u00b7 lihat akuarium di dekat toko Joran Wayan.`,body);
  const transfer=(from,to,id)=>{const a=from[id];if(!a)return;const value=Math.round(a.value/a.n),kg=a.kgTotal/a.n;const b=to[id]??={...a,n:0,value:0,kgTotal:0};b.n++;b.value+=value;b.kgTotal+=kg;a.n--;a.value-=value;a.kgTotal-=kg;if(!a.n)delete from[id];save();renderPanel();};
  for(const [id,it] of Object.entries(state.aquarium))row(grid,it.name,tiers[it.r],`${it.n} dipamerkan \u00b7 ${it.size}`,it.r,snippet('Kembalikan',()=>transfer(state.aquarium,state.inv,id)));
  for(const [id,it] of Object.entries(state.inv))if(it.kind==='Fish')row(grid,it.name,tiers[it.r],`${it.n} di inventaris \u00b7 ${it.size}`,it.r,snippet('Pamerkan',()=>transfer(state.inv,state.aquarium,id),total>=12));
  if(!grid.children.length)block('p','Tangkap ikan dulu untuk mengisi akuarium.',grid);
 }
}

/* ---- Chat: Global, Server, Caught ---- */
let chatTab='Global';
function chatStore(){return readLocal('pismine-chat',{});}
function chatList(tab){
  const store=chatStore();
  if(tab==='Global')return store.global||[];
  if(tab==='Server'){const sid=(readLocal(accountsKey,{})[profile]||{}).serverId||'S1';return store[sid]?.server||[];}
  return state.chat?.caught||[];
}
function pushCaughtChat(user,item){
  state.chat??={global:[],server:[],caught:[],rate:{}};
  const who=user||profile||'Tamu';const entry={user:who,text:`[${who}] ${item.name} \u00b7 ${tiers[item.r]} \u00b7 ${item.size||'-'} \u00b7 ${Number(item.kg||0).toFixed(2)} Kg`,at:nowMs()};
  state.chat.caught=[...(state.chat.caught||[]),entry].slice(-100);
  save();
}
function renderChat(body){
  block('p','Chat Global (semua pemain), Server (grup servermu), dan Caught (tangkapan langka, read-only).',body);
  chips(body,['Global','Server','Caught'],chatTab,v=>{chatTab=v;});
  const list=chatList(chatTab);
  const box=document.createElement('div');box.className='cards';body.append(box);
  if(!list.length)block('p','Belum ada data.',box);
  for(const m of list.slice(-100)){const el=document.createElement('article');el.className='card';const strong=document.createElement('strong');strong.textContent=m.user;const small=document.createElement('small');small.textContent=`${m.text} \u00b7 ${new Date(m.at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}`;el.append(strong,small);box.append(el);}
  if(chatTab==='Caught'){block('p','Tab Caught tidak memiliki input chat. Item rarity Secret+ otomatis tercatat di sini.',body);return;}
  const input=document.createElement('input');input.placeholder='Tulis pesan...';input.maxLength=200;input.setAttribute('aria-label','Pesan chat');
  const send=()=>{const text=input.value.trim();if(!text)return;
    if(!rateOk('chat'))return;
    const entry={user:profile||'Tamu',text,at:nowMs()};
    const store=chatStore();
    if(chatTab==='Global'){store.global=[...(store.global||[]),entry].slice(-100);}
    else{const sid=(readLocal(accountsKey,{})[profile]||{}).serverId||'S1';const b=store[sid]||(store[sid]={server:[]});b.server=[...(b.server||[]),entry].slice(-100);}
    localStorage.setItem('pismine-chat',JSON.stringify(store));
    input.value='';save();renderPanel();
  };
  input.addEventListener('keydown',ev=>{if(ev.key==='Enter')send();});
  const wrap=document.createElement('div');wrap.className='chips';wrap.append(snippet('Kirim',send));body.append(input,wrap);
  block('p','Rate limit: 1 pesan per 3 detik. Maksimal 100 pesan per tab.',body);
}
