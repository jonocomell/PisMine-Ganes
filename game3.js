'use strict';
/* ===== game3.js - boot, login wajib, dunia 3D ===== */
function loadPercent(n,tip){$('loadProgress').value=n;$('loadNumber').textContent=n+'%';if(tip)$('loadTip').textContent=tip;}
const loadTimeout=setTimeout(()=>loadFailure('Three.js belum termuat. Periksa jaringan dan coba lagi.'),12000);
function loadFailure(message){clearTimeout(loadTimeout);clearInterval(loadingProgress);const loading=$('loading');loading.hidden=false;$('loadTip').textContent=message;if(!loading.querySelector('button')){const retry=document.createElement('button');retry.className='buy';retry.textContent='Muat ulang';retry.onclick=()=>location.reload();loading.append(retry);}}
const openedAt=performance.now(),tips=['Cari dermaga untuk melempar kail.','Ketuk lingkaran 1-6 saat menarik ikan.','Diamond dari tambang membuka skin.','Kunjungi pulau lain dengan perahu.'];
const loadingProgress=setInterval(()=>{const passed=performance.now()-openedAt;loadPercent(Math.min(92,10+Math.floor(passed/75)),tips[Math.floor(passed/1900)%tips.length]);},180);

/* ---------- Login wajib ---------- */
const OWNER={username:'gonzdev',pin:'030107',title:'Owner'};
function ensureOwnerAccount(){
  const accounts=readLocal(accountsKey,{});
  const salt=accounts[OWNER.username]?.salt||makeSalt();
  accounts[OWNER.username]={salt,hashPin:jsHash(OWNER.pin,salt),isAdmin:true,isOwner:true,pinOnly:true,title:OWNER.title,createdAt:accounts[OWNER.username]?.createdAt||nowMs(),serverId:accounts[OWNER.username]?.serverId||'S1'};
  localStorage.setItem(accountsKey,JSON.stringify(accounts));
  const servers=readLocal(serversKey,{});
  if(!servers.S1)servers.S1={id:'S1',players:[],createdAt:nowMs(),maxPlayers:6};
  if(!servers.S1.players.includes(OWNER.username))servers.S1.players.push(OWNER.username);
  localStorage.setItem(serversKey,JSON.stringify(servers));
}
ensureOwnerAccount();
let authMode='Player',playerMode='Login',started=false;
function setLoginTab(mode){
  authMode=mode;
  for(const x of $('loginTabs').children)x.classList.toggle('on',x.dataset.auth===mode);
  $('playerModes').hidden=mode!=='Player';
  $('loginPass').hidden=mode!=='Player';
  $('loginPass').required=mode==='Player';
  $('loginPin').hidden=mode!=='Admin';
  $('loginPin').required=mode==='Admin';
  $('loginPinConfirm').hidden=true;$('loginPinConfirm').required=false;
  $('loginSubmit').textContent=mode==='Admin'?'Masuk Admin / Owner':playerMode;
  $('loginStatus').textContent='';
  $('loginPass').placeholder=playerMode==='Login'?'Password (8-72 karakter)':'Password (8-72 karakter)';
  $('loginPin').placeholder='PIN 6 angka';
  $('loginPass').autocomplete=playerMode==='Login'?'current-password':'new-password';
}
function showLogin(){
  pendingUpgradeId='';
  $('loginTabs').hidden=false;$('playerModes').hidden=false;$('loginPinConfirm').hidden=true;$('loginPinConfirm').required=false;
  $('login').hidden=false;
  $('loginStatus').textContent='';
  $('serverInfo').textContent='';
  const g=$('guestMigrate');g.hidden=true;
  setLoginTab(authMode);
  try{const guest=readLocal(key,null);if(guest&&Object.keys(guest).length&&!localStorage.getItem(legacyKeys[0])){g.hidden=false;g.replaceChildren(block('p','Ditemukan save tamu lama. Salin progres itu ke akun baru setelah register.',g));}}catch{}
}
$('loginTabs').addEventListener('click',e=>{const b=e.target.closest('[data-auth]');if(!b)return;setLoginTab(b.dataset.auth);});
$('playerModes').addEventListener('click',e=>{const b=e.target.closest('[data-pmode]');if(!b)return;playerMode=b.dataset.pmode;for(const x of $('playerModes').children)x.classList.toggle('on',x===b);setLoginTab('Player');});
function validUsername(id){return /^[a-z0-9_]{3,20}$/.test(id);}
function startSession(id,flashMsg){
  profile=id;localStorage.setItem(profileKey,JSON.stringify(id));try{localStorage.setItem(lastAccountKey,id);}catch{}
  {const loaded=loadSave(id);state=loaded.state;if(loaded.recovered){flashMsg=(flashMsg?flashMsg+' ':'')+'Simpananmu dipulihkan dari cadangan otomatis.';}lastBackupAt=0;}
  const accNow=readLocal(accountsKey,{})[id]||{};
  if(accNow.isOwner){state.titles??={unlocked:['Pendatang'],active:'Pendatang'};if(!state.titles.unlocked.includes('Creator'))state.titles.unlocked.push('Creator');state.titles.active='Creator';}
  setFlash(flashMsg);
  $('login').hidden=true;
  launch();
}
async function playerAuth(id,password,status,submit){
  if(!validUsername(id)||password.length<8||password.length>72){status.textContent='Username (3-20 huruf/angka/_) atau password (8-72) tidak memenuhi syarat.';return;}
  if(!authRateOk(playerMode==='Login'?'login':'register',playerMode==='Login'?5:3,60000)){status.textContent='Terlalu cepat. Coba lagi sebentar.';return;}
  submit.disabled=true;status.textContent='Memproses...';
  try{
    const accounts=readLocal(accountsKey,{}),existing=Object.prototype.hasOwnProperty.call(accounts,id)?accounts[id]:null;
    if(playerMode==='Register'){
      if(existing)throw Error('Username sudah dipakai.');
      const salt=makeSalt();const serverId=pickServerForNewPlayer();
      accounts[id]={salt,hash:await localHash(password,salt),isAdmin:false,isOwner:false,title:'Pendatang',createdAt:nowMs(),serverId};
      localStorage.setItem(accountsKey,JSON.stringify(accounts));
      const servers=readLocal(serversKey,{});if(servers[serverId]&&!servers[serverId].players.includes(id))servers[serverId].players.push(id);localStorage.setItem(serversKey,JSON.stringify(servers));
      if(!localStorage.getItem(`${key}:${id}`)){const guest=readLocal(key,null);localStorage.setItem(`${key}:${id}`,JSON.stringify(guest&&Object.keys(guest).length?migrate(guest):fresh()));}
      submit.disabled=false;startSession(id,`Akun dibuat \u00b7 kamu di Server ${serverId}.`);return;
    }
    if(!existing||!existing.hash||await localHash(password,existing.salt)!==existing.hash)throw Error('Username atau password salah.');
    if(existing.pendingAdmin){submit.disabled=false;showAdminUpgrade(id);return;}
    submit.disabled=false;startSession(id,'Berhasil masuk.');
  }catch(error){status.textContent=error.message||'Akun tidak dapat disimpan.';submit.disabled=false;}
}
async function adminAuth(id,pin,status,submit){
  if(!/^[0-9]{6}$/.test(pin)){status.textContent='PIN harus 6 angka.';return;}
  if(!authRateOk('login',5,60000)){status.textContent='Terlalu cepat. Coba lagi sebentar.';return;}
  submit.disabled=true;status.textContent='Memproses...';
  try{
    const accounts=readLocal(accountsKey,{});
    const acc=accounts[id];
    let ok=false;
    if(acc&&(acc.isAdmin||acc.isOwner)){
      if(acc.pinOnly&&acc.hashPin){ok=acc.hashPin===jsHash(pin,acc.salt);}
      else if(acc.hash){ok=(await localHash(pin,acc.salt))===acc.hash;}
    }
    if(!ok)throw Error('Username atau PIN salah.');
    submit.disabled=false;startSession(id,acc.isOwner?'Berhasil masuk sebagai Owner.':'Berhasil masuk sebagai Admin.');
  }catch(error){status.textContent=error.message||'Username atau PIN salah.';submit.disabled=false;}
}
$('loginForm').addEventListener('submit',async e=>{
  e.preventDefault();
  if(pendingUpgradeId)return submitAdminUpgrade();
  const id=$('loginUser').value.trim().toLowerCase(),status=$('loginStatus'),submit=$('loginSubmit');
  if(authMode==='Admin')return adminAuth(id,$('loginPin').value.trim(),status,submit);
  return playerAuth(id,$('loginPass').value,status,submit);
});
/* ---------- Wajib daftar ulang akun Admin ---------- */
let pendingUpgradeId='';
function showAdminUpgrade(oldId){
  pendingUpgradeId=oldId;
  $('login').hidden=false;
  $('loginStatus').textContent='';
  $('loginTabs').hidden=true;$('playerModes').hidden=true;
  $('loginUser').value='';$('loginUser').placeholder='Username admin baru (3-20 huruf, angka, atau _)';
  $('loginPass').hidden=true;$('loginPass').required=false;
  $('loginPin').hidden=false;$('loginPin').required=true;$('loginPin').placeholder='PIN 6 angka';$('loginPin').value='';
  $('loginPinConfirm').hidden=false;$('loginPinConfirm').required=true;$('loginPinConfirm').value='';
  $('loginSubmit').textContent='Daftar Akun Admin';
  $('serverInfo').textContent=`Akun ${oldId} tetap tersimpan. Kamu ditunjuk sebagai Admin: daftar akun admin baru (username + PIN 6 angka).`;
}
async function submitAdminUpgrade(){
  const status=$('loginStatus'),submit=$('loginSubmit');
  const newId=$('loginUser').value.trim().toLowerCase(),pin=$('loginPin').value.trim(),pin2=$('loginPinConfirm').value.trim();
  if(!validUsername(newId)){status.textContent='Username harus 3-20 huruf, angka, atau _.';return;}
  if(!/^[0-9]{6}$/.test(pin)){status.textContent='PIN harus 6 angka.';return;}
  if(pin!==pin2){status.textContent='PIN konfirmasi tidak sama.';return;}
  const accounts=readLocal(accountsKey,{});
  if(Object.prototype.hasOwnProperty.call(accounts,newId)){status.textContent='Username sudah dipakai.';return;}
  submit.disabled=true;status.textContent='Memproses...';
  try{
    const salt=makeSalt(),hashPin=jsHash(pin,salt);
    accounts[newId]={salt,hashPin,isAdmin:true,isOwner:false,pinOnly:true,title:'Admin',createdAt:nowMs(),serverId:accounts[pendingUpgradeId]?.serverId||'S1'};
    delete accounts[pendingUpgradeId].pendingAdmin;
    localStorage.setItem(accountsKey,JSON.stringify(accounts));
    if(!localStorage.getItem(`${key}:${newId}`))localStorage.setItem(`${key}:${newId}`,JSON.stringify(fresh()));
    submit.disabled=false;pendingUpgradeId='';
    $('loginTabs').hidden=false;$('playerModes').hidden=false;$('loginPinConfirm').hidden=true;$('loginPinConfirm').required=false;
    startSession(newId,`Akun admin ${newId} dibuat. Akun lama ${pendingUpgradeId} tetap bisa login terpisah.`);
  }catch(err){status.textContent=err.message||'Gagal membuat akun admin.';submit.disabled=false;}
}
function begin(){ if(!profile){showLogin();return;} launch(); }
function launch(){
  if(started)return;started=true;
  try{start();if(typeof applyHud==='function')applyHud();
    const msg=takeFlash();if(msg)setTimeout(()=>toast(msg),600);
    setTimeout(()=>{ if(!state.tutorial?.completed)openMenu('tutorial'); else if(dailyDue())openMenu('daily'); },500);
  }catch(err){loadFailure(err.message);console.error(err);}
}
function boot(){clearTimeout(loadTimeout);setTimeout(()=>{try{clearInterval(loadingProgress);loadPercent(100,'Selamat datang di Kepulauan PisMine.');setTimeout(()=>{$('loading').hidden=true;begin();},220);}catch(err){loadFailure(err.message);}},20);}

/* ---------- Dunia ---------- */
let T,scene,camera,renderer,world,canvas;
const game={};
function start(){
T=window.THREE;if(!T)throw Error('Three.js tidak dapat dimuat.');
world=$('world');scene=new T.Scene();camera=new T.PerspectiveCamera(56,1,.1,520);
try{renderer=new T.WebGLRenderer({antialias:true});}catch{throw Error('WebGL tidak tersedia di perangkat ini.');}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x8ad9e7);world.prepend(renderer.domElement);canvas=renderer.domElement;
function resize(){camera.aspect=world.clientWidth/Math.max(1,world.clientHeight);camera.updateProjectionMatrix();renderer.setSize(world.clientWidth,world.clientHeight,false);}
resize();window.addEventListener('resize',resize);
scene.background=new T.Color('#90dced');scene.fog=new T.Fog('#90dced',120,260);
const hemi=new T.HemisphereLight(0xfff6dc,0x86a8b3,1.25),sun=new T.DirectionalLight(0xffefce,1.05);sun.position.set(-26,43,-34);scene.add(hemi,sun,sun.target);
const box=new T.BoxGeometry(1,1,1),disk=new T.CylinderGeometry(.5,.5,1,40),log=new T.CylinderGeometry(.43,.5,1,7),orb=new T.SphereGeometry(.5,9,6),rockGeo=new T.SphereGeometry(.5,7,4),coneGeo=new T.ConeGeometry(.5,1,6),octaGeo=new T.OctahedronGeometry(.5,0);
const mats=new Map();
function mat(color,flat=false){const id=`${color}/${flat}`;if(!mats.has(id))mats.set(id,flat?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}));return mats.get(id);}
function shape(geo,color,x,y,z,w,h,d,parent=scene,flat=false){const o=new T.Mesh(geo,mat(color,flat));o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;}
const B=(...a)=>shape(box,...a), D=(...a)=>shape(disk,...a), O=(...a)=>shape(orb,...a), R=(...a)=>shape(rockGeo,...a), Cn=(...a)=>shape(coneGeo,...a), Oc=(...a)=>shape(octaGeo,...a);
function group(x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);scene.add(g);return g;}
let seed=31415;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
const coords=islandCoords;
const islandShapes=[[34,30],[25,20],[21,25],[23,23],[22,25],[26,20],[22,23],[24,23],[23,21],[24,21],[22,25],[26,25]];
const islandTheme=[
 {beach:'#f4d39b',accent:'#3fb56b',deco:'palm'},{beach:'#ffe6c4',accent:'#ff8261',deco:'coral'},{beach:'#cdd3d2',accent:'#8fa3aa',deco:'spire'},
 {beach:'#f1e3c8',accent:'#f6cc63',deco:'star'},{beach:'#e8f1fb',accent:'#a9d5ea',deco:'mist'},{beach:'#d9f4f2',accent:'#3fc7e0',deco:'wave'},
 {beach:'#5a3a33',accent:'#ff7a3d',deco:'lava'},{beach:'#e2f3dc',accent:'#3ec28a',deco:'jade'},{beach:'#c9d0dd',accent:'#7fb0ff',deco:'storm'},
 {beach:'#dff5f8',accent:'#7ee8ef',deco:'crystal'},{beach:'#4a4160',accent:'#9a6ad8',deco:'shadow'},{beach:'#fff0c4',accent:'#ffd76a',deco:'divine'}];
const land=coords.map(([x,z],i)=>({x,z,rx:islandShapes[i][0],rz:islandShapes[i][1],y:.66,name:islandNames[i],req:islandLevels[i],green:palettes[i][0],accent:islandTheme[i].accent,beach:islandTheme[i].beach,deco:islandTheme[i].deco}));
land.forEach((l,i)=>l.id=i);
const solids=[],labels=[],labelPoint=new T.Vector3();
function solid(x,z,wx,wz=wx){solids.push({x,z,wx,wz});}
function label(text,x,y,z,island=false,cls=''){const el=document.createElement('span');el.className='label'+(island?' island':'')+(cls?' '+cls:'');el.textContent=text;$('labels').append(el);const rec={el,x,y,z,island,cls,player:cls==='player'};labels.push(rec);return el;}
const ell=(x,z,l)=>Math.hypot((x-l.x)/l.rx,(z-l.z)/l.rz);
const islandAt=(x,z)=>land.find(l=>ell(x,z,l)<=.993);
const dockAt=(x,z)=>land.find(l=>l.id===0?Math.abs(x)<=3.25&&z>=-33.5&&z<=-17.6:Math.abs(x-l.x)<=1.45&&z>=l.z+l.rz*0.72&&z<=l.z+l.rz+3.2);
const dock=(x,z)=>!!dockAt(x,z);
const ground=(x,z)=>dock(x,z)?1.01:islandAt(x,z)?.y??null;
const islandOpen=l=>!l||state.unlocked.includes(l.id)||Math.max(state.f.level,state.m.level)>=l.req;
const nightObjects=group(),lamps=group();O('#fff2cb',-56,25,-100,4.2,4.2,4.2,nightObjects,true);
for(let i=0;i<40;i++)O('#fff3d8',(rand()-.5)*260,26+rand()*52,-160-rand()*40,.21,.21,.21,nightObjects,true);
nightObjects.visible=false;lamps.visible=false;
const seaDepth=seaBounds.south-seaBounds.north;
const water=B('#078da8',0,-.22,(seaBounds.south+seaBounds.north)/2,seaBounds.halfWidth*2+12,.36,seaDepth+12,scene,true);
const dockY=.91;
for(const l of land){D('#56c7c4',l.x,-.055,l.z,l.rx*2.32,.08,l.rz*2.32,scene,true);D(l.accent,l.x,-.02,l.z,l.rx*2.16,.06,l.rz*2.16,scene,true);D(l.beach,l.x,.3,l.z,l.rx*2,.68,l.rz*2);D(l.green,l.x,.53,l.z+1,l.rx*1.7,.26,l.rz*1.65);label(l.name,l.x,l.id?7:8,l.z,true);
 if(l.id){const z0=l.z+l.rz*0.72, n=Math.round((l.rz+3.2-l.rz*0.72)/.652);for(let i=0;i<n;i++)B(i%2?'#bd8650':'#d3a16c',l.x,dockY,z0+i*.652,2.9,.21,.58);for(const s of [-1,1]){B('#735245',l.x+s*1.45,.88,z0-1,.29,2.49,.29);B('#e5bb83',l.x+s*1.45,2.14,z0-1,.34,.12,.34);}}
}
const waves=[];
for(let i=0;i<200;i++){const x=(rand()-.5)*276,z=(rand()-.65)*270;if(islandAt(x,z)||dock(x,z))continue;const o=B(i%4===0?'#96e0d6':'#43b6c7',x,-.025,z,1.2+rand()*4,.023,.055+rand()*.1,scene,true);waves.push([o,x,z,rand()*7]);}
// Kelapa dock (toward -z) & village
for(let i=0;i<24;i++)B(i%3===0?'#bf8c57':i%3===1?'#a77044':'#d3a16c',0,dockY,-17.6-i*.652,6.49,.19,.623);
for(const x of [-3.1,3.1])for(let i=0;i<5;i++){const z=-18.6-i*3.25;B('#735245',x,.88,z,.29,2.49,.29);B('#e5bb83',x,2.14,z,.34,.12,.34);if(i!==4)B('#a47249',x,1.53,z-1.62,.14,.15,3.2);}
for(const x of [-2.2,2.2]){B('#513e35',x,.4,-33.2,.45,1.8,.55);B('#f4d291',x,1.13,-33.2,.48,.29,.42);}
for(let i=0;i<10;i++)B(i%2?'#cba474':'#ddba81',-.6,.66,-11+i*1.28,2.5,.07,.88);
function palm(x,z,s=1){const y=ground(x,z)??.6,g=group(x,y,z);g.scale.setScalar(s);solid(x,z,s*.27);
 const a=shape(log,'#906443',0,1.65,0,.43,3.4,.43,g);a.rotation.z=.16;const b=shape(log,'#a2784d',-.43,3.55,0,.33,1.45,.33,g);b.rotation.z=.29;
 for(let i=0;i<6;i++){const theta=i*Math.PI/3+.3;const leaf=new T.Group();leaf.position.set(-.62,4.22,0);leaf.rotation.y=theta;g.add(leaf);const p=O(i%2?'#447d48':'#459c58',.81,.02,0,2.03,.29,.63,leaf);p.rotation.z=-.23;const q=O(i%2?'#3b894e':'#62ad59',1.58,-.32,0,1.16,.18,.38,leaf);q.rotation.z=-.42;}
 for(let i=0;i<3;i++)O('#816145',-.55+(i-1)*.22,4.05,.19,.26,.28,.25,g);}
[[-12,-10,1.45],[-16,-7,1.2],[-16,-2,1.5],[-7,-12,1.1],[11,-10,.98],[15,-6,1.33],[-15,8,1.1]].forEach(a=>palm(...a));
for(let i=0;i<24;i++){const l=land[1+Math.floor(rand()*8)],x=l.x+(rand()-.5)*l.rx*1.4,z=l.z+(rand()-.5)*l.rz*1.4;if(!islandAt(x,z)||Math.abs(x-l.x)<5&&z<l.z)continue;palm(x,z,.9+rand()*.5);}
for(let i=0;i<24;i++){const x=-16+rand()*12,z=3+rand()*15;if(!islandAt(x,z))continue;const s=.9+rand()*.5,g=group(x,.64,z);g.scale.setScalar(s);solid(x,z,s*.26);shape(log,'#825d42',0,1,0,.43,2.1,.44,g);O('#378b55',0,2.26,0,2.5,2.15,2.2,g);O('#64a951',-.55,2.8,.22,1.47,1.41,1.43,g);}
for(let i=0;i<40;i++){const x=(rand()-.5)*40,z=-12+rand()*30;if(!islandAt(x,z)||Math.abs(x)<7)continue;O(i%3?'#60a454':'#8cba5f',x,.74,z,.36+rand()*.69,.42,.57);}
for(let i=0;i<8;i++){const c=group(0,0,0);const x=(rand()-.5)*240,z=-40-rand()*180,y=26+rand()*22;c.position.set(x,y,z);O('#f0faf0',0,0,0,13,2.8,4.4,c,true);O('#fffcef',-2.4,1,0,7.2,4,4.4,c,true);O('#fffcef',2.6,.55,0,5.8,2.8,4,c,true);}
function crate(x,z){solid(x,z,.37);B('#a57145',x,.98,z,.7,.72,.72);B('#c39455',x,1.35,z,.74,.11,.75);B('#6c593e',x,.97,z-.37,.71,.13,.045);}
crate(-2.24,-13.2);crate(-1.43,-13.1);crate(2.45,-15.7);
function hut(x,z,color,name){O('#ffce63',x-1.37,2.15,z-1.15,.16,.23,.16,lamps,true);solid(x,z+.43,2.05,1.29);label(name,x,3.95,z);
 const h=group(x,.65,z);B('#c48f59',0,.13,0,4.5,.26,3.4,h);B(color,0,1.45,.43,4.08,2.45,2.5,h);B('#493b37',.92,1.17,-.84,.78,1.8,.08,h);B('#234a4e',-.84,1.66,-.84,1.13,.62,.12,h);
 for(const s of [-1,1]){const roof=B('#915643',s*1.15,2.99,.25,2.63,.27,3.5,h);roof.rotation.z=-s*.34;}
 B('#ead19b',0,1.35,-1.45,3.8,.17,.57,h);for(const s of [-1,1])B('#70553c',s*1.83,1.25,-1.73,.12,2.5,.13,h);
 const aw=B(color,0,2.31,-1.53,4.01,.14,1.12,h);aw.rotation.x=-.13;}
hut(-5,3,'#6cb0a1','Joran Wayan');hut(1,6,'#d48b59','Pasar Sari');hut(7,4,'#d5ad55','Bekal dan Perahu Rani');hut(13,7,'#8b928a','Beliung Jaya');
for(const l of land.slice(1)){hut(l.x-3.4,l.z-1,l.green,'Joran '+l.name.slice(6));hut(l.x+3.4,l.z-1,'#b5846e','Beliung '+l.name.slice(6));for(let j=0;j<4;j++)R(l.green,l.x-6+j*2,1.1,l.z-5,1.42,1.4,1.4);}
function decorateIsland(l){
 const dec=l.deco,g=group(l.x,0,l.z);
 const mineX=l.rx*0.3,mineZ=l.rz*0.5;
 for(let i=0;i<16;i++){
  const a=i*2.399+0.8,rr=0.46+((i*37)%40)/100*0.42;
  const x=Math.cos(a)*l.rx*rr,z=Math.sin(a)*l.rz*rr;
  if(Math.hypot(x-mineX,z-mineZ)<5.5)continue;
  if(Math.abs(x)<4.2&&z>l.rz*0.55)continue;
  if(dec==='coral'){if(i%2)Cn('#ff9c8a',x,.55,z,1.05,1.5,1.05,g);else Oc('#ffd2a8',x,.8,z,.75,1.0,.75,g);}
  else if(dec==='spire'){Cn('#9aa8ad',x,1.9+ (i%3)*.5,z,1.5,4.6+(i%3),1.5,g);}
  else if(dec==='star'){Oc('#ffe07a',x,1.5+((i%4)*.35),z,.65+(i%3)*.12,.65,.65,g,true);}
  else if(dec==='mist'){O('#eef7ff',x,1.4+((i%3)*.5),z,4.2,1.1,3.0,g,true);}
  else if(dec==='wave'){Cn('#4fd7e8',x,.8,z,1.3,1.9,1.3,g);D('#bff4fa',x,.62,z,1.8,.05,1.8,g,true);}
  else if(dec==='lava'){R('#3a2a2a',x,.75,z,1.7,1.5,1.7,g);Cn('#ff7a3d',x,1.1,z,.7,1.6,.7,g,true);}
  else if(dec==='jade'){Oc('#3ec28a',x,1.4,z,.85,1.7,.85,g);Oc('#8ff0b6',x+.4,.9,z+.3,.45,.9,.45,g);}
  else if(dec==='storm'){Cn('#7f8b9a',x,2.2,z,1.3,3.8,1.3,g);Oc('#9fd7ff',x+.2,3.9,z,.4,.6,.4,g,true);}
  else if(dec==='crystal'){Oc('#7ee8ef',x,1.4,z,1.0,2.1,1.0,g);Oc('#c7fbff',x-.5,.9,z+.4,.5,1.0,.5,g,true);}
  else if(dec==='shadow'){Cn('#4a4160',x,1.9,z,1.5,3.5,1.5,g);O('#9a6ad8',x,3.6,z,.5,.7,.5,g,true);}
  else if(dec==='divine'){D('#ffd76a',x,.7,z,1.0,2.8,1.0,g);O('#fff0c4',x,2.5,z,.7,.9,.7,g,true);}
  else {palm(l.x+x,l.z+z,.85+((i*13)%5)/10);}
 }
 if(dec==='lava')O('#ff8a4a',0,-.01,0,l.rx*1.2,.06,l.rz*1.2,g,true);
 if(dec==='crystal'||dec==='divine')O(l.accent,0,-.02,0,l.rx*1.5,.05,l.rz*1.5,g,true);
}
function ring(color,x,y,z,radius,tube,parent,flat){const mesh=new T.Mesh(new T.TorusGeometry(radius,tube,6,32),mat(color,flat));mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
for(const l of land){decorateIsland(l);buildLandmark(l,{group,solid,label,B,D,O,R,Cn,Oc,palm,ring});}
function person(g,shirt,hat='#e5b967',opt={}){
 opt=opt||{};
 const limbs=[];const skin=opt.skin||'#ba8054',pants=opt.pants||'#284b56';
 B(shirt,0,1.03,0,.56,.57,.33,g);B('#f0c76f',0,.82,.175,.3,.09,.035,g);
 if(opt.apron)B(opt.apron,0,1.0,-.19,.42,.46,.05,g);
 if(opt.sash){const s=B(opt.sash,0,1.15,0,.6,.1,.36,g);s.rotation.z=.5;}
 const head=new T.Group();head.position.y=1.48;g.add(head);B(skin,0,0,0,.35,.35,.32,head);
 const eyes=[],brows=[];for(const side of [-1,1]){eyes.push(B('#263544',side*.077,.045,-.167,.039,.043,.019,head));brows.push(B('#603f35',side*.078,.092,-.168,.055,.015,.018,head));}
 B('#d99c68',0,-.013,-.178,.043,.056,.039,head);const mouth=B('#743e38',0,-.077,-.165,.095,.019,.025,head);g.userData.face={head,eyes,brows,mouth};
 if(opt.glasses){for(const side of [-1,1])B('#1d2b33',side*.077,.045,-.185,.085,.055,.015,head);B('#1d2b33',0,.045,-.185,.05,.014,.012,head);}
 if(opt.beard)B('#5a3d2f',0,-.115,-.155,.24,.1,.05,head);
 const ht=opt.hat||'straw';
 if(ht==='straw'||ht==='wide'){D(hat,0,1.65,0,ht==='wide'?1.05:.7,.105,ht==='wide'?1.0:.64,g);D(hat,0,1.76,0,.46,.17,.43,g);B('#795739',0,1.7,.21,.36,.07,.03,g);}
 else if(ht==='cap'){D(hat,0,1.66,0,.62,.13,.58,g);B(hat,0,1.63,.24,.42,.05,.3,g);}
 else if(ht==='peci'){B('#1c2a3a',0,1.72,0,.42,.22,.4,g);B('#d9b35a',0,1.66,0,.44,.04,.42,g);}
 else if(ht==='helmet'){O(hat,0,1.66,0,.62,.34,.6,g);B('#fff2b0',0,1.62,-.24,.16,.12,.08,g);}
 else if(ht==='scarf'){O(hat,0,1.55,0,.56,.5,.5,g);B(hat,0,1.28,-.14,.5,.5,.2,g);}
 else if(ht==='bun'){O('#2a2320',0,1.68,.08,.4,.26,.38,g);}
 if(opt.basket){const bs=new T.Group();bs.position.set(-.42,.95,.05);B('#b98a52',0,0,0,.46,.4,.4,bs);B('#e0b678',0,.2,0,.5,.06,.44,bs);g.add(bs);}
 for(const side of [-1,1]){const leg=new T.Group();leg.position.set(side*.14,.73,0);g.add(leg);B(pants,0,-.245,0,.19,.48,.22,leg);B('#634437',0,-.6,-.065,.21,.19,.31,leg);limbs.push(leg);
  const arm=new T.Group();arm.position.set(side*.34,1.28,0);g.add(arm);B(shirt,0,-.12,0,.18,.25,.21,arm);B(skin,0,-.33,0,.14,.23,.16,arm);limbs.push(arm);}
 return limbs;}
function npcPerson(g,role,shirt,island,index){
 const skinTones=['#ba8054','#c99268','#a16c46','#d7a377'];
 const opt={skin:skinTones[(index+island)%4]};
 if(role==='nelayan'){opt.hat='wide';opt.beard=true;}
 else if(role==='quest'){opt.hat='peci';opt.sash='#e6c24a';}
 else if(role==='rod'){opt.hat='cap';opt.glasses=true;}
 else if(role==='market'){opt.hat='scarf';opt.apron='#e8dcc0';opt.basket=true;}
 else if(role==='general'){opt.hat='bun';opt.apron='#d9e7ef';}
 else if(role==='mine'){opt.hat='helmet';opt.beard=true;}
 else{opt.hat='cap';}
 const hatColor=island%3===1?'#ffb27a':island%3===2?'#9fd7ff':'#e5b967';
 const limbs=person(g,shirt,hatColor,opt);
 if(role==='rod'||role==='nelayan'){const rd=new T.Group();rd.position.set(.44,1.25,.1);rd.rotation.z=-.35;B('#7d5a3c',0,.9,0,.05,.05,1.9,rd);B('#d9c08a',0,1.85,.1,.03,.03,.24,rd);g.add(rd);}
 if(role==='mine'){const pk=new T.Group();pk.position.set(.44,1.2,.1);pk.rotation.z=.4;B('#7d5a3c',0,.7,0,.05,.05,1.5,pk);B('#b8c4cc',0,1.45,.1,.5,.08,.1,pk);g.add(pk);}
 return limbs;
}
const npcNames={quest:'Kepala Desa',rod:'Ahli Joran',mine:'Ahli Beliung',market:'Pedagang',general:'Perlengkapan',nelayan:'Nelayan'};
const npcNamePool=[['','Nila','Damar','Intan','Ratih','Jaka','Mira','Sekar','Rangga','Adit','Aksa','Sinta'],['','Bima','Jati','Surya','Bayu','Andi','Rendra','Arta','Tegar','Hana','Dira','Agung'],['','Ayu','Raka','Tari','Citra','Melati','Maya','Rini','Sari','Lia','Nada','Dewi']];
const npcRows=[['nelayan','Pak Arif',-2.5,-15.2,'#3f8f8b','"Tunggu kail bergoyang, lalu tarik cepat!"'],['quest','Kepala Desa',-1.7,-2.7,'#b9613f','"Selamat datang! Ada pekerjaan untukmu."'],['rod','Pak Wayan',-5,.2,'#3f7f86','"Butuh joran atau umpan lebih bagus?"'],['market','Bu Sari',1,3.2,'#b06a70','"Saya membeli ikan dan hasil tambang."'],['general','Mbak Rani',7,1.2,'#a98b34','"Bekal dan perahu tersedia di sini."'],['mine','Pak Jaya',13,4.3,'#5b7385','"Beliung kuat mempercepat tambang."']].concat(land.slice(1).flatMap(l=>[
 ['rod',npcNamePool[0][l.id],l.x-3.4,l.z-2.87,l.accent,'"Joran pulau ini punya bonus lebih besar."'],
 ['mine',npcNamePool[1][l.id],l.x+3.4,l.z-2.87,l.accent,'"Beliung lokal cocok untuk mineral di sini."'],
 ['market',npcNamePool[2][l.id],l.x+1.8,l.z+3,l.accent,'"Saya beli hasil dari pulau mana pun."']]));
const npcs=npcRows.map(([role,name,x,z,shirt,dialog],index)=>{
 const island=islandAt(x,z)?.id||0,g=group(x,ground(x,z),z);const limbs=npcPerson(g,role,shirt,island,index);const marker=R(role==='quest'?'#ffe073':role==='market'?'#ffb37a':role==='mine'?'#9fd7ff':'#83ead6',0,2.16,0,.19,.26,.19,g,true);
 label(name+' \u00b7 '+npcNames[role],x,(ground(x,z)??.65)+2.62,z,false,'npc');return {role,name,x,z,g,limbs,dialog,marker,index,island};});
//Tambang regions: 6 batu per pulau, tanpa syarat level, respawn 3-5 detik
const regions=land.map(l=>{
 const ang=(l.id*1.3)+0.6;
 const cx=l.x+l.rx*0.30, cz=l.z+l.rz*0.5;
 const r=Math.min(8,Math.max(1,Math.round(l.id*0.7)));
 const lv=l.id===0?0:islandLevels[l.id];
 return {name:'Tambang '+l.name.slice(6),x:cx,z:cz,level:lv,r,island:l.id};
});
for(const area of regions){const {x,z,r,island}=area;const l=land[island];
 R(l.accent,x+1.2,1.6,z+2.6,7.4,5.5,6);R(palettes[island][0],x-2,2.1,z+2.4,6.8,7.2,6.2);R(l.beach,x+3.1,1.5,z+3.4,5.6,4.6,5.6);
 B(palettes[island][2],x,1.62,z+.15,2.35,2.01,.36);B('#92684e',x,2.73,z-.1,2.77,.25,.35);for(const s of [-1,1])B('#92684e',x+s*1.23,1.62,z-.1,.26,2.3,.35);
 for(let i=0;i<3;i++)R(colors[Math.min(r+1,8)],x+2.3+i*.47,1.08,z-1.1,.42,.86-i*.09,.42);}
const rocks=[
 'Batu Biasa|3|5|Stone,Clay,Sand;Batu Keras|5|8|Coal,Gravel,Limestone;Batu Retak|8|12|Copper,Tin,Iron',
 'Karang Keras|5|8|Limestone,Salt,Coral;Karang Putih|8|12|Pearl,Quartz,Resin;Karang Merah|12|18|Coral,Amber,Sulfur',
 'Batu Granit|8|12|Granite,Stone,Marble;Batu Marmer|12|18|Marble,Basalt,Quartz;Batu Basalt|18|25|Basalt,Iron,Obsidian',
 'Batu Perak|12|18|Silver,Quartz,Iron;Batu Emas|18|25|Gold,Silver,Topaz;Batu Bintang|25|35|Gold,Sapphire,Amber',
 'Batu Kabut|15|20|Quartz,Pearl,Salt;Batu Awan|20|28|Pearl,Amber,Crystal;Batu Hujan|28|38|Crystal,Topaz,Opal',
 'Batu Arus|18|25|Coral,Pearl,Sulfur;Batu Gelombang|25|32|Pearl,Amber,Topaz;Batu Pusaran|32|42|Sapphire,Crystal,Ruby',
 'Batu Magma|22|30|Obsidian,Sulfur,Ruby;Batu Bara|30|40|Ruby,Garnet,Topaz;Batu Inti|40|55|Diamond,Ruby,Adamantite',
 'Batu Jade|25|35|Jade,Emerald,Quartz;Batu Zamrud|35|48|Emerald,Sapphire,Ruby;Batu Giok|48|65|Sapphire,Diamond,Jade',
 'Batu Topan|30|42|Topaz,Garnet,Onyx;Batu Siklon|42|58|Garnet,Onyx,Amethyst;Batu Tornado|58|78|Onyx,Amethyst,Diamond',
 'Kristal Kecil|35|48|Quartz,Crystal,Opal;Kristal Besar|48|65|Diamond,Crystal,Topaz;Kristal Raja|65|90|Diamond,Ruby,Adamantite',
 'Batu Bayang|40|55|Onyx,Obsidian,Voidstone;Batu Void|55|75|Voidstone,Abyss Crystal,Diamond;Batu Abyss|75|100|Abyss Crystal,Voidstone,Dragonstone',
 'Batu Fajar|50|70|Divine Fragment,Reality Shard,Adamantite;Batu Mentari|70|95|Divine Fragment,Reality Shard,Omniscient Core;Batu Nirwana|95|130|Omniscient Core,Reality Shard,Divine Fragment,Absolute Zero Ore'
].map(group=>group.split(';').map(row=>{const [name,min,max,items]=row.split('|');return {name,min:+min,max:+max,pool:items.split(',').map(n=>minerals.find(v=>v.name===n))};}));
const nodes=regions.flatMap((area,k)=>Array.from({length:6},(_,i)=>{
 const row=Math.floor(i/3), col=i%3;
 const x=area.x+(col-1)*2.17, z=area.z-(row*1.92+.9);
 const g=group(x,ground(x,z)??.66,z);
 const rock=rocks[area.island][i%3];
 const baseColor=palettes[area.island][i%3];
 R(baseColor,0,.49,0,1.53,1.36,1.25,g);
 const gem=R(colors[area.r],.27,.88,-.18,.43,.51,.44,g);
 return {area,g,x,z,i,ready:0,gem,ore:null,practice:false,...rock,boss:false,island:area.island,hp:0,full:1,respawnAt:0};
}));
const boat=group(4.25,.16,-32.8);
B('#9d613d',0,0,0,1.7,.24,3.3,boat);R('#bd8650',0,-.08,-.02,1.86,.66,4.65,boat);
for(const s of [-1,1]){B('#e2af73',s*.83,.32,.05,.19,.27,3.37,boat);B('#bc8a5b',s*.52,.24,-1.74,.16,.16,.67,boat).rotation.y=-s*.64;}
for(const z of [-.91,.5,1.24])B('#d1a368',0,.19,z,1.51,.13,.28,boat);
B('#9a6141',1.05,.4,.24,.12,.12,2.4,boat).rotation.y=.37;B('#e6bb77',1.45,.4,1.34,.35,.1,.58,boat).rotation.y=.37;
const tank=group(-5,.66,-4.1);solid(-5,-4.1,1.5,.72);label('Akuarium Kelapa',-5,2.64,-4.1);
B('#795940',0,.16,0,2.97,.32,1.43,tank);B('#78c7c2',0,.78,.61,2.86,.95,.10,tank);B('#54a6aa',0,.32,0,2.73,.11,1.28,tank);B('#8be0c7',0,1.26,.58,2.97,.08,.13,tank);
for(const side of [-1,1]){B('#795940',side*1.43,.73,0,.13,1.22,1.41,tank);B('#86d3ca',side*1.34,.88,-.02,.07,.8,1.2,tank);}
const tankFish=Array.from({length:12},()=>{const g=new T.Group();tank.add(g);const body=O('#f4c359',0,0,0,.34,.16,.11,g,true);O('#ecad64',-.205,0,0,.135,.13,.06,g,true);O('#233a46',.1,.025,-.053,.045,.045,.033,g,true);return {g,body};});
const pet=group();R('#e5a05f',0,.13,0,.46,.28,.32,pet);for(const j of [-1,1]){O('#ec8560',j*.25,.17,-.12,.22,.13,.21,pet);O('#243741',j*.1,.25,-.13,.08,.12,.08,pet);}
const player=group(0,1.01,-29.4),limbs=person(player,'#2d9699');
const playerTag=label('Player \u00b7 '+(typeof profile!=='undefined'&&profile?profile:'Tamu'),0,3.4,-29.4,false,'player');
const shadow=D('#176a75',0,1.009,-29.4,.84,.022,.52,scene,true);
game.T=T;game.scene=scene;game.camera=camera;game.renderer=renderer;game.world=world;game.canvas=canvas;game.hemi=hemi;game.sun=sun;game.land=land;game.solids=solids;game.labels=labels;game.npcs=npcs;game.nodes=nodes;game.regions=regions;game.boat=boat;game.tank=tank;game.tankFish=tankFish;game.pet=pet;game.player=player;game.limbs=limbs;game.shadow=shadow;game.water=water;game.waves=waves;game.nightObjects=nightObjects;game.lamps=lamps;
game.resize=resize;game.label=label;game.ell=ell;game.islandAt=islandAt;game.dockAt=dockAt;game.dock=dock;game.ground=ground;game.islandOpen=islandOpen;game.labelPoint=labelPoint;game.B=B;game.D=D;game.O=O;game.R=R;game.group=group;game.shape=shape;game.mat=mat;game.box=box;game.disk=disk;game.orb=orb;game.rockGeo=rockGeo;game.log=log;game.palm=palm;game.Cn=Cn;game.Oc=Oc;game.islandTheme=islandTheme;game.islandShapes=islandShapes;game.decorateIsland=decorateIsland;
startSim();
}
