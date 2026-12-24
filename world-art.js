'use strict';

const islandLandmarks=[
 'Rumpun Kelapa','Terumbu Jingga','Pilar Granit','Rasi Kejora','Lembah Embun','Puncak Gelombang',
 'Kawah Bara','Gerbang Giok','Penangkap Petir','Gugus Kristal','Gerhana Ungu','Kuil Fajar'
];

function buildLandmark(l,{group,solid,label,B,D,O,R,Cn,Oc,palm,ring}){
 const x=l.x-l.rx*.42,z=l.z-l.rz*.34;
 const g=group(x,.66,z),a=l.accent;
 const platform=(c,w,d,h=.18)=>D(c,0,h/2,0,w,h,d,g);
 switch(l.deco){
  case 'palm':
   platform('#c5aa68',10,8);
   [[-3,1,1.55],[0,-2,2.05],[3,1,1.5],[-2,-4,1.35],[3,-4,1.4]].forEach(([dx,dz,s])=>palm(x+dx,z+dz,s));
   break;
  case 'coral':
   platform('#e5a15d',11,8);
   for(let i=0;i<9;i++){
    const theta=i*2.4,r=1+i*.42,dx=Math.cos(theta)*r,dz=Math.sin(theta)*r,h=2.2+(i%4)*1.05;
    const branch=Cn(i%2?a:'#ed5572',dx,h*.45,dz,1.7,h,1.6,g);branch.rotation.z=Math.cos(theta)*.34;
    O('#ffc9a4',dx+.24,h*.69,dz,.85,.76,.85,g);
   }
   break;
  case 'spire':
   platform('#9ba8ab',11,8);
   for(let i=0;i<5;i++){const h=3.6+(4-Math.abs(i-2)*2);B(i%2?'#64747f':'#aeb8ba',(i-2)*1.55,h/2,Math.abs(i-2)*.75,1.35,h,1.68,g);}
   break;
  case 'star':
   platform('#354576',11,9);
   ring(a,0,.12,0,3.7,.075,g,true).rotation.x=Math.PI/2;
   for(let i=0;i<5;i++){
    const t=i*2*Math.PI/5;
    Oc('#fff0a6',Math.cos(t)*3,3.8+(i%2),Math.sin(t)*2.8,1,1.7,1,g,true);
   }
   Oc(a,0,6.4,0,2.1,3.1,2.1,g,true);
   break;
  case 'mist':
   platform('#8dbec9',11,9);
   for(let i=0;i<5;i++){const dx=(i-2)*1.6;O('#e8faff',dx,2.35+(i%2),i%2,4.4,1.5,3.7,g,true);Oc('#9edfeb',dx,1.05,i%2,.42,1.03,.42,g);}
   break;
  case 'wave':
   platform('#a4e6df',11,9);
   for(let i=0;i<10;i++){
    const theta=-Math.PI/2+i*.30;
    for(const dz of [-1.65,0,1.65])O(i>6?'#e3fff7':a,Math.cos(theta)*3.05,3.25+Math.sin(theta)*3,dz,1.45,1.46,2.1,g);
   }
   break;
  case 'lava':
   platform('#513335',12,10);
   R('#3d3439',0,2.05,0,10.6,5.7,9.4,g);Cn('#55363a',0,3.4,0,8.3,6.5,7.4,g);
   D('#ffb34a',0,5.25,0,2.85,.24,2.8,g,true);
   for(let i=0;i<5;i++){const flow=B(i%2?a:'#ffab43',.15+i*.38,4.2-i*.66,1.1+i*.75,1.12,.28,1.2,g,true);flow.rotation.x=.65;}
   break;
  case 'jade':
   platform('#a9d4a2',10,8);
   for(const s of [-1,1]){B('#207750',s*2.75,2.12,0,1.08,4.2,1.1,g);Oc(a,s*2.75,4.77,0,.88,1.04,.88,g);}
   B('#267754',0,3.8,0,6.7,.62,1.15,g);B('#77dc9d',0,4.32,0,7.4,.32,1.46,g);Oc('#fff1aa',0,5.05,0,.75,1.12,.75,g,true);
   solid(x-2.75,z,.55);solid(x+2.75,z,.55);
   break;
  case 'storm':
   platform('#718195',10,9);
   for(let i=0;i<4;i++){D('#465267',0,.7+i*.99,0,4.2-i*.75,1.13,4.2-i*.75,g);D(a,0,1.22+i*.99,0,4.3-i*.75,.15,4.3-i*.75,g,true);}
   Oc('#dcf7ff',0,5.26,0,.78,2.2,.78,g,true);O('#a3b5ce',0,7,0,5,1.38,3.4,g);
   for(let i=0;i<3;i++){const bolt=B('#d2f8ff',.7-i*.31,6.6-i*.52,.3,.18,.86,.17,g,true);bolt.rotation.z=i%2?-.56:.56;}
   break;
  case 'crystal':
   platform('#668aa4',11,9);
   for(let i=0;i<7;i++){
    const t=i*2.4,r=i*.66,h=i===0?8:2.6+(i%3)*1.2;
    const o=Oc(i%2?'#b08aee':a,Math.cos(t)*r,h*.46,Math.sin(t)*r,2.12,h,1.8,g);o.rotation.z=Math.cos(t)*.23;
   }
   break;
  case 'shadow':
   platform('#272237',11,9);
   for(const s of [-1,1])Cn('#4c3b66',s*3.5,2,0,1.7,4,1.7,g);
   ring(a,0,4.65,0,2.58,.2,g,true);O('#25193d',0,4.65,0,4.84,4.84,.74,g,true);
   break;
  case 'divine':
   for(let i=0;i<3;i++)B(i%2?'#e3bd60':'#fff0ba',0,.28+i*.45,0,10-i*1.65,.48,8-i*1.35,g);
   for(const s of [-1,1])for(const t of [-1,1])D('#f9e1a2',s*2.4,2.63,t*1.8,.73,3.2,.73,g);
   B('#fff0b4',0,4.26,0,6.5,.37,5.2,g);Cn('#e3a532',0,5.16,0,6.7,1.72,5.5,g);Oc('#fff8d6',0,6.37,0,.66,1.1,.66,g,true);
   break;
 }
 if(!['palm','jade','shadow','star','mist'].includes(l.deco))solid(x,z,l.deco==='lava'?3:1.4);
 label(islandLandmarks[l.id],x,8.8,z);
}
