// Onglet « Map motions » de LMG-A01 : les gestes du site rejoués sur ses articulations.
// Usage : node tools/lemegeton-3d/build-map-motions.mjs 150 .75   (vitesse de marche en mm/s, échelle)
// Il écrit l’onglet dans cao/, et les tables brutes dans le dossier temporaire. La commande de 3D Builds les emballe :
//   --tables map_motions.json --tab map_motions --uses thigh_l --uses shin_l --uses foot_l --uses sole_l
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const G=new URL("../../gallery/", import.meta.url).href, CAO=new URL("./cao/", import.meta.url);
const { EMOTES } = await import(G+"catalogues/emotes.js"); const { pose } = await import(G+"espace/emotes.js");
const { jambes, allure, semelles, permise, borne, BOUTON } = await import(G+"salle3d/pose.js");
const MARCHE=+process.argv[2], ECH=+process.argv[3], RAD=Math.PI/180;
const vers=(a,b,k)=>a+(b-a)*k, T=4.5, N=90, SUB=6;
const noms=["head_yaw","head_pitch","red_press",...["r","l"].flatMap(s=>["shoulder_pitch","shoulder_roll","elbow_flex","stretch","finger_curl","hip","knee","ankle"].map(j=>`${j}_${s}`)),"avant","lacet","roulis","haut"];
const lim={shoulder_pitch:[-60,180,0],shoulder_roll:[6,126,9],elbow_flex:[0,100,0],stretch:[0,110,0],head_yaw:[-60,60,0],head_pitch:[-20,25,0],finger_curl:[0,70,12],hip:[-30,45,0],knee:[0,50,0],ankle:[-20,25,0],red_press:[0,3,0]};
const val=Object.fromEntries(noms.map(n=>[n,[]])), clips=[], askRoll=[], askIn=[], askElbow=[], pire={};
const cyc=4*76*Math.sin(27*RAD)*ECH, cad=Math.min(MARCHE/cyc,2.9);
for(let m=0;m<9;m++){
  const e0=m?EMOTES[m-1]:null, e=e0?.id==="bouton"?{...e0,...BOUTON}:e0, col=Object.fromEntries(noms.map(n=>[n,[]])), vu={y:0,p:0,pli:0,d:12,b:[0,1].map(()=>({pitch:0,roll:9,stretch:0,coude:0}))}, pk={};
  for(let i=0;i<=N*SUB;i++){
    const t=i*T/(N*SUB), dt=T/(N*SUB), k=1-Math.exp(-dt*24);
    const on=e&&t<e.duree, q=on?pose(e,t):null;
    const raw={lacet:q?.headYaw??0,tangage:q?.headPitch??0,bras:q?.armPoses??[{},{}]};
    const b=permise(raw), sw=e?0:27, ph=2*Math.PI*cad*t;
    if(i){vu.y=vers(vu.y,b.lacet,k);vu.p=vers(vu.p,b.tangage,k);vu.pli=vers(vu.pli,q?.crouch??0,k);vu.d=vers(vu.d,on?(e.doigts??(e.id==="attraper"?48:e.id==="salut"?4:12)):12,k);
      vu.b.forEach((o,j)=>{for(const c in o)o[c]=vers(o[c],b.bras[j][c],k);});}
    raw.bras.forEach((o,j)=>{const s="rl"[j];for(const [c,v] of [["shoulder_pitch",o.pitch??0],["shoulder_roll",o.roll??0],["elbow_flex",o.coude??0]]){const a=pk[c]??=[0,0];a[0]=Math.max(a[0],v);a[1]=Math.min(a[1],v);}});
    if(i%SUB)continue;
    const pas=jambes({phase:ph,ampleur:sw,pli:vu.pli}),tor=allure(ph,sw,vu.pli);
    const put=(n,v)=>{const l=lim[n.replace(/_[rl]$/,"")];if(l){pire[n]=Math.max(pire[n]??0,l[0]-v,v-l[1]);v=borne(v,l[0],l[1]);}col[n].push(+v.toFixed(2));};
    put("head_yaw",vu.y);put("head_pitch",vu.p);put("red_press",on&&e.appui&&t>e.appui[0]&&t<e.appui[1]?3:0);
    ["r","l"].forEach((s,j)=>{const o=vu.b[j];put("shoulder_pitch_"+s,borne(o.pitch+sw*.95*Math.sin(ph+(j?0:Math.PI)),-60,180));put("shoulder_roll_"+s,o.roll);put("elbow_flex_"+s,borne(o.coude+sw*.5,0,100));put("stretch_"+s,o.stretch*110);put("finger_curl_"+s,vu.d);put("hip_"+s,pas[j].hanche);put("knee_"+s,pas[j].genou);put("ankle_"+s,pas[j].cheville);});
    put("avant",tor.avant);put("lacet",tor.lacet);put("roulis",tor.roulis);put("haut",-Math.min(...semelles(pas,tor))+(q?.jump??0));
  }
  for(const n of noms)val[n].push(col[n]);
  askRoll.push(Math.max(9,pk.shoulder_roll[0])); askIn.push(pk.shoulder_roll[1]<0?pk.shoulder_roll[1]:9); askElbow.push(m?pk.elbow_flex[0]:13.5);
  const act=noms.slice(0,-4).filter(n=>Math.max(...col[n].map(v=>Math.abs(v-lim[n.replace(/_[rl]$/,"")][2])))>.5);
  clips.push(act.length);
  console.log(m+1,e?.label??"Marcher",act.length,JSON.stringify(pk),"tenu roll",Math.max(...col.shoulder_roll_r,...col.shoulder_roll_l),Math.min(...col.shoulder_roll_l,...col.shoulder_roll_r),"coude",Math.max(...col.elbow_flex_l),"haut",Math.min(...col.haut),Math.max(...col.haut),"tete",Math.min(...col.head_pitch),Math.max(...col.head_pitch));
}
const g9=[1,9];
const tables={};
for(const n of noms.filter((n)=>!["avant","lacet","roulis"].includes(n)))tables["t_"+n]={axes:[g9,[0,T]],values:val[n]};
tables.t_ask={axes:[g9],values:askRoll};tables.t_held={axes:[g9],values:val.shoulder_roll_r.map((c,i)=>Math.max(...c,...val.shoulder_roll_l[i]))};const mx=(j,f)=>val[j+"_r"].map((c,i)=>f(...c,...val[j+"_l"][i]));tables.t_ask_in={axes:[g9],values:askIn};tables.t_held_in={axes:[g9],values:mx("shoulder_roll",Math.min).map((v,i)=>askIn[i]<0?v:9)};tables.t_ask_el={axes:[g9],values:askElbow};tables.t_held_el={axes:[g9],values:mx("elbow_flex",Math.max)};console.log("pire",JSON.stringify(pire));tables.t_n={axes:[g9],values:clips};
const brut=join(tmpdir(),"map_motions.json");writeFileSync(brut,JSON.stringify(tables));console.log("tables :",brut);
const L={};
for(const n of noms)if(lim[n.replace(/_[rl]$/,"")]||n==="haut")L[n==="haut"?"corps_haut":n]=`t_${n}(motion, time)`;
const part={head_yaw:["neck"],head_pitch:["head"],red_press:["red_button"]};
const ps={shoulder_pitch:s=>[`shoulder_${s}`,`shoulder_band_${s}`],shoulder_roll:s=>[`upper_arm_${s}`],elbow_flex:s=>[`elbow_${s}`],stretch:s=>[`tube_1_${s}`,`tube_2_${s}`,`tube_3_${s}`,`forearm_${s}`,`cuff_${s}`],finger_curl:s=>[`fingers_${s}`],hip:s=>[`thigh_${s}`,`hip_barrel_${s}`],knee:s=>[`shin_${s}`,`shin_barrels_${s}`],ankle:s=>[`foot_${s}`,`sole_${s}`]};
for(const j in ps)for(const s of["r","l"])part[`${j}_${s}`]=ps[j](s);
const maps=Object.entries(part).map(([n,p])=>{const [a,b,r]=lim[n.replace(/_[rl]$/,"")];const v=r-a>0?`max((t_${n}(motion, time) - ${r}) / ${b-r}, (${r} - t_${n}(motion, time)) / ${r-a})`:`(t_${n}(motion, time) - ${r}) / ${b-r}`;return{name:"Course utilisée",parts:p,range:[0,100],unit:"%",colors:["#e3e6e2","#ffc400","#ff3d8b"],value:`100 * max(0, ${v})`};});
const tous=[...maps], garde=maps.filter((c)=>!/finger|hip|knee|ankle/.test(c.value)&&!0);
const paire=(j,den)=>{const v=(s)=>tous.find((c)=>c.value.includes(`t_${j}_${s}(`)).value;return{...maps[0],parts:pr0(j),value:`if(x > 0, ${v("l")}, ${v("r")})`};};
const pr0=(j)=>[...ps[j]("r"),...ps[j]("l")];
maps.length=0;maps.push(...garde);
maps.push(paire("hip"),paire("knee"),paire("ankle"),{...garde[0],parts:pr0("finger_curl"),value:"100 * abs(t_finger_curl_r(motion, time) - 12) / 58"},{...garde[0],parts:["torso","hand_l","hand_r"],value:"0"});console.log(maps.length,"cartes");
const O=["0","0","0"], titres=["Marcher","Saluer","Danser","Hausser les épaules","Faire un cœur","Ta-da !","S’étirer","Attraper au loin","Appuyer sur son bouton"];
const two=(j,u="°")=>u==="mm"?`D {${j}_r as length:0} / G {${j}_l as length:0}`:`D {${j}_r:0}° / G {${j}_l:0}°`;
const pr=(j)=>[...ps[j]("r"),...ps[j]("l")];
const tab={title:"Map motions",about:"Relie chaque articulation aux gestes du site",show:"model",format:"3.148",
headline:"{t_n(motion):0} articulations sur 22",
note:"Les gestes de la salle 3D du site, corps tenu en l’air. Plus une pièce est rose, plus elle approche de sa butée.",
look:[.45,-1,.2],let:L,maps,
marks:titres.map((text,i)=>({at:[`if(abs(motion - ${i+1}) < 0.5, 0)`,"0","470"],text})),
rows:[
{name:"Geste",slider:"motion",range:[1,9],start:2,step:1,value:"{motion:0} sur 9",note:titres.map((x,i)=>`${i+1} ${x.replace(" !","")}`).join(", ")+"."},
{name:"Temps",slider:"time",range:[0,T],start:0,step:.05,value:"{time:1} s",play:true,loop:true,note:"À la vitesse du site. Glissez pour vous arrêter sur un instant."},
{name:"Bras écartés",parts:pr("shoulder_roll"),value:"{t_ask(motion):0}° → {t_held(motion):0}°",warn:"t_ask(motion) - t_held(motion) - 0.5",look:"front",note:"Le plus grand angle demandé par le catalogue du site, puis celui que l’épaule atteint. En rouge, elle s’arrête à sa butée de 126°."},
{name:"Bras rentrés",parts:pr("shoulder_roll"),value:"{t_ask_in(motion):0}° → {t_held_in(motion):0}°",warn:"t_held_in(motion) - t_ask_in(motion) - 0.5",look:"front",note:"Demandé, puis tenu. La butée est à 6°. La salle 3D la dépasse un peu, jusqu’à -1°, quand les bras sont devant lui."},
{name:"Coude plié",parts:pr("elbow_flex"),value:"{t_ask_el(motion):0}° → {t_held_el(motion):0}°",warn:"t_ask_el(motion) - t_held_el(motion) - 0.5",look:"right",note:"Demandé, puis tenu. Bras levé, la salle 3D retient le coude à 96°."},
{name:"Cou",parts:["neck"],value:"{head_yaw:0}°",look:"top",note:"Sur le site : tete.lacet. Butées : -60° à 60°. Au geste 9, il tourne la tête de 30° pour présenter son bouton à sa main."},
{name:"Hochement",parts:["head"],value:"{head_pitch:0}°",look:"right",note:"Sur le site : tete.tangage. Butées : -20° à 25°."},
{name:"Épaule levée",parts:pr("shoulder_pitch"),value:two("shoulder_pitch"),look:"right",note:"Sur le site : pitch. Butées : -60° à 180°. D est son bras droit."},
{name:"Épaule écartée",parts:pr("shoulder_roll"),value:two("shoulder_roll"),look:"front",note:"Sur le site : roll. Butées : 6° à 126°. Le repos du site, 0°, devient 9° ici."},
{name:"Coude",parts:pr("elbow_flex"),value:two("elbow_flex"),look:"right",note:"Sur le site : coude. Butées : 0° à 100°."},
{name:"Bras allongé",parts:pr("stretch"),value:two("stretch","mm"),note:"Sur le site : stretch, de 0 à 1. Ici, 1 vaut 110 mm."},
{name:"Doigts",parts:pr("finger_curl"),value:two("finger_curl"),note:"Le catalogue n’en parle pas : la salle les règle selon le geste. Butées : 0° à 70°."},
{name:"Hanche",parts:pr("hip"),value:two("hip"),look:"right",note:"Sur le site : la foulée, et accroupi (42° au plus). Butées : -30° à 45°."},
{name:"Genou",parts:pr("knee"),value:two("knee"),look:"right",note:"Sur le site : la foulée, et accroupi (48° au plus). Butées : 0° à 50°."},
{name:"Cheville",parts:pr("ankle"),value:two("ankle"),look:"right",note:"Calculée pour garder la semelle à plat. Butées : -20° à 25°."},
{name:"Bouton rouge",parts:["red_button"],value:"{red_press as length:1}",look:"front",note:"Il s’enfonce de 3 mm quand son doigt appuie, au geste 9."},
{name:"Corps",value:"{corps_haut as length:0} en hauteur",note:"Sur le site seulement. Le saut n’a pas d’articulation : tout le robot monte."},
{name:"Poignets",parts:["hand_l","hand_r"],value:"aucun geste",note:"Ils tournent de -90° à 90°, mais aucun geste du site ne s’en sert."},
{name:"Antenne",parts:["antenna","antenna_tip","antenna_core"],value:"aucun geste",look:"right",note:"Sur le site, elle se balance toute seule avec les à-coups. Elle reste droite ici."}]};
writeFileSync(new URL("map_motions.tab.txt",CAO),JSON.stringify(tab));
