let toastTimer,bubbleTimer,menu='',category='Fish',shopTab='Fishing Shop',near=null,snapshot=null,questTab='Misi';
var panel=window.panel||(window.panel=document.getElementById('panel'));
if(!panel.showModal){panel.showModal=function(){this.setAttribute('open','');this.classList.add('modal-fallback');};panel.close=function(){this.removeAttribute('open');this.classList.remove('modal-fallback');};try{Object.defineProperty(panel,'open',{get:function(){return this.hasAttribute('open');},configurable:true});}catch(e){}}
panel.addEventListener('keydown',event=>{if(event.key==='Escape'&&panel.open){event.preventDefault();panel.close();}});
const priceFmt=n=>'Rp '+Math.floor(n).toLocaleString('id-ID');
const isSellable=it=>it&&(it.kind==='Fish'||it.kind==='Minerals');
function applyHud(){const h=state.hud||{showStats:true,showQuest:true,showMinimap:true};const st=document.querySelector('.stats'),q=document.querySelector('.quest'),mm=document.getElementById('minimap');if(st)st.style.display=h.showStats===false?'none':'';if(q)q.style.display=h.showQuest===false?'none':'';if(mm)mm.style.display=h.showMinimap===false?'none':'';}
const needed=t=>50+t.level*20;
function save(){if(!profile)return;if(snapshot)snapshot();try{const raw=JSON.stringify(state);if(typeof writeBackup==='function')writeBackup(raw);localStorage.setItem(saveKey(),raw);}catch{$('saveLabel').textContent='Tidak dapat menyimpan';}}
/* keep progress safe when the tab closes or the phone switches apps */
window.addEventListener('pagehide',()=>{try{if(profile)save();}catch(err){}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){try{if(profile)save();}catch(err){}}});
let audio=null;
function tone(kind){try{if(typeof sfxOn==='function'&&!sfxOn())return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio??=new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime,[a,b]=({cast:[410,220],bite:[620,920],hit:[155,75],sell:[420,650],buy:[520,780],level:[510,1020],fanfare:[523,1046],deny:[220,160],gold:[880,1320]})[kind]||[440,440];osc.frequency.setValueAtTime(a,t);osc.frequency.exponentialRampToValueAtTime(b,t+.13);g.gain.setValueAtTime(.07,t);g.gain.exponentialRampToValueAtTime(.001,t+.19);osc.connect(g);g.connect(audio.destination);osc.start(t);osc.stop(t+.2);}catch{}}
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3600);}
function say(message){$('bubble').textContent=message;$('bubble').hidden=false;clearTimeout(bubbleTimer);bubbleTimer=setTimeout(()=>$('bubble').hidden=true,3500);}
function flash(){const f=$('fade');f.hidden=false;f.style.transition='none';f.style.opacity='.55';requestAnimationFrame(()=>{f.style.transition='opacity .45s';f.style.opacity='0';setTimeout(()=>f.hidden=true,480);});}
function progress(index=state.q){const q=quests[index];return q?Math.min(q[2],q[3]==='level'?state.f.level:q[3]==='islands'?state.unlocked.length:state.count[q[3]]??state.scores[q[3]]??0):0;}
function repLevel(i){return state.reputation?.[i]?.level||1;}
function hud(){
  $('money').textContent=priceFmt(state.money);
  for(const kind of ['fish','mine']){const el=$(kind+'Pity'),spec=pitySpecs[kind],keys=pityKeys[kind],n=state.pity[kind].count,max=spec[0][1];el.textContent=`Pity ${kind==='fish'?'ikan':'tambang'}: ${n}/${max}`;el.style.setProperty('--p',100*n/max+'%');el.style.setProperty('--pc',n>=spec[0][3]?'#ef7770':n>=spec[0][2]?'#ebbc63':'#708895');el.title=`Rare+ dijamin dalam ${max-n+1} hasil \u00b7 Epic+ ${state.pity[keys[1]].count}/${spec[1][1]} \u00b7 Legendary+ ${state.pity[keys[2]].count}/${spec[2][1]}`;}
  const rs=gear('rod'),ps=gear('pick');$('statDetail').textContent=`Joran \u00b7 ${gearText('rod',rs)} | Beliung \u00b7 ${gearText('pick',ps)}`;
  const skin=activeSkin();if(skin)$('statDetail').textContent+=` \u00b7 Skin ${skin.name}`;
  for(const s of ['f','m']){const t=state[s];$(s+'l').textContent=`Lv. ${t.level} \u00b7 ${t.xp}/${needed(t)} EXP`;$(s+'x').style.width=`${100*t.xp/needed(t)}%`;}
  $('energy').textContent=`${Math.floor(state.energy)} / 100`;$('en').style.width=`${state.energy}%`;
  $('titleLine').textContent=`Title: ${state.titles?.active||'Pendatang'} \u00b7 Diamond: ${state.diamond||0}`;
  const q=quests[state.q],p=progress();$('qnum').textContent=q?`Misi aktif \u00b7 0${state.q+1}`:'Rangkaian selesai';$('qname').textContent=q?.[0]||'Nelayan Nusantara';$('qgoal').textContent=q?(p>=q[2]?'Ambil hadiah':q[1]):'Semua misi tuntas';$('qprogress').textContent=q?`${p}/${q[2]}`:`${quests.length}/${quests.length}`;$('qb').style.width=`${q?100*p/q[2]:100}%`;const c=state.activeContract;if(c&&state.contracts[c.k]){const n=clamp(contractScore(c.name)-state.contracts[c.k].start,0,c.goal);$('qnum').textContent='Kontrak aktif';$('qname').textContent=c.name;$('qgoal').textContent=n>=c.goal?'Temui pemberi kontrak':'Target kontrak';$('qprogress').textContent=`${n}/${c.goal}`;$('qb').style.width=100*n/c.goal+'%';}
  const banner=$('eventBanner'),ev=activeEvent();if(banner){if(ev){banner.hidden=false;banner.textContent=`[${ev.name.replace('Event ','')}] ${ev.name} \u00b7 ${ev.desc} \u00b7 s/d ${ev.endLabel}`;}else banner.hidden=true;}
}
function gain(skill,n){const t=state[skill];t.xp+=n;while(t.xp>=needed(t)){t.xp-=needed(t);t.level++;tone('level');toast(`${skill==='f'?'Memancing':'Menambang'} naik ke level ${t.level}!`);if(typeof onProgress==='function')onProgress();}}
function put(item,qty=1){const id=item.kind==='Fish'?`${item.name} / ${item.size}`:item.name;state.inv[id]??={...item,n:0,kgTotal:0,value:0};const slot=state.inv[id];slot.n+=qty;slot.kgTotal+=(item.kg||0)*qty;slot.value+=item.price*qty;}
const snippet=(label,click,disabled=false)=>{const b=document.createElement('button');b.type='button';b.className='buy';b.textContent=label;b.disabled=disabled;b.onclick=click;return b;};
function row(parent,title,tag,desc,r=0,button){const el=document.createElement('article');el.className='card';el.innerHTML=`<strong></strong><span class="rarity"></span><small></small>`;el.children[0].textContent=title;el.children[1].textContent=tag;el.children[1].style.setProperty('--rarity',colors[r]);el.children[2].textContent=desc;el.title=`${title} \u00b7 ${tag} \u00b7 ${desc}`;if(button)el.append(button);parent.append(el);return el;}
function block(tag,text,where){const el=document.createElement(tag);el.textContent=text;where.append(el);return el;}
function chips(parent,list,active,choose){const el=document.createElement('div');el.className='chips';for(const c of list){const b=snippet(c,()=>{choose(c);renderPanel();});b.className='chip'+(c===active?' on':'');el.append(b);}parent.append(el);}
function addMoney(n){state.money+=n;state.totalMoneyEarned=(state.totalMoneyEarned||0)+Math.max(0,n);}
function spendMoney(n){if(state.money<n)return false;state.money-=n;return true;}
function sell(id,all=false){if(near?.role!=='market'){toast('Temui Bu Sari di Pasar Kampung untuk menjual.');return;}if(!rateOk('sellItem'))return;const item=state.inv[id];if(!item||!isSellable(item)||state.favorites[id])return;const count=all?item.n:1,unit=item.value/item.n,mult=marketMult(item),bonus=1+sellBonus(near.island||0),revenue=Math.round(unit*count*mult*bonus);item.kgTotal*=1-count/item.n;item.n-=count;item.value-=unit*count;if(!item.n)delete state.inv[id];addMoney(revenue);if(item.kind==='Fish')state.count.sale+=count;record('Jual Ikan',count);questBump('sell',count);changed(`${count} \u00b7 ${item.name} terjual \u00b7 ${priceFmt(revenue)}`,'sell');}
const contractTypes=[['Tin',10,'m'],['Copper',15,'m'],['Rare+',3,'f'],['Diamond',3,'m'],['Perfect',5,'m'],['Teri',5,'f'],['Level Memancing',3,'f'],['Level Menambang',3,'m'],['Ikan Besar',4,'f'],['Batu Pecah',6,'m'],['Jual Ikan',8,'f'],['Tangkapan Malam',3,'f']];
const contractScore=name=>name==='Level Memancing'?state.f.level:name==='Level Menambang'?state.m.level:name==='Batu Pecah'?state.count.mine:name==='Jual Ikan'?state.count.sale:state.scores[name]||0;
function renderContracts(body){
 const npc=near;if(!npc){block('p','Dekati NPC untuk melihat kontraknya.',body);return;}const island=npc.island||0;
 block('p',`${npc.name}: ${npc.dialog}`,body);const cards=document.createElement('div');cards.className='cards';body.append(cards);
 const i=(npc.index+island)%contractTypes.length,day=new Date().toLocaleDateString('sv-SE'),modes=repLevel(island)>=5?['Kontrak NPC','Harian','Berulang','Lokal']:['Kontrak NPC','Harian','Berulang'];
 for(const mode of modes){
  const [name,goal,skill]=contractTypes[(i+(mode==='Harian'?2:mode==='Berulang'?4:mode==='Lokal'?1:0))%contractTypes.length];const k=`${npc.index}:${mode}${mode==='Harian'?day:''}`;
  const current=contractScore(name),existing=state.contracts[k],done=existing?.done,amount=existing?Math.max(0,current-existing.start):0,reward=Math.round((50+goal*8+island*40)*(mode==='Lokal'?2:1));
  row(cards,`${mode} \u00b7 ${name}`,done?'Selesai':`${Math.min(amount,goal)}/${goal}`,`${priceFmt(reward)} \u00b7 ${20+island*5} EXP \u00b7 1 bekal energi${mode==='Lokal'?' \u00b7 Reputasi 5+':''}`,0,snippet(done?'Diklaim':!existing?'Terima':'Ambil hadiah',()=>{
   if(!existing){state.contracts[k]={start:current};state.activeContract={k,name,goal,npc:npc.name};}else if(amount>=goal){if(!rateOk('dailyClaim'))return;addMoney(reward);state.snacks++;gain(skill,20+island*5);addRep(island,10);state.count.contracts=(state.count.contracts||0)+1;record('Kontrak',1);questBump('contract',1);if(mode==='Berulang')state.contracts[k]={start:current};else {existing.done=true;if(state.activeContract?.k===k)state.activeContract=null;}toast('Kontrak selesai \u00b7 uang, EXP, dan bekal diterima.');}
   changed('Kontrak diperbarui.','buy');},done||!!existing&&amount<goal));
 }
 if(npc.role==='quest')body.append(snippet('Lihat rangkaian misi',()=>openMenu('quest')));
}
const offers={
 'Fishing Shop':[['bait','Umpan',60,'f','Ikan menyambar lebih cepat dan lebih sering langka.']],
 'Mining Shop':[],
 'Perlengkapan':[['snacks','Bekal energi',25,'','Pulihkan 40 energi.'],['boat','Perahu kayu',220,'','Naik dan kemudikan dari dermaga.'],['ship','Kapal besar',1400,'','Buka eksplorasi Laut Dalam dan berlayar lebih cepat.']]
};
function shopAccess(){return {rod:'Fishing Shop',mine:'Mining Shop',general:'Perlengkapan'}[near?.role];}
const panelTitles={inventory:'Inventaris',quest:'Misi Kampung',journal:'Jurnal Memancing',shop:'Toko Kampung',market:'Pasar Hasil',settings:'Pengaturan',account:'Akun Lokal',contracts:'Papan Kontrak',aquarium:'Akuarium',craft:'Bengkel Kerajinan',ranking:'Rekor Lokal',islands:'Peta Kepulauan',skins:'Toko Skin',tutorial:'Panduan PisMine',admin:'Admin Panel',redeem:'Kode Redeem',achievements:'Achievement',titles:'Title',daily:'Hadiah Harian',endgame:'Endgame \u00b7 Monumen Nusantara',leaderboard:'Leaderboard Global',event:'Event Aktif',server:'Server',diamond:'Beli Diamond',chat:'Chat'};
function renderPanel(){
  const body=$('panelBody');body.replaceChildren();
  $('panelTitle').textContent=panelTitles[menu]||'PisMine';
  if(menu==='tutorial'){renderTutorialPanel(body);return;}
  if(['aquarium','craft','ranking','islands'].includes(menu)){extras(body);return;}
  if(menu==='skins'){renderSkins(body);return;}
  if(menu==='admin'){adminPanel(body);return;}
  if(menu==='account'){accountPanel(body);return;}
  if(menu==='contracts'){renderContracts(body);return;}
  if(menu==='redeem'){renderRedeem(body);return;}
  if(menu==='achievements'){renderAchievements(body);return;}
  if(menu==='titles'){renderTitles(body);return;}
  if(menu==='daily'){renderDaily(body);return;}
  if(menu==='endgame'){renderEndgame(body);return;}
  if(menu==='leaderboard'){renderLeaderboard(body);return;}
  if(menu==='event'){renderEventPanel(body);return;}
  if(menu==='server'){renderServerPanel(body);return;}
  if(menu==='diamond'){renderDiamond(body);return;}
  if(menu==='chat'){renderChat(body);return;}
  if(menu==='settings'){
   block('p','Kualitas grafis',body);chips(body,['Performance','Low','Medium','HD','Ultra'],graphics||'Medium',v=>{graphics=state.quality=v;applyGraphics();save();});
   block('p','Mode kontrol (analog)',body);chips(body,['Dinamis','Klasik','Tap'],({dynamic:'Dinamis',classic:'Klasik',tap:'Tap'})[(state.controls&&state.controls.mode)||'dynamic'],v=>{state.controls={mode:v==='Dinamis'?'dynamic':v==='Klasik'?'classic':'tap'};if(typeof applyControlMode==='function')applyControlMode();save();});
   block('p','Audio',body);chips(body,[(state.audio&&state.audio.bgm===false?'BGM: Off':'BGM: On'),(state.audio&&state.audio.sfx===false?'SFX: Off':'SFX: On')],'',v=>{state.audio=state.audio||{bgm:true,sfx:true};if(v.indexOf('BGM')===0)state.audio.bgm=state.audio.bgm===false;else state.audio.sfx=state.audio.sfx===false;if(typeof applyAudio==='function')applyAudio();save();renderPanel();});
   block('p',profile?`Akun \u00b7 ${profile}`:'Belum masuk',body);
   block('p','Tampilan HUD',body);
   const hudRow=document.createElement('div');hudRow.className='chips';
   const H=state.hud||(state.hud={showStats:true,showQuest:true,showMinimap:true});const hudBtn=(label,key)=>{const b=snippet(`${H[key]?'Sembunyikan':'Tampilkan'} ${label}`,()=>{H[key]=!H[key];applyHud();save();renderPanel();});b.className='chip'+(H[key]?' on':'');hudRow.append(b);};
   hudBtn('Stats','showStats');hudBtn('Quest','showQuest');hudBtn('Minimap','showMinimap');
   body.append(hudRow);
   const nav=document.createElement('div');nav.className='chips';
   const go=[['Akun','account'],['Hadiah Harian','daily'],['Achievement','achievements'],['Title','titles'],['Endgame','endgame'],['Leaderboard','leaderboard'],['Redeem','redeem'],['Event','event'],['Server','server'],['Peta pulau','islands'],['Akuarium','aquarium'],['Crafting','craft'],['Rekor lokal','ranking'],['Toko Skin','skins'],['Tutorial','tutorial'],['Chat','chat']];
   if(isAdmin())go.push(['Admin','admin']);
   for(const [label,m] of go){const b=snippet(label,()=>openMenu(m));b.className='chip';nav.append(b);}
   body.append(nav);
   return;
  }
  if(menu==='inventory'){chips(body,['Fish','Minerals','Tools','Miscellaneous'],category,c=>category=c);chips(body,['Akuarium','Crafting','Toko Skin'],'',v=>{menu=v==='Akuarium'?'aquarium':v==='Crafting'?'craft':'skins';});}
  if(menu==='shop'){chips(body,['Fishing Shop','Mining Shop','Perlengkapan','Diamond'],shopTab,c=>shopTab=c);if(shopTab==='Diamond'){renderDiamond(body);return;}}
  if(menu==='market'){
   block('p',`${near?.name||'Pedagang'} membeli hasil laut dan tambang.`,body);body.append(snippet('Kontrak pedagang',()=>openMenu('contracts')));
   const sellable=Object.entries(state.inv).filter(([id,it])=>isSellable(it)&&!state.favorites[id]);
   const sellAll=snippet('Jual Semua',()=>{if(near?.role!=='market')return;if(!rateOk('sellItem'))return;const items=Object.entries(state.inv).filter(([id,it])=>isSellable(it)&&!state.favorites[id]);if(!items.length){toast('Tidak ada hasil untuk dijual.');return;}const mult=marketMult,bonus=1+sellBonus(near.island||0);let total=0;for(const [id,it] of items){total+=Math.round(it.value*mult(it)*bonus);if(it.kind==='Fish'){const sale=it.n;state.count.sale+=sale;questBump('sell',sale);}delete state.inv[id];}addMoney(total);changed(`${items.length} slot terjual \u00b7 ${priceFmt(total)}`,'sell');},near?.role!=='market'||!sellable.length);
   const sellRow=document.createElement('div');sellRow.className='chips';sellRow.append(sellAll);body.append(sellRow);
   block('p',state.favorites&&Object.keys(state.favorites).length?'Item bertanda Favorit tidak ikut terjual.':'Tandai Favorit di Inventaris agar tidak ikut terjual.',body);
  }
  if(menu==='quest'){chips(body,['Misi','Harian','Mingguan'],questTab,v=>{questTab=v;});}
  if(menu==='journal'){
   $('panelTitle').textContent=journalTab==='Fish'?'Jurnal Memancing':'Jurnal Tambang';chips(body,['Fish','Minerals'],journalTab,v=>journalTab=v);
   block('p',journalTab==='Fish'?`${Object.keys(state.journal).length}/${fish.length} ikan ditemukan \u00b7 koleksi memberi bonus tangkapan.`:`${Object.keys(state.oreBook).length}/${minerals.length} mineral ditemukan.`,body);
  }
  if(menu==='inventory'||menu==='journal'||menu==='market')filters(body);
  const grid=document.createElement('div');grid.className='cards';body.append(grid);
  if(menu==='inventory'||menu==='market'){
    if(menu==='inventory'&&category==='Tools')toolsPanel(grid);
    else if(menu==='inventory'&&category==='Miscellaneous')row(grid,'Bekal energi','Common',`${state.snacks} tersedia \u00b7 +40 energi`,0,snippet('Pakai',()=>{if(!state.snacks||state.energy>=100)return;state.snacks--;state.energy=Math.min(100,state.energy+40);questBump('snack',1);changed('Energi dipulihkan.');},!state.snacks||state.energy>=100));
    else{
      let found=false;const mult=marketMult;
      for(const [id,it] of Object.entries(state.inv).sort((a,b)=>a[1].name.localeCompare(b[1].name,'id')||b[1].r-a[1].r||b[1].n-a[1].n))if((menu==='market'||it.kind===category)&&matches(it.name,it.r)){found=true;const eff=Math.round(it.value/it.n*mult(it)*(near?.island?1+sellBonus(near.island):1));const fav=!!state.favorites[id];
       const card=row(grid,`${fav?'[Fav] ':''}${it.name}`,`${tiers[it.r]} ${trendArrow(it.name)}`,`${it.n} buah \u00b7 ${it.size?it.size+' \u00b7 '+(it.kgTotal/it.n).toFixed(2)+' kg rata-rata \u00b7 ':''}${priceFmt(eff)}/buah${fav?' \u00b7 Favorit':''}`,it.r);
       const acts=document.createElement('div');acts.className='chips';
       acts.append(snippet(fav?'Lepas Favorit':'Tandai Favorit',()=>{if(state.favorites[id])delete state.favorites[id];else state.favorites[id]=true;save();renderPanel();}));
       if(menu==='inventory'&&isSellable(it))acts.append(snippet('Jual 1',()=>sell(id,false),near?.role!=='market'||fav));
       card.append(acts);}
      if(!found)block('p',menu==='market'?'Belum ada hasil untuk dijual.':'Belum ada item di kategori ini.',grid);
      if(found&&menu==='inventory'&&near?.role!=='market')block('p','Jual hasil kepada Bu Sari di pasar.',body);
    }
  }
  if(menu==='quest'&&questTab==='Harian'){renderQuestList(body,grid,state.dailyQuests,'Harian');}
  else if(menu==='quest'&&questTab==='Mingguan'){renderQuestList(body,grid,state.weeklyQuests,'Mingguan');}
  else if(menu==='quest'){
   if(state.activeContract){const c=state.activeContract,t=state.contracts[c.k];row(grid,c.name,`${Math.min(c.goal,contractScore(c.name)-t.start)}/${c.goal}`,`Kontrak dari ${c.npc||'warga'}`,1);}
   quests.forEach(([name,goal,target,,reward,skill],i)=>{
    const locked=i>state.q, done=i<state.q;
    row(grid,`${i+1}. ${name}`,done?'Selesai':locked?'Terkunci':`${progress(i)}/${target}`,`${goal} \u00b7 ${priceFmt(reward)} + 20 EXP ${skill==='f'?'pancing':'tambang'}`,done?1:0,i===state.q?snippet('Ambil hadiah',()=>{if(progress(i)<target)return;addMoney(reward);state.q++;gain(skill,20);addRep(0,15);changed(`Misi selesai: ${name} \u00b7 ${priceFmt(reward)}`);},progress(i)<target):null);
   });
  }
  if(menu==='journal'){const list=journalTab==='Fish'?[...fish,...exclusiveFish,...caveFish,...bossFish]:minerals;
   for(const f of list)if(matches(f.name,f.r)){
    const item=journalTab==='Fish'?state.journal[f.name]:state.oreBook[f.name];let tag=tiers[f.r];if(f.excl)tag+=` \u00b7 Eksklusif ${islandNames[f.island].slice(6)}`;if(f.cave)tag+=' \u00b7 Ikan Gua';if(f.boss!==undefined)tag+=' \u00b7 Boss';
    row(grid,f.name,tag,journalTab==='Fish'?`${item?`${item.n} tertangkap \u00b7 Rekor ${item.max.toFixed(2)} kg`:'Belum ditemukan'} \u00b7 Bonus +${(f.excl?10:f.bonus)}% ${f.skill==='xp'?'EXP':'harga ikan'}`:`${item?`${item} diperoleh`:'Belum ditemukan'} \u00b7 ${priceFmt(f.base)} \u00b7 ${f.xp} EXP`,f.r);
   }
  }
  if(menu==='shop'){
    body.append(snippet('Toko Skin \u00b7 Diamond',()=>openMenu('skins')));
    const local=shopAccess()===shopTab,region=local?(near.island||0):0,disc=1-repDiscount(region);if(local)body.append(snippet('Kontrak '+near.name,()=>openMenu('contracts')));
    block('p',local?`Pilih perlengkapan yang tersedia. Diskon reputasi pulau: ${Math.round((1-disc)*100)}%.`:`Datangi ${shopTab==='Fishing Shop'?'Pak Wayan di toko pancing':shopTab==='Mining Shop'?'Pak Jaya di toko tambang':'Mbak Rani di toko umum'} untuk membeli.`,body);
    if(shopTab!=='Perlengkapan')tierShop(grid,shopTab==='Fishing Shop'?'rod':'pick',region,local);
    for(const [id,name,base,skill,desc] of offers[shopTab]){
      const stage=skill?state[id]:0,cap=[10,12,14,15,15][region],floor=[1,7,11,15,15][region],next=Math.max(floor,stage+1),cost=Math.round(base*(skill?next+region:1)*disc),req=Math.max(1,Math.ceil((next-1)*.62)+region),unlocked=id==='ship'?state.boat&&state.f.level>=5:!skill||state[skill].level>=req,owned=(id==='boat'||id==='ship')&&state[id],max=skill&&(stage>=cap||next>cap);
      const compared=skill&&id!=='bait'?` ${gearText(id,gear(id,stage))} \u00b7 ${gearText(id,gear(id,next))}.`:'';
      row(grid,name,skill?`Tingkat ${stage}/${cap} \u00b7 Syarat Lv. ${req}`:'Perlengkapan',desc+compared,0,snippet(owned?'Dimiliki':max?'Tingkat maksimum':!unlocked?id==='ship'?'Butuh perahu dan Lv. Pancing 5':`Butuh level ${req}`:`Beli \u00b7 ${priceFmt(cost)}`,()=>{if(!local||state.money<cost||!unlocked||owned||max)return;if(!rateOk('buyItem'))return;spendMoney(cost);if(id==='boat'||id==='ship')state[id]=true;else if(skill){state[id]=next;state.islandGear[region+':'+id]=next;}else state[id]++;changed(`${name} dibeli.`);},!local||owned||max||!unlocked||state.money<cost));
    }
  }
}
function renderQuestList(body,grid,qs,label){
 const ensure=label==='Harian'?ensureDailyQuests:ensureWeeklyQuests;ensure();
 block('p',label==='Harian'?`Quest harian \u00b7 ${qs.date}`:`Quest mingguan \u00b7 mulai ${qs.weekStart}`,body);
 for(const q of qs.list){const ok=q.progress>=q.target;
  row(grid,q.name,`${Math.min(q.progress,q.target)}/${q.target}`,`${priceFmt(q.reward)}${q.exp?` + ${q.exp} EXP`:''}`,0,q.claimed?snippet('Diklaim',()=>{},true):q.done?snippet('Ambil hadiah',()=>{if(!rateOk('dailyClaim'))return;q.claimed=true;addMoney(q.reward);if(q.exp)gain(q.skill||'f',q.exp);if(q.rep)addRep(0,q.rep);changed(`Quest ${label.toLowerCase()} selesai \u00b7 ${priceFmt(q.reward)}`);}):snippet(ok?'Selesai':'Belum selesai',()=>{if(ok){q.done=true;renderPanel();}},!ok));
  q.done=q.progress>=q.target;if(!q.claimed&&q.done&&q.auto)q.done=true;
 }
}
let toolIsland=0;
function selectOf(label,choices){const el=document.createElement('select');el.setAttribute('aria-label',label);choices.forEach(([value,text])=>el.add(new Option(text,value)));return el;}
const islandChoices=(ids=islandNames.map((_,i)=>i))=>ids.map(i=>[i,islandNames[i]]);
function tierShop(grid,kind,i,local){
 const cap=capFor(kind,i),current=byIsland(kind)[i]||0,skill=kind==='rod'?'f':'m',disc=1-repDiscount(i);if(local)$('panelTitle').textContent=`Toko ${gearName(kind)} ${islandNames[i]}`;
 for(let t=0;t<=cap;t++){const g=gear(kind,{islandId:i,tier:t}),req=gearReq(kind,i,t),price=Math.round(gearPrice(kind,i,t)*disc),owned=t<=current,label=owned?'Dimiliki':state[skill].level<req?`Butuh Lv. ${kind==='rod'?'Pancing':'Tambang'} ${req}`:`Beli \u00b7 ${priceFmt(price)}`;
 row(grid,`${g.name} \u00b7 ${g.tag||tiers[g.r]}`,`Tier ${t}/${cap}`,`${gearText(kind,g)} \u00b7 ${priceFmt(price)}`,g.r,snippet(label,()=>{if(!local||owned||t!==current+1||state[skill].level<req||state.money<price)return;if(!rateOk('buyItem'))return;spendMoney(price);setTier(kind,i,t);changed(`${g.name} dibeli.`,'buy');},!local||owned||t!==current+1||state[skill].level<req||state.money<price));}
}
function toolsPanel(grid){
 const select=selectOf('Pilih pulau',islandChoices(state.unlocked));select.value=toolIsland;select.onchange=()=>{toolIsland=+select.value;renderPanel();};grid.append(select);
 for(const kind of ['rod','pick']){const eq=state[kind+'Equipped'],active=gear(kind);const skin=activeSkin(kind);row(grid,active.name+(skin?` \u00b7 ${skin.name}`:''),'Terpasang',gearText(kind,active),active.r);
 const equip=(v)=>{state[kind+'Equipped']=v;changed(`${gear(kind).name} dipasang.`,'buy');};for(let t=0;t<=(byIsland(kind)[toolIsland]||0);t++){const g=gear(kind,{islandId:toolIsland,tier:t}),on=eq?.islandId===toolIsland&&eq.tier===t;row(grid,g.name,`${islandNames[toolIsland]} \u00b7 Tier ${t}/${capFor(kind,toolIsland)}`,gearText(kind,g),g.r,snippet(on?'Dipakai':'Pakai',()=>equip({islandId:toolIsland,tier:t}),on));}
 for(const v of ['streamer','owner'])if(state[v+(kind==='rod'?'Rod':'Pick')]){const g=gear(kind,v);row(grid,g.name,tiers[g.r],`${v==='owner'?'Hanya untuk yang membangun dunia ini.':'Diberikan untuk penjelajah layar.'} ${gearText(kind,g)}`,g.r,snippet(eq===v?'Dipakai':'Pakai',()=>equip(v),eq===v));}}
 row(grid,'Umpan',`Tingkat ${state.bait}`,'Perlengkapan memancing');row(grid,'Perahu',state.boat?'Dimiliki':'Belum dibeli','Kendaraan laut');
}
function changed(message,sound='buy'){tone(sound);if(typeof onProgress==='function')onProgress();save();hud();if(panel.open)renderPanel();toast(message);const pane=$('panelBody');pane.animate?.([{opacity:.7,transform:'translateY(3px)'},{opacity:1,transform:'none'}],180);}
function openMenu(name){try{if(!panel.open)panel.showModal();menu=name;if(name==='shop'&&shopAccess())shopTab=shopAccess();renderPanel();}catch(err){console.error(err);toast('Menu gagal dibuka: '+(err.message||err));try{const b=$('panelBody');b.replaceChildren();block('p','Menu gagal dibuka: '+(err.message||err),b);}catch{}}}
document.addEventListener('click',e=>{const b=e.target&&e.target.closest?e.target.closest('[data-open]'):null;if(b){e.preventDefault();openMenu(b.dataset.open);}});
const hudEye=$('hudEye');if(hudEye)hudEye.onclick=()=>{const h=state.hud||(state.hud={showStats:true,showQuest:true,showMinimap:true});const anyOn=h.showStats||h.showQuest||h.showMinimap;h.showStats=h.showQuest=h.showMinimap=!anyOn;applyHud();save();toast(anyOn?'HUD disembunyikan.':'HUD ditampilkan.');};
addEventListener('pagehide',save);
$('close').onclick=()=>panel.close();panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();}});
