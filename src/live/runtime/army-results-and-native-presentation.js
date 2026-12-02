const KTKNativeArmyMatchFinish=(function(){
 'use strict';
 // In G5.4 a real soldier victory can arrive with minutes still on the clock.
 // ArenaMatch.finish normally accepts ONLY phase='results'. This performs
 // exactly the same terminal phase transition that ArenaMatch.tick() does when
 // its clock reaches zero, without changing the clock or any soldier state.
 function acceptEarlyWin(match,armyWinner){
  if(!match||!armyWinner||match.phase!=='playing')return false;
  match.phase='results';
  return true;
 }
 function decorate(match,result,summary,isSiege,captured){
  if(!match||!result||!summary||match.phase!=='results')
   throw Error('Native G5.4 result requires an actual finished battle');
  const blue=Number(summary.blue),red=Number(summary.red);
  if(!Number.isInteger(blue)||!Number.isInteger(red)||blue<0||red<0)
   throw Error('Invalid G5.4 surviving soldier counts');
  // A castle only belongs to blue after an authentic G5.4 capture; a time-out
  // is a red defense victory even when blue has more survivors outside.
  const winner=summary.winner==='blue'||captured?'blue':
   summary.winner==='red'?'red':
   isSiege?'red':blue>red?'blue':red>blue?'red':'draw';
  result.meadowBattle=summary;
  result.winnerId='g54:'+winner;
  result.winnerName=winner==='blue'?'MAVİ ORDU':
   winner==='red'?'KIRMIZI ORDU':'BERABERE';
  result.playerWon=winner==='blue';
  result.seconds=Math.max(0,Math.min(match.durationSeconds,
   match.durationSeconds-match.remaining));
  result.battleOutcome=winner;
  result.battleReason=!!captured?'castle-capture':
   !!summary.winner?'elimination':'time-limit';
  result.armyStandings=Array.isArray(summary.squads)?summary.squads:null;
  return result;
 }
 // The native game retains its original in-match HUD. On army/siege
 // results it must not visibly cover the outcome. Suppress visuals only;
 // original input listeners, DOM nodes and game mode flags are untouched.
 function showResults(doc){
  if(!doc?.body||!doc?.head)throw Error('Real native results document required');
  let style=doc.getElementById('ktk-native-army-results-style');
  if(!style){
   style=doc.createElement('style');
   style.id='ktk-native-army-results-style';
   style.textContent=[
    'body.ktk-native-army-results #hud,',
    'body.ktk-native-army-results #native-siege-panel,',
    'body.ktk-native-army-results #meadow-army-hud',
    '{display:none!important;}',
    // The default FFA tips are not the G5.4 siege win criteria.
    'body.ktk-native-army-results #match-results-overlay .text-center.mb-5 > p,',
    'body.ktk-native-army-results #match-results-overlay > section > div.grid',
    '{display:none!important;}'
   ].join('\n');
   doc.head.appendChild(style);
  }
  doc.body.classList.add('ktk-native-army-results');
  const description=doc.getElementById('match-results-duration-description');
  if(description)description.textContent='SÜREDE SONA ERDİ';
 }
 function restoreHud(doc){
  doc?.body?.classList?.remove('ktk-native-army-results');
  const description=doc?.getElementById?.('match-results-duration-description');
  if(description)description.textContent='DAKİKALIK MAÇ';
 }
 return Object.freeze({acceptEarlyWin,decorate,showResults,restoreHud});
})();

/**
 * Kill the King / VIS-19: original native G5.4 battlefield visual layers.
 * Purely cosmetic. No new colliders / worldMeshes / ray targets / soldier
 * mutations / bot logic / new game. The original Krunker arena remains intact.
 */
const KTKBattlefieldVisualV19=(()=>{
 'use strict';
 const STYLE_ID='ktk-v19-native-battlefield-hud';
 const CSS=[
 'body.ktk-native-battle-ui #medal-container{display:none!important}',
 'body.ktk-native-battle-ui #kiss-personal-score{display:none!important}',
 'body.ktk-native-battle-ui #hud > div:first-child > div:first-child{gap:7px!important}',
 'body.ktk-native-battle-ui #hud > div:first-child > div:first-child .hud-box{background:rgba(8,17,24,.89)!important;border-color:rgba(194,171,117,.43)!important;box-shadow:0 5px 16px rgba(0,0,0,.33)!important}',
 'body.ktk-native-battle-ui #hud #radar-canvas{width:84px!important;height:84px!important}',
 'body.ktk-native-battle-ui #meadow-army-hud.ktk-siege-slim{top:153px!important;bottom:auto!important;left:12px!important;width:min(310px,calc(100vw - 24px))!important;max-width:min(310px,calc(100vw - 24px))!important;max-height:108px!important;background:rgba(10,20,23,.9)!important;border:1px solid rgba(155,190,151,.54)!important;border-radius:9px!important;box-shadow:0 8px 20px rgba(0,0,0,.35)!important;backdrop-filter:blur(5px);z-index:36!important}',
 'body.ktk-native-battle-ui #meadow-army-hud.ktk-siege-slim>div:first-child{font-size:11px!important;color:#d9e8cd!important}',
 'body.ktk-native-battle-ui #native-siege-panel.ktk-siege-slim{top:100px!important;right:12px!important;max-width:min(288px,calc(100vw - 24px))!important;background:rgba(15,20,25,.92)!important;border:1px solid rgba(190,168,111,.58)!important;box-shadow:0 8px 20px rgba(0,0,0,.3)!important;backdrop-filter:blur(5px)}',
 'body.ktk-native-battle-ui #hud>div:last-child .hud-box{background:rgba(8,16,22,.89)!important;box-shadow:0 5px 17px rgba(0,0,0,.4)!important}',
 '@media(max-width:780px){body.ktk-native-battle-ui #meadow-army-hud.ktk-siege-slim{top:133px!important;max-height:92px!important}body.ktk-native-battle-ui #native-siege-panel.ktk-siege-slim{top:60px!important;max-height:75px!important}}',
 '@media(max-width:570px){body.ktk-native-battle-ui #meadow-army-hud.ktk-siege-slim{top:141px!important;max-width:min(260px,70vw)!important}body.ktk-native-battle-ui #native-siege-panel.ktk-siege-slim{right:6px!important;max-width:42vw!important;font-size:10px!important}}'
 ].join('\n');
 function installHud(doc){
  if(doc.getElementById(STYLE_ID))return false;
  const style=doc.createElement('style');style.id=STYLE_ID;
  style.textContent=CSS;doc.head.appendChild(style);return true;
 }
 function setBattleUi(doc,active){
  doc?.body?.classList?.toggle('ktk-native-battle-ui',!!active);
 }
 function hash(n){
  let x=n|0;x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  return ((x^(x>>>16))>>>0)/4294967296;
 }
 function addMeadowGroves(THREE,scene,spec){
  const half=Number(spec.half);
  if(!Number.isFinite(half)||half<400)throw Error('V19 needs the original large meadow');
  const count=180,group=new THREE.Group();
  group.name='KTK_V19_NATIVE_MEADOW_OUTER_GROVES_VISUAL_ONLY';
  const trunk=new THREE.InstancedMesh(
   new THREE.CylinderGeometry(.23,.42,1,5),
   new THREE.MeshLambertMaterial({color:0x80664a}),count);
  const crown=new THREE.InstancedMesh(
   new THREE.ConeGeometry(1,1,7),
   new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),count);
  const crownTop=new THREE.InstancedMesh(
   new THREE.ConeGeometry(1,1,7),
   new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),count);
  const centers=[
   [-.43,-.28],[-.55,.04],[-.45,.34],[-.30,.50],
   [.41,-.43],[.53,-.15],[.50,.30],[.31,.52],
   [-.15,-.55],[.20,-.53],[-.16,.54],[.19,.53]
  ];
  const bound=half*.86,o=new THREE.Object3D(),color=new THREE.Color();
  let nearest=Infinity;
  for(let i=0;i<count;i++){
   const center=centers[Math.floor(i/15)];
   const x=Math.max(-bound,Math.min(bound,center[0]*half+(hash(i*19+4)-.5)*110));
   const z=Math.max(-bound,Math.min(bound,center[1]*half+(hash(i*31+12)-.5)*110));
   nearest=Math.min(nearest,Math.hypot(x,z));
   const size=7.5+hash(i*71+1)*8;
   const lean=(hash(i*13+5)-.5)*.07;
   o.rotation.set(0,(hash(i*17+8)-.5)*5,lean);
   o.position.set(x,size*.20,z);o.scale.set(size*.105,size*.40,size*.105);
   o.updateMatrix();trunk.setMatrixAt(i,o.matrix);
   o.rotation.set(0,hash(i*73+6)*6,lean);
   o.position.set(x,size*.61,z);o.scale.set(size*.42,size*.58,size*.42);
   o.updateMatrix();crown.setMatrixAt(i,o.matrix);
   o.position.set(x,size*.87,z);o.scale.set(size*.32,size*.54,size*.32);
   o.updateMatrix();crownTop.setMatrixAt(i,o.matrix);
   const h=.27+hash(i*127+12)*.055;
   color.setHSL(h,.28+hash(i*103+3)*.13,.26+hash(i*109+9)*.095);
   crown.setColorAt(i,color);
   color.setHSL(h+.006,.30,.34+hash(i*17+20)*.08);
   crownTop.setColorAt(i,color);
  }
  for(const mesh of [trunk,crown,crownTop]){
   mesh.instanceMatrix.needsUpdate=true;
   mesh.frustumCulled=false;
   mesh.castShadow=false;mesh.receiveShadow=false;
   group.add(mesh);
  }
  scene.add(group);
  return {group,trees:count,drawBatches:3,minDistanceFromCenter:nearest,
   decorativeOnly:true,noColliders:true};
 }
 function dressSiegeGate(THREE,siegeParts,gate){
  const wood1=new THREE.MeshStandardMaterial({color:0x826040,roughness:.92});
  const wood2=new THREE.MeshStandardMaterial({color:0x62452f,roughness:.92});
  const iron=new THREE.MeshStandardMaterial({color:0x34363a,metalness:.48,roughness:.63});
  let gateDetails=0;
  function beam(parent,x,y,z,w,h,d,mat){
   const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
   m.position.set(x,y,z);m.castShadow=false;
   parent.add(m);gateDetails++;return m;
  }
  // Gate dressing is a child of the *real native mesh*. When the original
  // siege opens the gate, it and all visual additions disappear together.
  for(let i=0;i<9;i++)
   beam(gate,-6.98+i*1.74,0,-2.58,1.65,6.83,.13,i%2?wood1:wood2);
  for(const y of [-2.18,.05,2.25])
   beam(gate,0,y,-2.69,15.1,.18,.20,iron);
  for(const x of [-7.5,7.5])
   beam(gate,x,0,-2.7,.22,6.9,.22,iron);
  for(const y of [-2.18,2.25])
   for(let i=0;i<9;i++)
    beam(gate,-6.98+i*1.74,y,-2.82,.16,.16,.12,iron);
  // Mortar joints across genuine front-wall surfaces, just one instanced
  // rendering batch. No additions to raycast worldMeshes or nav colliders.
  const courses=[];
  for(const start of [-44,8]){
   const end=start+36;
   for(const y of [1.55,3.25,4.95,6.70])
    courses.push({x:(start+end)/2,y,z:-44.58,w:35.55,h:.09,d:.055});
   for(const y of [1.6,3.4,5.15])
    for(let k=1;k<=7;k++){
     const x=start+k*4.4+(Math.floor(y*10)%2?1.3:0);
     if(x<end-.5)courses.push({x,y:y+.74,z:-44.59,w:.072,h:1.45,d:.055});
    }
  }
  const mortar=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
   new THREE.MeshLambertMaterial({color:0x45494b}),courses.length);
  const o=new THREE.Object3D();
  for(let i=0;i<courses.length;i++){
   const c=courses[i];o.position.set(c.x,c.y,c.z);
   o.scale.set(c.w,c.h,c.d);o.rotation.set(0,0,0);
   o.updateMatrix();mortar.setMatrixAt(i,o.matrix);
  }
  mortar.instanceMatrix.needsUpdate=true;mortar.frustumCulled=false;
  mortar.castShadow=false;siegeParts.add(mortar);
  return {gateDetails,mortarStones:courses.length,
   decorativeOnly:true,noColliders:true,gateFollowsRealNativeMesh:true};
 }
 return Object.freeze({installHud,setBattleUi,addMeadowGroves,dressSiegeGate});
})();

/**
 * KTK VIS-20 / HIGH-FIDELITY CASTLE SIEGE, same original G5.4 FPS.
 *
 * Changes MATERIALS and visible children of the EXISTING native siege parts.
 * No original gameplay, damage, projectile, weapon, actor, navigation, physics,
 * collision, command, siege equipment authority or map transitions touched.
 *
 * Castle stonework, authentic timber and iron patina, battlements, siege-tower
 * cladding, wooden ram canopy, catapult ropes and muddy approach are VISUALS.
 */
const KTKNativeSiegeVisualV20=(()=>{
 'use strict';
 function hash(n){
  let x=n|0;
  x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  return ((x^(x>>>16))>>>0)/4294967296;
 }
 function texture(THREE,doc,n,draw,repeatX=1,repeatY=1){
  const canvas=doc.createElement('canvas');
  canvas.width=n;canvas.height=n;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('V20: canvas 2D unavailable for physical-looking stone/timber surfaces');
  draw(ctx,n);
  const t=new THREE.CanvasTexture(canvas);
  if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=THREE.RepeatWrapping;
  t.wrapT=THREE.RepeatWrapping;
  t.repeat.set(repeatX,repeatY);
  t.anisotropy=8;
  t.needsUpdate=true;
  return t;
 }
 function stone(ctx,n){
  ctx.fillStyle='#343639';ctx.fillRect(0,0,n,n);
  const cols=12,rows=10,w=n/cols,h=n/rows;
  for(let row=0;row<rows;row++){
   for(let col=-1;col<=cols;col++){
    const offset=(row%2)*w*.46;
    const x=col*w+offset+2,y=row*h+2;
    const variation=hash(row*127+col*79+43);
    const q=Math.round(183+variation*49);
    ctx.fillStyle='rgb('+q+','+(q-2)+','+(q-5)+')';
    ctx.fillRect(x,y,w-4,h-4);
    ctx.fillStyle='rgba(255,250,237,.15)';
    ctx.fillRect(x+2,y+2,w-9,2.3);
    ctx.fillStyle='rgba(35,31,30,.24)';
    ctx.fillRect(x+2,y+h-6,w-8,2.3);
    // Two naturally uneven weathering marks per individual stone.
    for(let k=0;k<2;k++){
     const rx=x+8+hash(row*241+col*71+k)*Math.max(1,w-20);
     const ry=y+6+hash(row*467+col*193+k)*Math.max(1,h-13);
     ctx.fillStyle='rgba(46,50,51,'+(.04+hash(row*31+col*17+k)*.08)+')';
     ctx.fillRect(rx,ry,2+hash(k+row*41)*8,1+hash(k+col*67)*5);
    }
   }
  }
 }
 function timber(ctx,n){
  ctx.fillStyle='#d8d3c9';ctx.fillRect(0,0,n,n);
  for(let i=0;i<22;i++){
   const x=i*n/22;
   const v=Math.round(209+hash(i*97+8)*39);
   ctx.fillStyle='rgb('+v+','+Math.max(0,v-3)+','+Math.max(0,v-10)+')';
   ctx.fillRect(x+1,0,n/22-2,n);
   ctx.fillStyle='rgba(59,45,33,.16)';
   ctx.fillRect(x+n/22-2,0,2,n);
   for(let j=0;j<8;j++){
    const py=(j+hash(i*211+j*89))*n/8;
    ctx.fillStyle='rgba(64,47,32,'+(.055+hash(i*317+j*37)*.11)+')';
    ctx.fillRect(x+3+hash(i*47+j*17)*(n/22-9),py,1,19+hash(i*59+j*73)*48);
   }
   if(i%3===0){
    const y=80+hash(i*13+7)*(n-160);
    ctx.beginPath();
    ctx.ellipse(x+n/44,y,3,11,0,0,Math.PI*2);
    ctx.fillStyle='rgba(72,52,37,.22)';ctx.fill();
   }
  }
 }
 function earth(ctx,n){
  ctx.fillStyle='#b2b8a4';ctx.fillRect(0,0,n,n);
  for(let i=0;i<1250;i++){
   const x=hash(i*71+11)*n,y=hash(i*113+9)*n;
   const r=3+hash(i*23+4)*21;
   ctx.fillStyle=i%7===0?'rgba(81,65,49,.08)':
     i%4===0?'rgba(71,99,56,.12)':'rgba(228,216,182,.055)';
   ctx.beginPath();ctx.ellipse(x,y,r,r*(.35+hash(i*7+2)*.6),0,0,Math.PI*2);ctx.fill();
  }
  for(let i=0;i<3;i++){
   const x=n*(.30+i*.17);
   ctx.fillStyle='rgba(62,51,36,.07)';
   ctx.fillRect(x,0,n*.025,n);
  }
 }
 function block(THREE,parent,x,y,z,w,h,d,mat){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  mesh.name='KTK_VIS20_COSMETIC_NO_COLLIDER';
  mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;
  parent.add(mesh);return mesh;
 }
 function wheelHub(THREE,parent,x,y,z,r,material){
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(r*.24,r*.24,.42,12),material);
  hub.rotation.z=Math.PI/2;
  hub.position.set(x,y,z);hub.castShadow=true;
  parent.add(hub);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(r*.57,r*.055,7,16),material);
  ring.rotation.y=Math.PI/2;
  ring.position.set(x+(x>=0?.20:-.20),y,z);
  parent.add(ring);
  return 2;
 }
 function install(THREE,doc,parts,o){
  if(!THREE||!doc||!parts||!o||
      !o.stone||!o.gateMat||!o.wood||!o.towerWood||
      !o.approach||!o.ram||!o.catapult||!o.tower||
      !o.bridge||!o.gate||!o.catapultArm)
   throw Error('V20 requires real original G5.4 siege parts / genuine equipment');
  if(parts.userData?.ktkSiegeVisualV20)
   return parts.userData.ktkSiegeVisualV20;
  const stoneMap=texture(THREE,doc,512,stone,3,1);
  const gateMap=texture(THREE,doc,512,timber,1.8,1);
  const woodMap=texture(THREE,doc,512,timber,1.2,1.4);
  const towerMap=texture(THREE,doc,512,timber,1,2);
  const groundMap=texture(THREE,doc,768,earth,1,1);
  for(const [material,map,bump] of [
   [o.stone,stoneMap,.065],[o.gateMat,gateMap,.055],
   [o.wood,woodMap,.05],[o.towerWood,towerMap,.05],
   [o.approach.material,groundMap,.02]]){
   material.map=map;material.bumpMap=map;material.bumpScale=bump;
   material.needsUpdate=true;
  }
  const borderMat=new THREE.MeshStandardMaterial({
   color:0x85878a,map:stoneMap,roughness:.94,metalness:0});
  const lightStone=new THREE.MeshStandardMaterial({
   color:0x999595,map:stoneMap,roughness:.96});
  const timberMat=new THREE.MeshStandardMaterial({
   color:0x95724d,map:woodMap,roughness:.94});
  const iron=new THREE.MeshStandardMaterial({
   color:0x4c5358,metalness:.55,roughness:.64});
  const rope=new THREE.MeshStandardMaterial({
   color:0x857257,roughness:1});
  const bannerMat=new THREE.MeshStandardMaterial({
   color:0x8c342d,side:THREE.DoubleSide,roughness:.93});

  let stoneTrim=0,gateTrim=0,ramTrim=0,catTrim=0,towerTrim=0,tracks=0;
  // The first-person camera exposed the native ram's oversized flat grey
  // metal roof. This is the ORIGINAL 3.6x5.5 siege mesh, not a new canopy.
  // Retain its place in the original moving ram group and reduce its bulky
  // visible thickness; match the timber shingles instead of bare steel.
  const originalRamRoof=o.ram.children.find(mesh=>{
   const p=mesh.geometry?.parameters;
   return p&&Math.abs(p.width-3.6)<.001&&
    Math.abs(p.height-.35)<.001&&Math.abs(p.depth-5.5)<.001;
  });
  if(!originalRamRoof)throw Error('V20: authentic ram canopy mesh missing');
  originalRamRoof.material=timberMat;
  originalRamRoof.scale.y=.48;
  originalRamRoof.position.y=2.49;

  // Original southern gate occupies X [-8,8], wall faces are Z=-44.5.
  // Relief details sit against the EXISTING solid wall, never pretending
  // to create a new passage/blocker inside the walkable siege courtyard.
  for(const x of [-40,-32,-24,-16,16,24,32,40]){
   block(THREE,parts,x,3.15,-44.59,.47,6.0,.17,borderMat);
   block(THREE,parts,x,6.45,-44.70,.84,.22,.35,lightStone);
   stoneTrim+=2;
  }
  for(const x of [-9.55,9.55]){
   block(THREE,parts,x,3.45,-44.72,1.8,6.9,.4,lightStone);
   block(THREE,parts,x,7.15,-44.72,2.2,.42,.55,borderMat);
   stoneTrim+=2;
  }
  block(THREE,parts,0,7.34,-44.64,17.2,.68,.74,lightStone);stoneTrim++;
  // The historic original castle guard-wall above the main curtain is
  // still rendered by the original engine. Cover its exposed outer face,
  // avoiding the untextured dark-grey billboard seen in first-person QA.
  // This 8cm relief does not add to collider/nav/weapon target lists.
  block(THREE,parts,0,9.5,-44.81,91.9,4.93,.08,borderMat);stoneTrim++;
  for(let i=0;i<9;i++){
   const x=-7.25+i*1.81;
   block(THREE,parts,x,7.78,-44.70,1.75,.22,.48,borderMat);
   stoneTrim++;
  }
  for(const x of [-42,-38,-34,-30,-26,-22,-18,-14,-10,10,14,18,22,26,30,34,38,42]){
   // A raised cap strip on the true 7 m wall; no extra standing area,
   // solid collision or false cover for native G5.4 hitscans.
   block(THREE,parts,x,7.10,-44.53,3.35,.19,.50,lightStone);
   stoneTrim++;
  }

  // All door cosmetics are attached to the live gate mesh; whenever the
  // real gate's 600 HP reaches zero, the entire assembly hides immediately.
  for(const x of [-3.85,3.85]){
   for(const y of [-2.05,.18,2.23]){
    block(THREE,o.gate,x,y,-2.81,1.8,.16,.15,iron);
    gateTrim++;
   }
   const handle=new THREE.Mesh(new THREE.TorusGeometry(.39,.09,8,20),iron);
   handle.name='KTK_VIS20_GATE_RING_FOLLOWS_ACTUAL_GATE';
   handle.position.set(x*.22,-.10,-2.95);
   o.gate.add(handle);gateTrim++;
   block(THREE,o.gate,x*.22,-.72,-2.85,.11,.45,.16,iron);gateTrim++;
  }
  for(const x of [-5.5,-2.75,0,2.75,5.5]){
   block(THREE,o.gate,x,-2.5,-2.87,.28,.19,.18,iron);gateTrim++;
  }
  for(const y of [-2.1,2.15]){
   for(const x of [-6.7,-4.7,-2.7,-.7,.7,2.7,4.7,6.7]){
    block(THREE,o.gate,x,y,-2.91,.17,.17,.16,iron);gateTrim++;
   }
  }

  // Match the actual native moving ram's roof: timber shingles cover its
  // original broad metal slab; no mesh is appended to ram collision data.
  for(let i=0;i<13;i++){
   const z=-2.45+i*.40;
   const plank=block(THREE,o.ram,0,2.645,z,3.65,.12,.36,
    i%3===0?timberMat:o.wood);
   plank.rotation.y=((i%3)-1)*.017;
   ramTrim++;
  }
  for(const x of [-1.68,1.68]){
   for(const z of [-2.0,2.0]){
    block(THREE,o.ram,x,1.5,z,.18,2.0,.18,timberMat);ramTrim++;
    ramTrim+=wheelHub(THREE,o.ram,x*1.02,.8,z,.75,iron);
   }
   const brace=block(THREE,o.ram,x,1.65,0,.19,2.9,.19,timberMat);
   brace.rotation.x=x>0?.30:-.30;ramTrim++;
  }
  for(const z of [-2.40,2.40]){
   block(THREE,o.ram,0,2.76,z,3.83,.16,.17,iron);ramTrim++;
  }

  // The authentic catapult launch arm rotates by the existing damage/physics
  // state; the leather sling added to it is a child of THAT real arm.
  for(const x of [-1.85,1.85]){
   for(const z of [-1.8,1.8]){
    catTrim+=wheelHub(THREE,o.catapult,x,.75,z,.68,iron);
   }
   const brace=block(THREE,o.catapult,x,2.1,0,.16,2.95,.18,timberMat);
   brace.rotation.x=x>0?.29:-.29;catTrim++;
  }
  const sling=new THREE.Mesh(
   new THREE.SphereGeometry(.62,12,7,0,Math.PI*2,0,Math.PI*.58),
   new THREE.MeshStandardMaterial({color:0x604533,side:THREE.DoubleSide,roughness:1}));
  sling.rotation.x=Math.PI;
  sling.position.set(0,.28,2.36);
  sling.scale.set(1,.28,1);sling.name='KTK_VIS20_AUTHENTIC_ARM_SLING';
  o.catapultArm.add(sling);catTrim++;
  for(const x of [-.36,.36]){
   block(THREE,o.catapultArm,x,.22,1.99,.065,.075,1.18,rope);catTrim++;
  }
  for(const z of [-2,2]){
   block(THREE,o.catapult,0,2.65,z,3.35,.18,.18,rope);catTrim++;
  }
  for(const x of [-1.63,1.63]){
   const timberBrace=block(THREE,o.catapult,x,1.60,.25,.19,2.6,.18,timberMat);
   timberBrace.rotation.x=x>0?.40:-.40;catTrim++;
  }
  for(const z of [-1.65,1.65]){
   block(THREE,o.catapult,0,2.48,z,3.6,.17,.18,iron);catTrim++;
  }

  // The same real climbable 8-m siege tower, not a replacement fake tower.
  // Only side faces are clad. The soldier ramp and bridge central lane remain
  // entirely OPEN; the native side collision beams already exist at x=±2.1.
  for(const side of [-1,1]){
   for(let i=0;i<10;i++){
    const y=1.30+i*.67;
    const plank=block(THREE,o.tower,side*2.22,y,0,.14,.58,3.95,
     i%4===0?timberMat:o.towerWood);
    plank.rotation.x=(i%3-1)*.014;towerTrim++;
   }
   for(const z of [-1.85,1.85]){
    const brace=block(THREE,o.tower,side*2.27,4,z,.17,7.0,.17,timberMat);
    brace.rotation.z=side*.15;towerTrim++;
    towerTrim+=wheelHub(THREE,o.tower,side*2.15,.78,z,.70,iron);
   }
   const banner=new THREE.Mesh(new THREE.PlaneGeometry(1.65,2.25),bannerMat);
   banner.position.set(side*2.305,5.15,0.3);
   banner.rotation.y=side*Math.PI/2;
   banner.name='KTK_VIS20_SIEGE_TOWER_BANNER';
   o.tower.add(banner);towerTrim++;
   block(THREE,o.tower,side*2.24,8.60,0,.21,.72,4.1,iron);towerTrim++;
  }
  for(const z of [-1.9,1.9]){
   block(THREE,o.tower,0,8.35,z,4.3,.16,.26,iron);towerTrim++;
  }
  for(const side of [-1,1]){
   for(const z of [-1.40,1.40]){
    const tie=block(THREE,o.tower,side*2.28,4.20,z,.18,7.35,.15,timberMat);
    tie.rotation.x=z>0?.33:-.33;towerTrim++;
   }
  }

  // Wheel ruts drawn on the terrain itself. Both are visually low,
  // incapable of stopping/rerouting men or intercepting cannon shot.
  const rutMaterial=new THREE.MeshBasicMaterial({
   color:0x584b33,transparent:true,opacity:.33,depthWrite:false});
  for(const [x,z,width,length] of [
   [-1.38,-92,.63,72],[1.38,-92,.63,72],
   [-23.5,-92,.54,37],[-20.6,-92,.54,37]]){
   const track=new THREE.Mesh(new THREE.PlaneGeometry(width,length),rutMaterial);
   track.rotation.x=-Math.PI/2;
   track.position.set(x,-.021,z);
   track.name='KTK_VIS20_DECORATIVE_WHEEL_RUT_NO_COLLISION';
   parts.add(track);tracks++;
  }
  const result={
   installed:true,textureMaps:5,
   originalRamRoofReskinned:true,guardWallStoneCladding:true,
   wallTrimCount:stoneTrim,gateTrimCount:gateTrim,
   ramTrimCount:ramTrim,catapultTrimCount:catTrim,
   towerTrimCount:towerTrim,groundWheelTracks:tracks,
   authenticGateMesh:o.gate,authenticTower:o.tower,
   authenticRam:o.ram,authenticCatapult:o.catapult,
   authenticCatapultArm:o.catapultArm,
   noColliders:true,noProjectileTargets:true,noNewSoldiers:true,
   originalBattleEngine:true
  };
  parts.userData=parts.userData||{};
  parts.userData.ktkSiegeVisualV20=result;
  return result;
 }
 return Object.freeze({install});
})();

/** Kill the King VIS-21: read-only native UI skin. No input, game state, battle, equipment or physics changes. */
const KTKNativeUiV21=(()=>{
 'use strict';
 const STYLE_ID='ktk-native-ui-v21-styles';
 const CSS="body.ktk-ui-v21{--ktk-panel:#101923;--ktk-panel-deep:#0a121b;--ktk-gold:#c9a56a;--ktk-ivory:#f1e7d2;--ktk-muted:#acb9b6;--ktk-border:rgba(206,166,105,.62);--ktk-shadow:0 12px 30px rgba(3,7,12,.45),inset 0 1px 0 rgba(255,246,215,.08)}\nbody.ktk-ui-v21 #hud .hud-box{background:linear-gradient(160deg,rgba(30,43,49,.94),rgba(8,17,26,.94))!important;border:1px solid rgba(192,161,108,.53)!important;border-radius:9px!important;box-shadow:var(--ktk-shadow)!important;backdrop-filter:blur(5px)}\nbody.ktk-ui-v21 #hud .hud-box :is(strong,span){text-shadow:0 1px 3px rgba(0,0,0,.27)}\nbody.ktk-ui-v21 #hud #radar-canvas{border:1px solid #826c4d!important;border-radius:6px!important;box-shadow:inset 0 0 0 1px rgba(230,199,140,.08)}\nbody.ktk-ui-v21 #hud #hud-timer{color:#eac784!important;font-variant-numeric:tabular-nums}\nbody.ktk-ui-v21 #hud #hud-hp-bar{background:linear-gradient(90deg,#629d73,#b7d79c)!important;border-radius:6px!important;box-shadow:0 0 10px rgba(74,136,93,.34)!important}\nbody.ktk-ui-v21 #hud #hud-status-badge{border:1px solid rgba(188,162,115,.45);background:rgba(195,160,102,.13)!important}\nbody.ktk-ui-v21 #hud #hud-ammo{font-variant-numeric:tabular-nums;color:#f8edd9!important}\nbody.ktk-ui-v21 #hud #hud-ability-badge{border-color:rgba(224,188,126,.45)!important;background:rgba(162,117,53,.16)!important;color:#efd2a0!important}\nbody.ktk-ui-v21 #hud :is(#pill-1,#pill-2,#pill-3,#pill-4){padding:6px 9px!important;border-radius:7px!important}\nbody.ktk-ui-v21 #hud #kill-feed>div{background:rgba(14,23,30,.91)!important;border-left:2px solid #b79259!important;border-radius:6px;padding:6px 8px;box-shadow:0 4px 15px rgba(0,0,0,.27)}\nbody.ktk-ui-v21 #hud .krunker-title{font-family:Georgia,\"Palatino Linotype\",serif!important;font-weight:900!important;font-style:normal!important;letter-spacing:-.8px!important;text-shadow:0 2px 12px rgba(0,0,0,.62)!important}\nbody.ktk-ui-v21 #meadow-army-hud{background:linear-gradient(160deg,rgba(39,48,49,.96),rgba(11,22,28,.97))!important;border:1px solid #9c7c4d!important;border-top:3px solid #d2ab6b!important;border-radius:10px!important;color:var(--ktk-ivory)!important;box-shadow:var(--ktk-shadow)!important;scrollbar-color:#aa8753 #15242c}\nbody.ktk-ui-v21 #meadow-army-hud>div:first-child{font-family:Georgia,\"Palatino Linotype\",serif!important;color:#efcd8d!important;font-size:12px!important;line-height:1.3;letter-spacing:.2px}\nbody.ktk-ui-v21 #meadow-army-hud details{border-top:1px solid rgba(197,167,112,.3);margin-top:10px!important;padding-top:7px!important}\nbody.ktk-ui-v21 #meadow-army-hud details summary{color:#ecd09c!important;letter-spacing:.5px;font-size:11px!important;border-radius:6px;padding:4px!important}\nbody.ktk-ui-v21 #meadow-army-hud details summary:hover{background:rgba(193,155,92,.12)}\nbody.ktk-ui-v21 #meadow-army-hud .army-commands{gap:4px!important;margin-top:5px!important}\nbody.ktk-ui-v21 #meadow-army-hud .army-commands button,body.ktk-ui-v21 #army-tactical-overlay .army-commands button{color:#eae3d6!important;background:linear-gradient(#314047,#1b2a32)!important;border:1px solid rgba(188,159,113,.43)!important;border-radius:6px!important;font-size:11px!important;font-weight:750!important;padding:7px 9px!important;transition:background .15s ease,border-color .15s ease}\nbody.ktk-ui-v21 #meadow-army-hud .army-commands button:hover,body.ktk-ui-v21 #army-tactical-overlay .army-commands button:hover{background:#4b514d!important;border-color:#e1bb80!important}\nbody.ktk-ui-v21 #meadow-army-hud .army-commands button.selected,body.ktk-ui-v21 #army-tactical-overlay .army-commands button.selected{background:linear-gradient(#796143,#514533)!important;color:#fff1cb!important;border-color:#e5c087!important}\nbody.ktk-ui-v21 #meadow-army-hud #army-command-progress{border-left:3px solid #7da18b;padding:5px 8px;background:rgba(78,123,87,.11);border-radius:2px;font-size:11px!important}\nbody.ktk-ui-v21 #native-siege-panel{background:linear-gradient(155deg,rgba(40,47,48,.97),rgba(11,20,27,.97))!important;border:1px solid #a18458!important;border-top:3px solid #e4b977!important;border-radius:11px!important;box-shadow:var(--ktk-shadow)!important;color:#f0e7d6!important;scrollbar-color:#b49365 #15242c;backdrop-filter:blur(6px)}\nbody.ktk-ui-v21 #native-siege-panel>div:first-child{font-family:Georgia,\"Palatino Linotype\",serif!important;color:#edc98b!important;font-weight:900!important;letter-spacing:.35px!important;font-size:14px!important;padding-bottom:8px;border-bottom:1px solid rgba(222,181,114,.26)}\nbody.ktk-ui-v21 #native-siege-panel #native-siege-stats{color:#e4dfd5!important;font-size:12px!important;line-height:1.7!important;font-variant-numeric:tabular-nums}\nbody.ktk-ui-v21 #native-siege-panel>div.flex{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:7px!important}\nbody.ktk-ui-v21 #native-siege-panel button{border:1px solid rgba(214,176,112,.55)!important;border-radius:8px!important;background:linear-gradient(155deg,#4d4b3d,#263238)!important;color:#f1e5cf!important;padding:9px 6px!important;font-size:11px!important;line-height:1.45!important;font-weight:850!important;min-height:52px;white-space:normal!important;transition:background .16s,border-color .16s}\nbody.ktk-ui-v21 #native-siege-panel button:hover:not(:disabled){border-color:#f1d092!important;background:linear-gradient(155deg,#726041,#38403d)!important}\nbody.ktk-ui-v21 #native-siege-panel button:disabled{opacity:.43!important;filter:grayscale(.35)!important;cursor:not-allowed!important}\nbody.ktk-ui-v21 #native-siege-panel #native-siege-assault-order{grid-column:1/-1;background:linear-gradient(120deg,#693b34,#483a35)!important;border-color:rgba(206,125,99,.65)!important}\nbody.ktk-ui-v21 #native-siege-panel #native-siege-assault-order:not(:disabled){opacity:1!important;border-color:#df9b7d!important;color:#fff1e2!important}\nbody.ktk-ui-v21 #native-siege-panel #native-siege-notice{border-top:1px solid rgba(220,182,122,.22);padding-top:7px;color:#c9d4d0!important;line-height:1.5!important}\nbody.ktk-ui-v21 #army-tactical-overlay{background:rgba(5,11,18,.93)!important;backdrop-filter:blur(9px)}\nbody.ktk-ui-v21 #army-tactical-overlay>div{background:linear-gradient(150deg,#2b383d,#0d1a24)!important;border:1px solid #c4a071!important;border-top:3px solid #d9b578!important;border-radius:13px!important;box-shadow:0 20px 55px rgba(0,0,0,.55)!important}\nbody.ktk-ui-v21 #army-tactical-overlay :is(strong,.text-amber-300){color:#ebc689!important}\nbody.ktk-ui-v21 #army-tactical-overlay #army-tactical-canvas{border:2px solid #b9a17b!important;border-radius:7px!important;box-shadow:0 6px 18px rgba(0,0,0,.35)!important}\nbody.ktk-ui-v21 #army-tactical-overlay .army-map-control{background:#394b50!important;border:1px solid #b99d75!important;color:#f2e5cf!important;border-radius:7px!important;padding:7px 10px!important}\nbody.ktk-ui-v21 #match-live-scoreboard .match-live-panel{background:linear-gradient(155deg,rgba(41,49,51,.98),rgba(12,21,30,.98))!important;border:1px solid #be9b66!important;border-top:3px solid #e4bb80!important;border-radius:12px!important;box-shadow:var(--ktk-shadow)!important}\nbody.ktk-ui-v21 #match-results-overlay{background:radial-gradient(ellipse at center,rgba(64,65,60,.18),rgba(5,10,17,.95))!important;backdrop-filter:blur(11px)!important}\nbody.ktk-ui-v21 #match-results-overlay>section{background:linear-gradient(155deg,#303a3d,#111d26 60%,#0a141c)!important;border:1px solid #c8a46c!important;border-top:4px solid #e0b779!important;border-radius:16px!important;box-shadow:0 24px 80px rgba(0,0,0,.7)!important}\nbody.ktk-ui-v21 #match-results-overlay #match-winner-title{color:#f4d49b!important;font-family:Georgia,\"Palatino Linotype\",serif!important;text-shadow:0 3px 16px rgba(0,0,0,.45)}\nbody.ktk-ui-v21 #match-results-overlay #match-results-table>div{background:rgba(36,50,55,.78)!important;border:1px solid rgba(202,172,124,.18)!important;border-radius:7px!important}\nbody.ktk-ui-v21 #match-results-overlay button{border:1px solid rgba(222,184,119,.7)!important;border-radius:9px!important;background:linear-gradient(150deg,#564735,#31383b)!important;color:#f4e6cd!important;box-shadow:0 5px 13px rgba(0,0,0,.25)!important}\nbody.ktk-ui-v21 #match-results-overlay #match-replay-btn{background:linear-gradient(170deg,#e7c78d,#b48549)!important;color:#201a12!important;border-color:#f4dbab!important}\nbody.ktk-ui-v21 #match-results-overlay button:hover{filter:brightness(1.16)}\n@media(max-width:800px){body.ktk-ui-v21 #native-siege-panel button{min-height:42px!important;padding:5px!important;font-size:10px!important}}\n@media(max-width:580px){body.ktk-ui-v21 #hud>div:last-child>div:first-child{width:min(47vw,210px)!important}body.ktk-ui-v21 #hud>div:last-child>div:last-child{max-width:48vw!important}body.ktk-ui-v21 #hud>div:last-child .hud-box{padding:6px!important}body.ktk-ui-v21 #hud #hud-class-tip{font-size:9px!important}body.ktk-ui-v21 #native-siege-panel{max-width:45vw!important;padding:6px!important}body.ktk-ui-v21 #native-siege-panel>div.flex{grid-template-columns:1fr!important}body.ktk-ui-v21 #native-siege-panel button{min-height:32px!important;font-size:9px!important}}";
 const BATTLE_OVERRIDE=[
  'body.ktk-ui-v21.ktk-native-battle-ui #native-siege-panel.ktk-siege-slim{background:linear-gradient(155deg,rgba(40,47,48,.97),rgba(11,20,27,.97))!important;border:1px solid #a18458!important;border-top:3px solid #e4b977!important;box-shadow:var(--ktk-shadow)!important;border-radius:11px!important}',
  'body.ktk-ui-v21.ktk-native-battle-ui #meadow-army-hud.ktk-siege-slim{background:linear-gradient(160deg,rgba(39,48,49,.96),rgba(11,22,28,.97))!important;border:1px solid #9c7c4d!important;border-top:3px solid #d2ab6b!important;box-shadow:var(--ktk-shadow)!important;border-radius:10px!important}',
  'body.ktk-ui-v21.ktk-native-battle-ui #hud > div:first-child > div:first-child .hud-box{background:linear-gradient(160deg,rgba(30,43,49,.94),rgba(8,17,26,.94))!important;border:1px solid rgba(192,161,108,.53)!important;box-shadow:var(--ktk-shadow)!important}',
 ].join('');
 const FINISHING_CSS="body.ktk-ui-v21 #native-siege-panel button:active:not(:disabled){transform:translateY(1px)!important;filter:brightness(.95)}\nbody.ktk-ui-v21 #meadow-army-hud .army-commands button:is([aria-pressed=\"true\"],[aria-selected=\"true\"],.selected),body.ktk-ui-v21 #army-tactical-overlay .army-commands button:is([aria-pressed=\"true\"],[aria-selected=\"true\"],.selected){box-shadow:inset 0 0 0 1px rgba(251,224,165,.24),0 0 0 1px rgba(216,182,121,.23)!important;color:#fff3d9!important}\nbody.ktk-ui-v21 #native-siege-panel button:is([aria-pressed=\"true\"],[aria-selected=\"true\"],.selected){border-color:#f1d69b!important;box-shadow:inset 0 0 0 1px rgba(255,231,174,.28),0 0 0 1px rgba(239,194,118,.16)!important;color:#fff5dd!important}\nbody.ktk-ui-v21 #native-siege-panel button:disabled{opacity:.57!important;filter:grayscale(.55)!important}\nbody.ktk-ui-v21 #native-siege-panel :is(#native-siege-tower-order,#native-siege-ram-order,#native-siege-cat-order,#native-siege-assault-order)::before{display:inline-block;min-width:1.3em;margin-right:3px;font:700 15px/1 Georgia,serif;color:#edc990;vertical-align:-1px;text-shadow:0 1px 2px rgba(0,0,0,.4)}\nbody.ktk-ui-v21 #native-siege-panel #native-siege-tower-order::before{content:\"♜\"}\nbody.ktk-ui-v21 #native-siege-panel #native-siege-ram-order::before{content:\"⚒\"}\nbody.ktk-ui-v21 #native-siege-panel #native-siege-cat-order::before{content:\"⌖\"}\nbody.ktk-ui-v21 #native-siege-panel #native-siege-assault-order::before{content:\"⚔\";color:#f0b59c}\nbody.ktk-ui-v21 #army-tactical-overlay .army-map-control:is([aria-pressed=\"true\"],.selected){border-color:#e4c18a!important;background:#665439!important;color:#fff1d7!important;box-shadow:inset 0 0 0 1px rgba(243,208,155,.2)}\nbody.ktk-ui-v21 #match-live-scoreboard .match-live-panel,body.ktk-ui-v21 #match-results-overlay #match-results-table{font-variant-numeric:tabular-nums}\nbody.ktk-ui-v21 #match-results-overlay>section{max-height:calc(100dvh - 28px)!important;overflow-y:auto!important;scrollbar-color:#9e7b4c #15232d}\nbody.ktk-ui-v21 #army-tactical-overlay>div{max-height:calc(100dvh - 24px);overflow-y:auto;scrollbar-color:#9e7b4c #15232d}\n@media(max-width:580px){body.ktk-ui-v21 #army-tactical-overlay>div{width:calc(100vw - 16px)!important;max-width:calc(100vw - 16px)!important;max-height:calc(100dvh - 16px)!important}body.ktk-ui-v21 #match-results-overlay>section{max-width:calc(100vw - 16px)!important;padding:12px!important}body.ktk-ui-v21 #native-siege-panel :is(#native-siege-tower-order,#native-siege-ram-order,#native-siege-cat-order,#native-siege-assault-order)::before{font-size:12px;min-width:1.1em;margin-right:2px}}\n@media(prefers-reduced-motion:no-preference){body.ktk-ui-v21 #match-results-overlay>section{animation:ktk-v21-result-enter .24s ease-out both}@keyframes ktk-v21-result-enter{from{opacity:.5;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}}\n@media(prefers-reduced-motion:reduce){body.ktk-ui-v21 #match-results-overlay>section{animation:none!important}body.ktk-ui-v21 #native-siege-panel button:active:not(:disabled){transform:none!important}}";
 function install(doc){
  if(!doc||!doc.head||!doc.body)throw Error('V21 UI requires original game document');
  if(doc.getElementById(STYLE_ID))return false;
  for(const id of ['hud','meadow-army-hud','native-siege-panel','match-results-overlay','army-tactical-overlay'])
   if(!doc.getElementById(id))throw Error('V21 original native UI missing: '+id);
  const el=doc.createElement('style');el.id=STYLE_ID;el.textContent=CSS+'\n'+BATTLE_OVERRIDE+'\n'+FINISHING_CSS;doc.head.appendChild(el);
  doc.body.classList.add('ktk-ui-v21');
  for(const title of doc.querySelectorAll('#hud .krunker-title')){
   const span=title.querySelector('span');if(!span)continue;
   for(const node of title.childNodes)if(node.nodeType===3){node.nodeValue='KILL THE ';break;}
   span.textContent='KING';title.setAttribute('aria-label','Kill the King');
  }
  return true;
 }
 function status(doc){
  const find=id=>doc?.getElementById(id);
  const st=id=>{const e=find(id);return e&&doc.defaultView?.getComputedStyle?doc.defaultView.getComputedStyle(e):null;};
  return {installed:!!find(STYLE_ID)&&!!doc?.body?.classList?.contains('ktk-ui-v21'),
   originalSiegeButtons:find('native-siege-panel')?.querySelectorAll('button').length||0,
   originalArmyOrderButtons:find('meadow-army-hud')?.querySelectorAll('[data-army-order]').length||0,
   canvas:!!find('game-canvas'),
   siegeBackground:st('native-siege-panel')?.backgroundImage||'',
   actualSiegeDisabled:!!find('native-siege-assault-order')?.disabled,
   renderOnly:true,noNewGameControls:true};
 }
 return Object.freeze({install,status});
})();

/** Kill the King V22: WAR ROOM - decorative-only polish over V21, no gameplay and no listeners. */
const KTKNativeUiV22=(()=>{
 'use strict';
 const STYLE_ID='ktk-native-ui-v22-styles';
 const CSS="\nbody.ktk-ui-v21.ktk-ui-v22{\n --ktk-v22-ink:#0a111a;--ktk-v22-stone:#18262d;--ktk-v22-brass:#d1aa6e;\n --ktk-v22-parchment:#f2e7d3;--ktk-v22-subtle:#b5c4c0;\n --ktk-v22-edge:rgba(206,170,115,.56);\n --ktk-v22-inset:inset 0 1px 0 rgba(255,239,192,.09);\n --ktk-v22-shadow:0 12px 32px rgba(0,4,12,.50),var(--ktk-v22-inset)\n}\nbody.ktk-ui-v21.ktk-ui-v22 #hud .hud-box{\n border-color:rgba(201,169,117,.62)!important;\n background:linear-gradient(155deg,rgba(34,46,48,.96),rgba(10,19,27,.95))!important;\n box-shadow:var(--ktk-v22-shadow)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #hud :is(#hud-timer,#hud-ammo){font-variant-numeric:tabular-nums;font-feature-settings:\"tnum\" 1}\nbody.ktk-ui-v21.ktk-ui-v22 #hud #hud-timer{color:#f2d398!important;text-shadow:0 1px 4px #070b0f!important}\nbody.ktk-ui-v21.ktk-ui-v22 #hud #hud-ammo{color:#fff0d2!important;text-shadow:0 1px 4px #070b0f!important}\nbody.ktk-ui-v21.ktk-ui-v22 #hud #hud-status-badge{\n border:1px solid rgba(221,184,116,.57)!important;border-radius:6px!important;\n box-shadow:inset 0 1px rgba(255,255,255,.07)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #meadow-army-hud,\nbody.ktk-ui-v21.ktk-ui-v22 #native-siege-panel{\n border-top-color:#e0bc82!important;\n background:linear-gradient(140deg,rgba(40,49,47,.96),rgba(10,23,30,.97))!important;\n box-shadow:var(--ktk-v22-shadow)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #meadow-army-hud .army-commands button,\nbody.ktk-ui-v21.ktk-ui-v22 #army-tactical-overlay .army-commands button{\n border-radius:7px!important;min-height:28px;\n box-shadow:inset 0 1px rgba(255,255,255,.045)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #meadow-army-hud .army-commands button:is(.selected,[aria-pressed=\"true\"]),\nbody.ktk-ui-v21.ktk-ui-v22 #army-tactical-overlay .army-commands button:is(.selected,[aria-pressed=\"true\"]){\n border-color:#f0d09a!important;color:#fff2ce!important;\n box-shadow:inset 0 0 0 1px rgba(255,236,190,.25)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #native-siege-panel button{\n box-shadow:inset 0 1px 0 rgba(255,238,192,.06)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #native-siege-panel button:disabled{\n opacity:.53!important;filter:grayscale(.45)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #army-tactical-overlay>div,\nbody.ktk-ui-v21.ktk-ui-v22 #match-results-overlay>section{\n border-top-color:#e5be83!important;box-shadow:0 24px 60px rgba(0,0,0,.6)!important;\n background:linear-gradient(155deg,#35413f,#15252e 62%,#0d1823)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #match-results-overlay #match-results-table>div{\n background:rgba(25,39,45,.82)!important;\n border-left:3px solid rgba(209,168,104,.45)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #match-live-scoreboard .match-live-panel{\n background:linear-gradient(155deg,rgba(37,48,49,.98),rgba(9,19,27,.98))!important;\n box-shadow:var(--ktk-v22-shadow)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 :is(#meadow-army-hud,#native-siege-panel,#army-tactical-overlay) button:focus-visible{\n outline:3px solid #f6dca4!important;outline-offset:2px!important\n}\n@media(max-width:640px){\n body.ktk-ui-v21.ktk-ui-v22 #native-siege-panel{max-height:45dvh;overflow-y:auto}\n}";
 function install(doc){
  if(!doc||!doc.body||!doc.head)throw Error('V22 requires original game document');
  if(doc.getElementById(STYLE_ID))return false;
  if(!doc.body.classList.contains('ktk-ui-v21'))throw Error('V22 requires original V21 UI');
  for(const id of ['hud','meadow-army-hud','native-siege-panel','match-results-overlay','army-tactical-overlay'])
   if(!doc.getElementById(id))throw Error('V22 original UI missing: '+id);
  const style=doc.createElement('style');style.id=STYLE_ID;style.textContent=CSS;
  doc.head.appendChild(style);doc.body.classList.add('ktk-ui-v22');
  return true;
 }
 function status(doc){
  const find=id=>doc?.getElementById(id);
  return {installed:!!find(STYLE_ID)&&!!doc?.body?.classList?.contains('ktk-ui-v22'),
    siegeOrders:find('native-siege-panel')?.querySelectorAll('button').length||0,
    v21Retained:!!doc?.body?.classList?.contains('ktk-ui-v21'),
    sameNativeCanvas:!!find('game-canvas'),
    renderOnly:true,noNewControls:true,noGameStateMutation:true};
 }
 return Object.freeze({install,status});
})();

/** KTK V23 - decorative command heraldry, keeps original gameplay and events. */
const KTKNativeUiV23=(()=>{
 'use strict';
 const STYLE_ID='ktk-native-ui-v23-styles';
 const CSS="\n\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23{\n --v23-bronze:#d9b77f;--v23-ivory:#f7edd9;--v23-dark:#101b24;--v23-muted:#b6c2bf;\n --v23-line:rgba(216,182,122,.38);--v23-line-strong:rgba(235,203,148,.68);\n --v23-crest-shadow:0 8px 25px rgba(0,0,0,.37),inset 0 1px 0 rgba(248,220,164,.09)\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #hud .hud-box{\n border-top:2px solid rgba(220,185,123,.7)!important;\n background:linear-gradient(162deg,rgba(37,51,53,.94),rgba(8,18,27,.95))!important;\n box-shadow:var(--v23-crest-shadow)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #hud #hud-ammo,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #hud #hud-timer{\n color:var(--v23-ivory)!important;font-variant-numeric:tabular-nums;\n letter-spacing:.035em;text-shadow:0 2px 5px rgba(0,0,0,.54)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #meadow-army-hud,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #native-siege-panel{\n border-left:2px solid rgba(216,180,122,.55)!important;\n border-top:3px solid #dcb983!important;\n background:linear-gradient(154deg,rgba(40,48,48,.965),rgba(9,21,29,.965))!important;\n box-shadow:var(--v23-crest-shadow)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #meadow-army-hud>div:first-child,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #native-siege-panel>div:first-child{\n color:#f4d49a!important;text-shadow:0 2px 4px rgba(0,0,0,.4)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #meadow-army-hud .army-commands button,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #army-tactical-overlay .army-commands button,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #native-siege-panel button{\n border:1px solid rgba(201,174,130,.58)!important;\n background:linear-gradient(155deg,#34464c,#202d36)!important;\n color:#f1e6d5!important;border-radius:6px!important;\n box-shadow:inset 0 1px 0 rgba(255,234,186,.07)!important;\n text-shadow:0 1px 2px rgba(0,0,0,.24)\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #meadow-army-hud .army-commands button:is(.selected,[aria-pressed=\"true\"]),\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #army-tactical-overlay .army-commands button:is(.selected,[aria-pressed=\"true\"]),\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #native-siege-panel button:is(.selected,[aria-pressed=\"true\"]){\n border-color:#edcd95!important;background:linear-gradient(155deg,#766044,#4a493f)!important;\n color:#fff1d4!important;box-shadow:inset 0 0 0 1px rgba(255,228,176,.22)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #native-siege-panel #native-siege-assault-order{\n border-color:rgba(205,124,104,.7)!important;\n background:linear-gradient(160deg,#6e433e,#3b3436)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #native-siege-panel button:disabled{\n opacity:.47!important;filter:grayscale(.58)!important;\n cursor:not-allowed!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #army-tactical-overlay>div{\n border:1px solid rgba(211,177,122,.71)!important;\n border-top:4px solid #e3c08c!important;\n background:linear-gradient(150deg,#364244,#182932 58%,#0d1923)!important;\n box-shadow:0 25px 70px rgba(0,0,0,.65),inset 0 1px rgba(255,242,209,.09)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #army-tactical-overlay #army-tactical-canvas{\n border:2px solid rgba(216,185,130,.84)!important;\n box-shadow:0 9px 23px rgba(0,0,0,.33),0 0 0 3px rgba(213,181,125,.07)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #army-tactical-overlay .army-map-control{\n background:linear-gradient(155deg,#465759,#263b42)!important;\n border:1px solid rgba(203,180,139,.68)!important;\n color:#f1e8d9!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #match-live-scoreboard .match-live-panel,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #match-results-overlay>section{\n border:1px solid rgba(220,184,125,.7)!important;border-top:4px solid #e6c08b!important;\n background:linear-gradient(154deg,rgba(51,62,60,.98),rgba(15,30,40,.985) 60%,rgba(10,20,30,.99))!important;\n box-shadow:0 24px 70px rgba(0,0,0,.58)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #match-results-overlay #match-results-table>div:nth-child(even){\n background:rgba(41,55,57,.87)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #match-results-overlay :is(#match-winner-title,#match-results-table){\n font-variant-numeric:tabular-nums\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 :is(#army-tactical-overlay,#match-results-overlay) button:focus-visible{\n outline:2px solid #ffdfa0!important;outline-offset:3px!important\n}\n@media(max-height:700px){\n body.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #army-tactical-overlay>div{max-height:calc(100dvh - 18px);overflow-y:auto}\n}\n@media(max-width:620px){\n body.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #army-tactical-overlay>div{max-width:calc(100vw - 12px)!important;max-height:calc(100dvh - 14px)!important}\n body.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #match-results-overlay>section{max-width:calc(100vw - 14px)!important}\n}\n@media(prefers-contrast:more){\n body.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23 #hud .hud-box{border-color:#f1ce91!important}\n}";
 function install(doc){
  if(!doc?.body||!doc.head)throw Error('V23 requires native game document');
  if(doc.getElementById(STYLE_ID))return false;
  if(!doc.body.classList.contains('ktk-ui-v21')||!doc.body.classList.contains('ktk-ui-v22'))throw Error('V23 requires approved V21 and V22');
  for(const id of ['hud','meadow-army-hud','native-siege-panel','army-tactical-overlay','match-results-overlay'])if(!doc.getElementById(id))throw Error('V23 native UI missing: '+id);
  const style=doc.createElement('style');style.id=STYLE_ID;style.textContent=CSS;
  doc.head.appendChild(style);doc.body.classList.add('ktk-ui-v23');
  return true;
 }
 function status(doc){
  return {installed:!!doc?.getElementById(STYLE_ID)&&!!doc?.body?.classList?.contains('ktk-ui-v23'),
   roleCards:[...cards].filter(c=>!!c.getAttribute('data-ktk-v23-role')).length,
   originalSiegeControls:doc?.getElementById('native-siege-panel')?.querySelectorAll('button').length||0,
   v21Retained:!!doc?.body?.classList?.contains('ktk-ui-v21'),v22Retained:!!doc?.body?.classList?.contains('ktk-ui-v22'),
   sameOriginalCanvas:!!doc?.getElementById('game-canvas'),cosmeticOnly:true,noAdditionalInputs:true};
 }
 return Object.freeze({install,status});
})();

/** KTK V24 War Council — read-only visual composition, original native game only. */
const KTKNativeUiV24=(()=>{
 'use strict';
 const STYLE_ID='ktk-native-ui-v24-styles';
 const CSS="\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24{\n --v24-canvas:#09141d;--v24-iron:#1e3037;--v24-gilt:#e3bf84;\n --v24-text:#f6e9d0;--v24-caption:#c7cabd;--v24-edge:rgba(211,179,127,.48);\n --v24-soft-shadow:0 10px 26px rgba(0,0,0,.37),inset 0 1px rgba(255,237,196,.07)\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #hud .hud-box{\n border:1px solid rgba(217,190,141,.52)!important;\n border-top:2px solid #dbb578!important;\n background:linear-gradient(151deg,rgba(42,56,55,.95),rgba(9,24,32,.96))!important;\n box-shadow:0 8px 24px rgba(0,0,0,.35),inset 0 1px rgba(255,241,213,.07)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #hud :is(#hud-ammo,#hud-timer){\n font-variant-numeric:tabular-nums;color:#f8ebd5!important;\n text-shadow:0 2px 6px rgba(0,0,0,.6)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #meadow-army-hud,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #native-siege-panel{\n border:1px solid rgba(220,185,122,.56)!important;\n border-top:3px solid #e3bc7c!important;\n border-radius:9px!important;\n background:linear-gradient(149deg,rgba(45,57,54,.965),rgba(10,25,33,.97))!important;\n box-shadow:0 11px 31px rgba(0,0,0,.46),inset 0 1px rgba(246,220,171,.06)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #meadow-army-hud .army-commands button,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #army-tactical-overlay .army-commands button,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #native-siege-panel button{\n border:1px solid rgba(210,180,131,.57)!important;\n border-radius:6px!important;\n color:#f5e9d6!important;\n background:linear-gradient(155deg,#344b4f,#1c333c)!important;\n box-shadow:inset 0 1px rgba(248,229,187,.08)!important;\n font-variant-numeric:tabular-nums;\n transition:border-color .15s ease,background .15s ease!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #meadow-army-hud .army-commands button:is(.selected,[aria-selected=\"true\"],[aria-pressed=\"true\"]),\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #army-tactical-overlay .army-commands button:is(.selected,[aria-selected=\"true\"],[aria-pressed=\"true\"]),\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #native-siege-panel button:is(.selected,[aria-selected=\"true\"],[aria-pressed=\"true\"]){\n background:linear-gradient(152deg,#866a47,#4b4e42)!important;\n border-color:#f3d69e!important;color:#fff1d7!important;\n box-shadow:inset 0 0 0 1px rgba(255,236,193,.18),0 2px 8px rgba(0,0,0,.23)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #native-siege-panel button:disabled{\n opacity:.46!important;filter:grayscale(.58)!important;cursor:not-allowed!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #army-tactical-overlay>div{\n border:1px solid rgba(224,192,136,.73)!important;border-top:4px solid #e8c58e!important;\n border-radius:11px!important;box-shadow:0 26px 73px rgba(0,0,0,.63)!important;\n background:linear-gradient(151deg,#394845,#20343b 55%,#0d1b27)!important;\n max-height:calc(100dvh - 22px)!important;overflow-y:auto\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #army-tactical-overlay #army-tactical-canvas{\n border:2px solid rgba(220,186,129,.79)!important;\n box-shadow:0 7px 22px rgba(0,0,0,.35),0 0 0 4px rgba(224,192,135,.055)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #army-tactical-overlay .army-map-control{\n background:linear-gradient(155deg,#405457,#263b43)!important;\n border:1px solid rgba(219,188,139,.64)!important;\n color:#f4ead8!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #match-live-scoreboard .match-live-panel,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #match-results-overlay>section{\n background:linear-gradient(149deg,rgba(53,64,60,.98),rgba(14,30,40,.985) 63%,rgba(9,21,31,.99))!important;\n border:1px solid rgba(219,186,131,.65)!important;\n border-top:4px solid #e4bf8b!important;border-radius:10px!important;\n box-shadow:0 21px 65px rgba(0,0,0,.57)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #match-results-overlay #match-results-table>div:nth-child(odd){\n background:rgba(28,46,51,.79)!important;border-left:3px solid rgba(226,186,122,.57)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #match-results-overlay #match-results-table>div:nth-child(even){\n background:rgba(41,56,55,.82)!important;border-left:3px solid rgba(206,168,110,.34)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 :is(#army-tactical-overlay,#meadow-army-hud,#native-siege-panel,#match-results-overlay) button:focus-visible{\n outline:3px solid #ffe2a6!important;outline-offset:2px!important;\n box-shadow:0 0 0 6px rgba(228,183,111,.14)!important\n}\n@media(max-width:640px){\n body.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #army-tactical-overlay>div{max-height:calc(100dvh - 14px)!important;max-width:calc(100vw - 12px)!important}\n body.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #match-results-overlay>section{max-width:calc(100vw - 14px)!important}\n}\n@media(prefers-contrast:more){\n body.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #hud .hud-box{border-color:#f6d69c!important}\n}\n@media(prefers-reduced-motion:reduce){\n body.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 :is(#meadow-army-hud,#native-siege-panel) button{transition:none!important}\n}";
 function install(doc){
  if(!doc?.body||!doc.head)throw Error('V24 requires native game document');
  if(doc.getElementById(STYLE_ID))return false;
  for(const prev of ['ktk-ui-v21','ktk-ui-v22','ktk-ui-v23'])if(!doc.body.classList.contains(prev))throw Error('V24 requires approved UI '+prev);
  for(const id of ['hud','meadow-army-hud','native-siege-panel','army-tactical-overlay','match-results-overlay'])if(!doc.getElementById(id))throw Error('V24 original UI missing: '+id);
  const style=doc.createElement('style');style.id=STYLE_ID;style.textContent=CSS;doc.head.appendChild(style);
  doc.body.classList.add('ktk-ui-v24');return true;
 }
 function status(doc){
  const get=id=>doc?.getElementById(id);
  return {installed:!!get(STYLE_ID)&&!!doc?.body?.classList?.contains('ktk-ui-v24'),
   originalSiegeOrders:get('native-siege-panel')?.querySelectorAll('button').length||0,
   originalCanvas:!!get('game-canvas'),
   v23Retained:!!doc?.body?.classList?.contains('ktk-ui-v23'),
   cosmeticOnly:true,noGameplayHooks:true};
 }
 return Object.freeze({install,status});
})();

/**
 * AK-SIEGE-25 — TRUE TWO-SIDED SIEGE. This augments the SAME original 3-map FPS.
 *
 * The old inner keep, physical gate, ram, catapult, tower, F6–F10 commands,
 * original 140 G5.4 soldiers and their AI remain the authorities.
 * The siege-only castle grows to an outer enceinte 224 × 228.5 (4.23x the
 * original 110 × 110 castle floor). The playable field grows from the original
 * 220 × 220 siege navigation region to 624 × 624 (8.04x area).
 *
 * Outer walls, north-bailey postern, barracks are REAL collidable world cover;
 * vegetation, crenellations, flags and dirt details are cosmetic.
 * The separate FFA castle and the Meadow are never resized.
 */
const KTKSiegeExpansionV25=(()=>{
 'use strict';
 const FIELD_HALF=312;
 const FORT_HALF_X=112;
 const FRONT=-44.5;
 const REAR=184;
 const ORIGINAL_CASTLE_SIDE=110;
 const ORIGINAL_SIEGE_SIDE=220;
 const CASTLE_WIDTH=FORT_HALF_X*2;
 const CASTLE_DEPTH=REAR-FRONT;
 const FIELD_SIDE=FIELD_HALF*2;
 const AREA_FACTOR=CASTLE_WIDTH*CASTLE_DEPTH/(ORIGINAL_CASTLE_SIDE**2);
 const MAP_FACTOR=FIELD_SIDE**2/(ORIGINAL_SIEGE_SIDE**2);
 function hash(n){
  let x=n|0;
  x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  return ((x^(x>>>16))>>>0)/4294967296;
 }
 function install(THREE,doc,parts,makeMesh,makeBox,materials){
  if(!THREE||!parts||!makeMesh||!makeBox||!materials?.stone)throw Error('AK25: original siege geometry required');
  const root=new THREE.Group();
  root.name='AK25_REAL_FORTIFIED_OUTER_CASTLE_AND_EIGHTFOLD_FIELD';
  parts.add(root); // nativeSiegeParts is hidden in original FFA and Meadow
  const stone=materials.stone;
  const wood=materials.wood;
  const gate=materials.gate;
  const roof=new THREE.MeshStandardMaterial({color:0x4b342d,roughness:.90});
  const flagBlue=new THREE.MeshStandardMaterial({color:0x21496b,roughness:.85,side:THREE.DoubleSide});
  const flagRed=new THREE.MeshStandardMaterial({color:0x852e32,roughness:.85,side:THREE.DoubleSide});
  const groundCanvas=doc.createElement('canvas');
  groundCanvas.width=256;groundCanvas.height=256;
  const g=groundCanvas.getContext('2d');
  if(!g)throw Error('AK25: ground texture needs canvas context');
  g.fillStyle='#777c52';g.fillRect(0,0,256,256);
  for(let i=0;i<2600;i++){
   const x=hash(i*57+9)*256,y=hash(i*131+47)*256;
   const p=hash(i*211+6);
   g.fillStyle=p>.66?'rgba(211,198,132,.10)':p>.33?'rgba(46,72,36,.12)':'rgba(112,85,60,.08)';
   g.fillRect(x,y,1+hash(i*19+5)*12,1+hash(i*23+7)*7);
  }
  const tex=new THREE.CanvasTexture(groundCanvas);
  if(THREE.SRGBColorSpace)tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=THREE.RepeatWrapping;tex.wrapT=THREE.RepeatWrapping;
  tex.repeat.set(18,18);tex.anisotropy=4;tex.needsUpdate=true;
  const dirtMat=new THREE.MeshStandardMaterial({color:0x9ba57c,map:tex,roughness:1});
  const field=new THREE.Mesh(new THREE.PlaneGeometry(FIELD_SIDE,FIELD_SIDE),dirtMat);
  field.rotation.x=-Math.PI/2;field.position.set(0,-.105,0);
  field.receiveShadow=true;field.name='AK25_EIGHTFOLD_SIEGE_FIELD';
  root.add(field);
  // A clearly readable approach to the real inner gate, not a second breach.
  const approachMat=new THREE.MeshStandardMaterial({color:0x786b50,roughness:1});
  const road=new THREE.Mesh(new THREE.PlaneGeometry(14,198),approachMat);
  road.rotation.x=-Math.PI/2;road.position.set(0,-.075,-209);
  road.receiveShadow=true;root.add(road);
  // Within the expanded castle, walkable north and side baileys surround
  // the original inner keep. Its north wall gets a 16m physical postern.
  const court=new THREE.Mesh(new THREE.PlaneGeometry(CASTLE_WIDTH-12,CASTLE_DEPTH-11),
   new THREE.MeshStandardMaterial({color:0x929077,roughness:1,map:tex}));
  court.rotation.x=-Math.PI/2;court.position.set(0,-.060,(FRONT+REAR)/2);
  court.receiveShadow=true;root.add(court);
  // Original castle's ground lies on y=0; both new planes stay below it.
  const boxes=[],physicalMeshes=[];
  function solid(x,y,z,w,h,d,material=stone){
   const mesh=makeMesh(root,x,y,z,w,h,d,material);
   const collision=makeBox(x,y,z,w,h,d);
   boxes.push(collision);physicalMeshes.push(mesh);return mesh;
  }
  function decor(x,y,z,w,h,d,material=stone){return makeMesh(root,x,y,z,w,h,d,material)}
  const wallH=9,wallY=wallH/2,wallThick=5;
  // Extensions connect to the original SOUTH curtain at x=±44.
  // The ORIGINAL 16-metre gate and its 600 HP breach remain untouched.
  solid(-78,wallY,-42,68,wallH,wallThick);
  solid( 78,wallY,-42,68,wallH,wallThick);
  // Outer west, east and north walls: full 224 x 228.5 fort perimeter.
  solid(-112,wallY,71,wallThick,wallH,226);
  solid( 112,wallY,71,wallThick,wallH,226);
  solid(0,wallY,184,224,wallH,wallThick);
  // Inner keep NORTH postern; real soldiers can reach the expanded rear bailey.
  solid(-26,3.5,42,36,7,5);
  solid( 26,3.5,42,36,7,5);
  // The outer curtain's four large corner towers are physical defenses.
  for(const x of [-112,112])for(const z of [-42,184]){
   solid(x,7.5,z,13,15,13);
   decor(x,15.45,z,15,1.0,15,gate);
   const cone=new THREE.Mesh(new THREE.ConeGeometry(10.7,7.2,4),roof);
   cone.position.set(x,19.5,z);cone.rotation.y=Math.PI/4;root.add(cone);
  }
  // Stone crenellations. Low raised blocks do not obstruct passage below:
  // the top of existing walls is at 9m, ground movement is still a real AABB.
  let merlons=0;
  for(let x=-105;x<=105;x+=9){
   for(const z of [-42,184]){
    if(z===-42&&Math.abs(x)<12)continue;
    decor(x,10.25,z,4.5,2.5,1.6);
    merlons++;
   }
  }
  for(let z=-30;z<178;z+=9){
   for(const x of [-112,112]){decor(x,10.25,z,1.6,2.5,4.5);merlons++;}
  }
  // Real cover in the new bailey, with broad lanes for defense and flanks.
  for(const [x,z,w,d] of [[-72,79,23,17],[72,79,23,17],[-73,131,20,16],[73,131,20,16]]){
   solid(x,4.25,z,w,8.5,d,wood);
   const r=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*.76,5.5,4),roof);
   r.position.set(x,11.25,z);r.rotation.y=Math.PI/4;root.add(r);
   decor(x,6,z+d/2+.22,4.2,3.2,.3,gate);
  }
  // Covered flag poles signal defenders within the perimeter and attackers
  // beyond the south wall; they do not alter G5.4 team identity or authority.
  const flagPositions=[[-86,-23,'red'],[86,-23,'red'],[-86,168,'red'],[86,168,'red'],
    [-48,-115,'blue'],[48,-115,'blue']];
  for(const [x,z,color] of flagPositions){
   decor(x,5,z,.24,10,.24,wood);
   decor(x+1.6,8,z,3.0,2.9,.16,color==='blue'?flagBlue:flagRed);
  }
  // Two low roads through the newly walkable rear bailey.
  const roadStone=new THREE.MeshStandardMaterial({color:0xa29a7e,roughness:1});
  for(const x of [-48,48]){
   const lane=new THREE.Mesh(new THREE.PlaneGeometry(8,107),roadStone);
   lane.rotation.x=-Math.PI/2;lane.position.set(x,-.049,116);
   root.add(lane);
  }
  // Distant instanced trees make the genuinely eightfold field recognizable;
  // all trees are away from the entire castle and central assault corridor.
  // The castle itself is NOT merely scaled artwork: its walls are colliders.
  const forestPositions=[];
  for(let i=0;i<160;i++){
   const side=i%2===0?-1:1;
   const x=side*(143+hash(i*179+23)*149);
   const z=-276+hash(i*307+91)*544;
   if(Math.abs(z)<193&&Math.abs(x)<135)continue;
   forestPositions.push({x,z,scale:.76+hash(i*17+3)*.90});
  }
  const trunkMat=new THREE.MeshStandardMaterial({color:0x67523a,roughness:1});
  const crownMat=new THREE.MeshStandardMaterial({color:0x354e34,roughness:1});
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.8,1.0,5.3,5),
   trunkMat,forestPositions.length);
  const crowns=new THREE.InstancedMesh(new THREE.ConeGeometry(4.6,10,6),
   crownMat,forestPositions.length);
  const dummy=new THREE.Object3D();
  for(let i=0;i<forestPositions.length;i++){
   const p=forestPositions[i];
   dummy.position.set(p.x,2.5*p.scale,p.z);
   dummy.scale.setScalar(p.scale);dummy.rotation.set(0,hash(i*37+19)*Math.PI*2,0);dummy.updateMatrix();
   trunks.setMatrixAt(i,dummy.matrix);
   dummy.position.set(p.x,10*p.scale,p.z);dummy.updateMatrix();
   crowns.setMatrixAt(i,dummy.matrix);
  }
  trunks.instanceMatrix.needsUpdate=true;crowns.instanceMatrix.needsUpdate=true;
  trunks.name='AK25_EIGHTFOLD_FIELD_TREES_TRUNKS';
  crowns.name='AK25_EIGHTFOLD_FIELD_TREES_CANOPIES';
  root.add(trunks,crowns);
  if(!(AREA_FACTOR>=4&&MAP_FACTOR>=8))throw Error('AK25 required castle/map growth not achieved');
  return Object.freeze({
   root,wallBoxes:boxes,solidMeshes:physicalMeshes,
   castleWidth:CASTLE_WIDTH,castleDepth:CASTLE_DEPTH,
   fieldSide:FIELD_SIDE,castleAreaFactor:AREA_FACTOR,mapAreaFactor:MAP_FACTOR,
   staticSolidCount:boxes.length,forestTrees:forestPositions.length,
   merlons,posternWidth:16,
   noAlternateSiegeEngine:true
  });
 }
 function deployment(state,playerPos){
  if(!state)return null;
  const blue=state.soldiers.filter(u=>u.team==='blue');
  const red=state.soldiers.filter(u=>u.team==='red');
  const inCastle=u=>Math.abs(u.x)<FORT_HALF_X-4&&u.z>FRONT+1&&u.z<REAR-4;
  const outsideSouth=u=>u.z<FRONT-7;
  const physical=(arr,pred)=>arr.filter(pred).length;
  return {
   soldiers:state.soldiers.length,blue:blue.length,red:red.length,
   blueOutside:physical(blue,outsideSouth),redInside:physical(red,inCastle),
   blueInside:physical(blue,inCastle),redOutside:physical(red,outsideSouth),
   playerOutside:!!playerPos&&outsideSouth(playerPos),
   attackerTeam:'blue',defenderTeam:'red',
   gateLine:FRONT,fortressHalfX:FORT_HALF_X,fortressNorthZ:REAR,
   allDefendersInside:physical(red,inCastle)===red.length,
   allAttackersOutside:physical(blue,outsideSouth)===blue.length
  };
 }
 return Object.freeze({install,deployment,
  FIELD_HALF,CASTLE_WIDTH,CASTLE_DEPTH,FIELD_SIDE,AREA_FACTOR,MAP_FACTOR});
})();
/**
 * AK26 — siege-ready 1600s fortress. PHYSICAL, NOT merely ornamental.
 *
 * Built inside the SAME AK09/G5.4 third map, after AK25's expanded bailey.
 * All solids enter the original player sweep collider, G5.4 bot obstacle
 * map, native siege wall-constrain list and projectile world-raycast set.
 * Normal FFA castle and 70v70 Meadow stay unmodified.
 *
 * Original south gate at (0,-42), ram at x=0, tower at x=28 and catapult
 * at (-22,-68) have explicit conserved machine/breach corridors.
 */
const KTKSiegeFortificationV26=(()=>{
 'use strict';
 const GATE={x:0,z:-42};
 const zones=Object.freeze({
  ram:Object.freeze({minX:-10,maxX:10,minZ:-92,maxZ:-36}),
  tower:Object.freeze({minX:19,maxX:36,minZ:-82,maxZ:-34}),
  catapult:Object.freeze({minX:-35,maxX:-10,minZ:-89,maxZ:-55}),
  westBreach:Object.freeze({minX:-23,maxX:-15,minZ:-30,maxZ:25}),
  eastBreach:Object.freeze({minX:15,maxX:23,minZ:-30,maxZ:25}),
  rearPostern:Object.freeze({minX:-10,maxX:10,minZ:44.5,maxZ:86})
 });
 const features=Object.freeze([
  // Outward-butting forward bastions add real stone LOS cover on the outer
  // wings, flanking the SOUTH approach without obstructing the 3 machines.
  {name:'west-flanking-bastion',role:'front-bastion',x:-57,z:-57,w:23,d:17,h:10},
  {name:'east-flanking-bastion',role:'front-bastion',x:57,z:-57,w:23,d:17,h:10},
  // Real stone throats join projecting bastions into the existing south curtain.
  {name:'west-bastion-throat',role:'front-bastion',x:-57,z:-46,w:23,d:12,h:9},
  {name:'east-bastion-throat',role:'front-bastion',x:57,z:-46,w:23,d:12,h:9},
  {name:'west-bastion-return',role:'front-bastion',x:-76,z:-65,w:22,d:5,h:6.5},
  {name:'east-bastion-return',role:'front-bastion',x:76,z:-65,w:22,d:5,h:6.5},
  {name:'west-approach-traverse',role:'approach-control',x:-81,z:-90,w:44,d:5,h:3.2},
  {name:'east-approach-traverse',role:'approach-control',x:81,z:-90,w:44,d:5,h:3.2},
  {name:'west-outer-glacis',role:'approach-control',x:-108,z:-115,w:14,d:8,h:2.7},
  {name:'east-outer-glacis',role:'approach-control',x:108,z:-115,w:14,d:8,h:2.7},

  // Actual ground-level crossfire and anti-rush geometry behind the old
  // 600 HP gate. The native pike/sword breakthrough routes at x±19 remain
  // open. A direct centreline rush hits the central dogleg wall.
  {name:'inner-gate-dogleg',role:'anti-rush',x:0,z:-11,w:18,d:6,h:5.0},
  {name:'west-gate-guardroom',role:'anti-rush',x:-35,z:-13,w:14,d:12,h:5.5},
  {name:'east-gate-guardroom',role:'anti-rush',x:35,z:-13,w:14,d:12,h:5.5},
  {name:'west-courtyard-traverse',role:'inner-defense',x:-35,z:21,w:19,d:5,h:3.3},
  {name:'east-courtyard-traverse',role:'inner-defense',x:35,z:21,w:19,d:5,h:3.3},

  // Retranchment after the original 16m inner north postern at z=42.
  // Wide 24m central gate remains OPEN. No second fake indestructible gate.
  {name:'west-second-line',role:'second-line',x:-36,z:62,w:48,d:6,h:6.2},
  {name:'east-second-line',role:'second-line',x:36,z:62,w:48,d:6,h:6.2},
  {name:'west-rear-reserve-cover',role:'second-line',x:-61,z:95,w:16,d:5,h:3.0},
  {name:'east-rear-reserve-cover',role:'second-line',x:61,z:95,w:16,d:5,h:3.0}
 ]);
 const horizontal=a=>({
  minX:a.x-a.w/2,maxX:a.x+a.w/2,minZ:a.z-a.d/2,maxZ:a.z+a.d/2
 });
 function overlaps(a,b,pad=0){
  return a.minX<b.maxX+pad&&a.maxX>b.minX-pad&&
   a.minZ<b.maxZ+pad&&a.maxZ>b.minZ-pad;
 }
 function validate(){
  const seen=new Set();
  for(const f of features){
   if(seen.has(f.name))throw Error('AK26 duplicate physical defense '+f.name);
   seen.add(f.name);
   for(const [name,zone] of Object.entries(zones))
    if(overlaps(horizontal(f),zone,.8))
     throw Error('AK26 defense '+f.name+' blocks existing REAL '+name+' passage');
  }
  if(features.filter(f=>f.role==='front-bastion').length<4||
     features.filter(f=>f.role==='second-line').length<4)
   throw Error('AK26 requires physical outworks and a genuine retreat line');
  return true;
 }
 validate();
 const roles=Object.freeze(['front-bastion','approach-control','anti-rush','inner-defense','second-line']);
 function install(THREE,parts,makeMesh,makeBox,mats){
  if(!THREE?.Group||!parts||!makeMesh||!makeBox||!mats?.stone)
   throw Error('AK26 original siege-only scene and real wall helpers required');
  const root=new THREE.Group();
  root.name='AK26_REAL_DEFENSIVE_OUTWORKS_GATE_DOGLEG_AND_SECOND_LINE';
  parts.add(root);
  const boxes=[],solidMeshes=[],featureBoxes=[];
  const flagStone=new THREE.MeshStandardMaterial({color:0x6a6559,roughness:1});
  const weathered=new THREE.MeshStandardMaterial({color:0x8b816d,roughness:1});
  const earth=new THREE.MeshStandardMaterial({color:0x625940,roughness:1});
  const wood=mats.wood||flagStone;
  function solid(def){
   const material=def.role==='approach-control'?earth:
    def.role==='second-line'?weathered:mats.stone;
   const y=def.h/2;
   const mesh=makeMesh(root,def.x,y,def.z,def.w,def.h,def.d,material);
   mesh.name='AK26_SOLID_'+def.name;
   const box=makeBox(def.x,y,def.z,def.w,def.h,def.d);
   boxes.push(box);solidMeshes.push(mesh);
   featureBoxes.push({...def,box});
   return mesh;
  }
  function trim(x,y,z,w,h,d,mat=weathered){
   return makeMesh(root,x,y,z,w,h,d,mat);
  }
  for(const f of features){
   solid(f);
   // Defensive wall coping. It sits on actual cover; not a fake collider.
   trim(f.x,f.h+.17,f.z,f.w+.34,.34,f.d+.34,flagStone);
  }
  // Facing stone shoulders and iron-framed arrow-ports are attached to
  // ACTUAL bastion solids. No fake animation, shield aura or scripted damage.
  const dark=new THREE.MeshStandardMaterial({color:0x202b29,roughness:.85});
  let embrasures=0;
  for(const side of [-1,1]){
   const x=side*57,z=-57;
   for(let n=-1;n<=1;n++){
    trim(x+n*5.2,5.6,z-8.65,2.1,2.7,.24,dark);
    trim(x+n*5.2,7.1,z-8.79,3.0,.22,.18,wood);
    embrasures++;
   }
   // Sloping earth front, stone parapet and the original gate create a
   // kill-zone. Only the main native ram / catapult / tower can breach.
   for(let n=0;n<4;n++){
    const xx=side*(49+n*5.9);
    trim(xx,10.6,z+1.5,3.6,1.8,1.3,flagStone);
   }
   // Roofed guard post behind the physical casemate, leaving x±19 routes.
   const roof=new THREE.Mesh(new THREE.ConeGeometry(7.8,4.6,4),
    new THREE.MeshStandardMaterial({color:0x48372e,roughness:.94}));
   roof.position.set(side*35,8.0,-13);
   roof.rotation.y=Math.PI/4;
   root.add(roof);
  }
  // AK29: historically grounded 17th-century artillery-fortress silhouette.
  // These accents are fixed to AK26's EXISTING physical cover. They never
  // pretend to add walkable battlements, firing AI, or extra damage.
  const limestone=new THREE.MeshStandardMaterial({color:0x918979,roughness:1});
  const mortar=new THREE.MeshStandardMaterial({color:0x514e44,roughness:1});
  const iron=new THREE.MeshStandardMaterial({color:0x2c302d,metalness:.22,roughness:.82});
  let artilleryPorts=0,stoneCourses=0,parapetTeeth=0,scarpFaces=0;
  // Low, broad outworks should read as thick artillery parapets rather than
  // thin fantasy walls. Their base remains the authentic AK26 collision box.
  for(const f of features){
   if(f.role==='front-bastion'||f.role==='second-line'){
    for(let yy=1.15;yy<f.h-.45;yy+=1.6){
     trim(f.x,yy,f.z-f.d/2-.035,f.w-.36,.105,.085,mortar);
     stoneCourses++;
    }
    // Raised inner lip and spaced merlons: visual coping ON the solid wall.
    if(f.role==='front-bastion'){
     trim(f.x,f.h+.55,f.z+f.d/2-.7,f.w,1.15,1.0,limestone);
     for(let xx=f.x-f.w/2+2.5;xx<f.x+f.w/2-1.5;xx+=4.8){
      trim(xx,f.h+1.05,f.z-f.d/2+.55,2.35,2.1,1.1,limestone);
      parapetTeeth++;
     }
    }
   }
  }
  // The projecting south bastions physically flank the only native main gate:
  // dark recessed gun openings with hard stone lintels make that role legible.
  for(const side of [-1,1]){
   for(const xx of [side*51.5,side*62.5]){
    trim(xx,5.25,-65.72,3.4,1.9,.20,iron);
    trim(xx,6.34,-65.86,4.1,.38,.29,limestone);
    trim(xx-2.08,5.25,-65.81,.38,2.25,.29,limestone);
    trim(xx+2.08,5.25,-65.81,.38,2.25,.29,limestone);
    artilleryPorts++;
   }
   // Earth-backed sloped revetment is a visual scarp on each existing bastion
   // front. Crucially, do not place new walls across AK25 ram/tower lanes.
   const scarp=new THREE.Mesh(new THREE.BoxGeometry(20,2.2,3.1),earth);
   scarp.position.set(side*57,1.1,-66.6);
   scarp.rotation.x=-.27;
   root.add(scarp);scarpFaces++;
   // Gatehouse watch embrasures and a low-pitched guardroom roof emphasize
   // that the inner courtyard has a real dogleg, not a straight open run.
   for(const zz of [-16,-11,-6]){
    trim(side*35,3.2,zz,2.7,1.6,.14,dark);
   }
  }
  // The redoubt behind the inner postern remains an OPEN 24m withdrawal
  // passage; crest stones stop short of that centre route.
  for(const side of [-1,1]){
   for(let xx=side*15;Math.abs(xx)<56;xx+=side*5.6){
    trim(xx,7.2,62,2.8,2.0,1.4,limestone);
    parapetTeeth++;
   }
  }
  root.userData=root.userData||{};
  root.userData.ak29Profile={
   historicalPeriod:'early-modern-artillery-fortress',
   artilleryPorts,stoneCourses,parapetTeeth,scarpFaces,
   realBaseColliders:boxes.length,
   originalGateAndBreachLanesUnchanged:true
  };
  // 19 real collision boxes create a layered assault: external outworks,
  // long approach, dogleg once the 600 HP native gate is breached, then
  // physically flanked inner-bastion and second defensive line.
  return Object.freeze({
   root,wallBoxes:boxes,solidMeshes,
   featureBoxes:featureBoxes.map(f=>Object.freeze(f)),
   gate:{...GATE},defensiveLayers:5,solidDefenseCount:boxes.length,
   frontBastions:features.filter(f=>f.role==='front-bastion').length,
   antiRushObstacles:features.filter(f=>f.role==='anti-rush').length,
   secondLineBlocks:features.filter(f=>f.role==='second-line').length,
   embrasures,gateChokeWidth:16,retreatOpeningWidth:24,
   trueWorldColliders:true,originalGateAndMachinesPreserved:true,
   noSeparateFPSRuntime:true
  });
 }
 // BUG08: continuous swept square clearance against every physical block.
 function pathClear(points,radius=0.8){
  if(!Array.isArray(points)||points.length<2||
   !Number.isFinite(radius)||radius<0||
   !points.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)))return false;
  for(let i=0;i<Math.max(1,points.length-1);i++){
   const a=points[i],b=points[Math.min(i+1,points.length-1)];
   for(const f of features){
    let lo=0,hi=1;
    for(const [axis,half] of [['x',f.w/2],['z',f.d/2]]){
     const min=f[axis]-half-radius,max=f[axis]+half+radius;
     const start=a[axis],delta=b[axis]-start;
     if(Math.abs(delta)<1e-12){
      if(start<min||start>max){lo=1;hi=0;break;}
     }else{
      const t0=(min-start)/delta,t1=(max-start)/delta;
      lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
      if(lo>hi)break;
     }
    }
    if(lo<=hi)return false;
   }
  }
  return true;
 }
 return Object.freeze({install,validate,features,roles,zones,pathClear,overlaps});
})();
/**
 * AK31 - Authentic siege interior / ground-level wall stations.
 * Only native third-map physics. The original G5.4 actors, 600 HP gate,
 * three siege machines, and 70v70 force balance remain authoritative.
 * All named blocks are both physical sweep colliders and projectile cover.
 * Gaps between blocks are REAL openings, not painted-on arrow slits.
 * Wall-top garrisons are intentionally NOT claimed: G5.4 is ground-plane.
 */
const KTKSiegeInteriorV31=(()=>{
 'use strict';
 const blocks=[
  // Gate-to-bailey flank: fighting pockets facing the two lateral approaches.
  ['west-gate-flank','inner-wall',-68,-21,12,3,3.2],
  ['east-gate-flank','inner-wall',68,-21,12,3,3.2],
  ['west-wall-post-a','wall-post',-97,-14,6,3,2.8],
  ['west-wall-post-b','wall-post',-97,14,6,3,2.8],
  ['west-wall-post-c','wall-post',-97,36,6,3,2.8],
  ['east-wall-post-a','wall-post',97,-14,6,3,2.8],
  ['east-wall-post-b','wall-post',97,14,6,3,2.8],
  ['east-wall-post-c','wall-post',97,36,6,3,2.8],
  // The original z=42 inner keep has a true 16m postern, not an extra gate.
  ['postern-west-cheek','postern-flank',-20,49,4,3,3.3],
  ['postern-east-cheek','postern-flank',20,49,4,3,3.3],
  // Widely spaced wall-foot casemates: 5m+ real sight / movement gaps.
  ['west-wall-pocket-1','wall-post',-98,96,6,3,2.7],
  ['west-wall-pocket-2','wall-post',-98,106,6,3,2.7],
  ['west-wall-pocket-3','wall-post',-98,116,6,3,2.7],
  ['east-wall-pocket-1','wall-post',98,96,6,3,2.7],
  ['east-wall-pocket-2','wall-post',98,106,6,3,2.7],
  ['east-wall-pocket-3','wall-post',98,116,6,3,2.7],
  // First rear-bailey exchange: real anti-rush traverses and side detours.
  ['west-bailey-traverse','crossfire',-43,104,22,4,3.6],
  ['east-bailey-traverse','crossfire',43,104,22,4,3.6],
  ['west-counter-battery','crossfire',-27,127,13,3.5,2.9],
  ['east-counter-battery','crossfire',27,127,13,3.5,2.9],
  // Second alternating line protects the rear redoubt without a sealed door.
  ['west-rear-traverse','rear-defense',-49,149,22,4,3.8],
  ['east-rear-traverse','rear-defense',49,149,22,4,3.8],
  ['west-last-stand','rear-defense',-18,170,9,3.5,3.0],
  ['east-last-stand','rear-defense',18,170,9,3.5,3.0],
  ['west-wall-pocket-4','wall-post',-98,148,6,3,2.7],
  ['west-wall-pocket-5','wall-post',-98,164,6,3,2.7],
  ['east-wall-pocket-4','wall-post',98,148,6,3,2.7],
  ['east-wall-pocket-5','wall-post',98,164,6,3,2.7],
  // Two THREE-WALLED open guardrooms. Entrance faces south: attackers can
  // push inside; retreat or defending fire must use actual openings.
  ['west-guardroom-west','guardroom',-93,159,3,15,4.0],
  ['west-guardroom-east','guardroom',-73,159,3,15,4.0],
  ['west-guardroom-rear','guardroom',-83,167,20,3,4.0],
  ['east-guardroom-west','guardroom',73,159,3,15,4.0],
  ['east-guardroom-east','guardroom',93,159,3,15,4.0],
  ['east-guardroom-rear','guardroom',83,167,20,3,4.0]
 ];
 const features=Object.freeze(blocks.map(([name,role,x,z,w,d,h])=>Object.freeze({name,role,x,z,w,d,h})));
 const reserved=Object.freeze([
  {name:'gate-and-ram',x:0,z:-62,r:10,minZ:-92,maxZ:-32},
  {name:'siege-tower',x:28,z:-60,r:7,minZ:-82,maxZ:-32},
  {name:'catapult',x:-22,z:-69,r:7,minZ:-90,maxZ:-50},
  {name:'west-breach',x:-19,z:-5,r:4,minZ:-29,maxZ:26},
  {name:'east-breach',x:19,z:-5,r:4,minZ:-29,maxZ:26},
  {name:'original-postern',x:0,z:61,r:10,minZ:42,maxZ:88},
  {name:'rear-archer-reserve',x:8,z:84,r:10,minZ:71,maxZ:95},
  {name:'rear-center-push',x:0,z:143,r:10,minZ:91,maxZ:176}
 ]);
 function touches(a,b,pad=0){
  return a.x-a.w/2 < b.x+b.w/2+pad &&
   a.x+a.w/2 > b.x-b.w/2-pad &&
   a.z-a.d/2 < b.z+b.d/2+pad &&
   a.z+a.d/2 > b.z-b.d/2-pad;
 }
 // BUG08: continuous swept square clearance against every physical block.
 function pathClear(points,radius=1){
  if(!Array.isArray(points)||points.length<1||
   !Number.isFinite(radius)||radius<0||
   !points.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)))return false;
  for(let i=0;i<Math.max(1,points.length-1);i++){
   const a=points[i],b=points[Math.min(i+1,points.length-1)];
   for(const f of features){
    let lo=0,hi=1;
    for(const [axis,half] of [['x',f.w/2],['z',f.d/2]]){
     const min=f[axis]-half-radius,max=f[axis]+half+radius;
     const start=a[axis],delta=b[axis]-start;
     if(Math.abs(delta)<1e-12){
      if(start<min||start>max){lo=1;hi=0;break;}
     }else{
      const t0=(min-start)/delta,t1=(max-start)/delta;
      lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
      if(lo>hi)break;
     }
    }
    if(lo<=hi)return false;
   }
  }
  return true;
 }
 function validate(){
  const seen=new Set();
  for(const f of features){
   if(seen.has(f.name)||f.w<=0||f.d<=0||f.h<=0)
    throw Error('AK31 invalid fortification '+f.name);
   seen.add(f.name);
   if(Math.abs(f.x)+f.w/2>=109||f.z+f.d/2>=181||
      f.z-f.d/2<=-41)throw Error('AK31 exterior wall overlap '+f.name);
   for(const zone of reserved){
    // Real protected corridors; no feature may intrude into the defender /
    // attacker staging regions and the original breach and reserve routes.
    const minX=zone.x-zone.r,maxX=zone.x+zone.r;
    if(f.x+f.w/2>minX&&f.x-f.w/2<maxX&&
       f.z+f.d/2>zone.minZ&&f.z-f.d/2<zone.maxZ)
     throw Error('AK31 blocks '+zone.name+': '+f.name);
   }
  }
  if(!pathClear([{x:0,z:-37},{x:0,z:-19},{x:0,z:0},
   {x:-19,z:10},{x:19,z:10},{x:0,z:49},{x:0,z:62},
   {x:0,z:83},{x:0,z:105},{x:0,z:130},{x:0,z:170}],2))
   throw Error('AK31 live assault lane obstructed');
  return true;
 }
 validate();
 function install(THREE,parts,makeMesh,makeBox,mats){
  if(!THREE?.Group||!parts||!makeMesh||!makeBox||!mats?.stone)
   throw Error('AK31 needs the original native siege scene');
  const root=new THREE.Group();
  root.name='AK31_REAL_SIEGE_WALL_FIGHTING_POSTS_AND_OPEN_BAILEY';
  parts.add(root);
  const wallBoxes=[],solidMeshes=[];
  let posts=0,guardrooms=0;
  for(const f of features){
   // Use the existing physically light, native stone material. No lights,
   // bloom, color grades, texture atlases or per-frame new objects.
   const m=makeMesh(root,f.x,f.h/2,f.z,f.w,f.h,f.d,mats.stone);
   m.name='AK31_PHYSICAL_'+f.name;
   solidMeshes.push(m);
   wallBoxes.push(makeBox(f.x,f.h/2,f.z,f.w,f.h,f.d));
   if(f.role==='wall-post')posts++;
   if(f.role==='guardroom')guardrooms++;
  }
  return Object.freeze({
   root,wallBoxes,solidMeshes,features,
   realWallStations:posts,openGuardroomWalls:guardrooms,
   realCollisionBoxes:wallBoxes.length,
   physicalProjectileCover:true,openingIsRealGeometry:true,
   noNewActors:true,noAdditionalLights:true
  });
 }
 return Object.freeze({features,reserved,pathClear,validate,install});
})();
/**
 * AK27 REAL SIEGE DEFENDER DOCTRINE — coordination of ORIGINAL G5.4 actors.
 *
 * No fake soldiers, damage, invisible aura, instant teleport or second AI
 * combat engine. A siege-specific RED captain leases genuine G5.4 tactical
 * squad authority only when a real (world-obstacle-validated) route exists.
 * Soldier combat, health, ammo, first-contact world cover and movement all
 * remain the original ArenaArmyBattle.step / setDestination implementation.
 * Blue/player orders (F6–F10) and other two maps are never touched.
 */
const KTKSiegeDefenderDoctrineV27=(()=>{
 'use strict';
 const THINK_SECONDS=1.45;
 const PHASES=Object.freeze(['garrison','gate-response','postern-fallback','rear-line']);
 const POSTS=Object.freeze({
  front:Object.freeze({
   pike:Object.freeze({x:-18,z:10}),
   // AK28: former (18,10) overlapped the ORIGINAL keep's right crate
   // with G5.4 3.4m route clearance. Real safe flank: x24,z10.
   sword:Object.freeze({x:24,z:10})
  }),
  postern:Object.freeze({
   pike:Object.freeze({x:-5,z:50}),
   sword:Object.freeze({x:5,z:50})
  }),
  rear:Object.freeze({
   pike:Object.freeze({x:-7,z:76}),
   sword:Object.freeze({x:7,z:76})
  })
 });
 const FRONT_LINE=-51;
 const COURTYARD_Z=28;
 const NEAR_GATE_X=43;
 const REAR_LINE_Z=62;
 const alive=u=>!!u&&u.alive&&u.hp>0;
 const pointDist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function observed(state,equipment){
  const troops=state?.soldiers||[];
  const attackers=troops.filter(u=>alive(u)&&u.team==='blue');
  const defenders=troops.filter(u=>alive(u)&&u.team==='red');
  const gateVicinity=attackers.filter(u=>Math.abs(u.x)<NEAR_GATE_X&&
   u.z>FRONT_LINE&&u.z<22).length;
  const courtyard=attackers.filter(u=>Math.abs(u.x)<40&&u.z>COURTYARD_Z).length;
  const rearAttackers=attackers.filter(u=>Math.abs(u.x)<42&&u.z>REAR_LINE_Z).length;
  const reserveBow=defenders.filter(u=>u.type==='bow'&&u.z>=69).length;
  const realGateBreached=!!(equipment?.gateOpen||equipment?.towerCrossed>=2);
  const danger=equipment?.gateHp<600||gateVicinity>=2||
   !!equipment?.towerAssigned||realGateBreached;
  return Object.freeze({
   attackerAlive:attackers.length,defenderAlive:defenders.length,
   gateVicinity,courtyard,rearAttackers,reserveBow,
   danger:!!danger,gateBreached:realGateBreached,
   gateHp:equipment?.gateHp??600,
   towerCrossed:equipment?.towerCrossed||0
  });
 }
 function create(state,battle){
  if(!state?.squads||!state?.soldiers||!battle?.issueOrder||!battle?.setDestination)
   throw Error('AK27 authentic G5.4 army/commands required');
  const red=state.squads.filter(s=>s.team==='red');
  if(red.length!==4||state.soldiers.length!==140)
   throw Error('AK27 requires four REAL red G5.4 defender squads among 140 actors');
  const squadByRole=Object.fromEntries(red.map(s=>[s.type,s]));
  for(const type of ['musket','pike','bow','sword'])
   if(!squadByRole[type])throw Error('AK27 original red role missing: '+type);
  // Genuine castle rear-line bow unit: preserve its position and original
  // soldier shooting. Only its squad-level AI order is pinned to a real post.
  const bow=squadByRole.bow;
  const oldControlled=bow.playerControlled;
  bow.playerControlled=true;
  const held=battle.issueOrder(state,bow.id,'hold',true);
  if(!held){bow.playerControlled=oldControlled;
   throw Error('AK27 failed to issue original G5.4 rear archer HOLD');}
  bow.siegeDefenseAIControlled=true;bow.aiRole='siege-rear-archers';
  bow.tacticalReason='Kalenin gerçek ikinci savunma hattını tut';
  if(bow.fireMode==='hold')bow.fireMode='free';
  const runtime={state,battle,bowId:bow.id,
   phase:'garrison',phaseLevel:0,issued:0,rejected:0,musketGateHeld:false,
   decisions:0,frontCommands:0,fallbackCommands:0,
   rearCommands:0,failedRouteRoles:[],events:[],
   lastThinkAt:-Infinity,lastDecisionAt:0,lastTransitionAt:0,
   realSoldierCount:state.soldiers.length,
   posternArrivals:0,realRearGuardArrivals:0,
   assigned:Object.create(null),lastObserved:observed(state,{gateHp:600})};
  return runtime;
 }
 function command(runtime,type,stage){
  const s=runtime.state.squads.find(x=>x.team==='red'&&x.type===type);
  if(!s?.alive)return false;
  const target=POSTS[stage][type];
  if(!target)throw Error('AK27 no real siege route '+stage+'/'+type);
  const prior=runtime.assigned[type];
  if(prior&&prior.stage===stage)return true;
  if(s.siegeDefenseAIControlled&&s.routeGoal&&pointDist(s.routeGoal,target)<2){
   runtime.assigned[type]={stage,x:target.x,z:target.z};
   return true;
  }
  const wasControlled=s.playerControlled;
  // The original G5.4 route validator runs BEFORE a lease is retained.
  s.playerControlled=true;
  const accepted=runtime.battle.setDestination(runtime.state,s.id,target.x,target.z,true);
  if(!accepted){
   s.playerControlled=wasControlled;
   runtime.rejected++;
   if(!runtime.failedRouteRoles.includes(type))runtime.failedRouteRoles.push(type);
   return false;
  }
  s.siegeDefenseAIControlled=true;
  s.aiRole=stage==='front'?'siege-front-guard':stage==='postern'?
   'siege-fallback-route':'siege-second-line-guard';
  s.tacticalReason=stage==='front'?'Kapı gerisinde mızrak/kılıç savunması':
   stage==='postern'?'İç kale geçidinden gerçek artçı çekilme':
   'İkinci taş siper hattının gerçek savunması';
  s.formation=type==='pike'?'shield':'line';
  runtime.issued++;
  if(stage==='front')runtime.frontCommands++;
  else if(stage==='postern')runtime.fallbackCommands++;
  else runtime.rearCommands++;
  runtime.assigned[type]={stage,x:target.x,z:target.z};
  runtime.events.push({elapsed:runtime.state.elapsed,type,stage,
   x:target.x,z:target.z,squadId:s.id});
  if(runtime.events.length>12)runtime.events.shift();
  return true;
 }
 // AK30: when attackers physically push through the gate while its HP is
 // critically depleted, the ORIGINAL red musket squad holds its existing
 // defensible firing position instead of chasing into the assault corridor.
 // Uses G5.4 hold order; no position writes, fake gunfire, or damage changes.
 function reinforceGateFire(runtime,obs){
  if(runtime.musketGateHeld||obs.gateHp>400||obs.gateVicinity<2)return false;
  const musket=runtime.state.squads.find(s=>s.team==='red'&&s.type==='musket');
  if(!musket?.alive)return false;
  const prior=musket.playerControlled;
  musket.playerControlled=true;
  const accepted=runtime.battle.issueOrder(runtime.state,musket.id,'hold',true);
  if(!accepted){musket.playerControlled=prior;return false;}
  musket.siegeDefenseAIControlled=true;
  musket.aiRole='siege-gate-musket-guard';
  musket.tacticalReason='Gerçek kapı baskınında mevziyi tut';
  if(musket.fireMode==='hold')musket.fireMode='free';
  runtime.musketGateHeld=true;
  runtime.events.push({elapsed:runtime.state.elapsed,type:'musket',stage:'gate-hold',squadId:musket.id});
  if(runtime.events.length>12)runtime.events.shift();
  return true;
 }
 function update(runtime,equipment){
  if(!runtime?.state||runtime.state.winner)return status(runtime);
  const time=runtime.state.elapsed;
  if(time-runtime.lastThinkAt<THINK_SECONDS)return status(runtime);
  runtime.lastThinkAt=time;
  runtime.decisions++;
  const obs=observed(runtime.state,equipment);
  runtime.lastObserved=obs;
  reinforceGateFire(runtime,obs);
  // Monotonic response: don't oscillate when a single attacker briefly
  // retreats or is killed. The fallback trigger is real G5.4 body positions,
  // never a timer or a gate HP change alone.
  let next=runtime.phaseLevel;
  if(obs.danger)next=Math.max(next,1);
  if(obs.courtyard>=2||obs.rearAttackers>=1)next=Math.max(next,2);
  // Stage 3 needs actual rear defenders reaching the real north postern.
  // No soldier is moved directly to the rear on a phase change.
  if(next>=2){
   const both=['pike','sword'].filter(type=>{
    const squad=runtime.state.squads.find(s=>s.team==='red'&&s.type===type);
    return !!squad?.alive&&runtime.assigned[type]?.stage==='postern'&&
     pointDist(squad,POSTS.postern[type])<10;
   });
   runtime.posternArrivals=Math.max(runtime.posternArrivals,both.length);
   if(both.length>=1)next=Math.max(next,3);
  }
  if(next>runtime.phaseLevel){
   runtime.phaseLevel=next;runtime.phase=PHASES[next];
   runtime.lastTransitionAt=time;
  }
  if(runtime.phaseLevel===1){
   for(const type of ['pike','sword'])command(runtime,type,'front');
  }else if(runtime.phaseLevel>=2){
   for(const type of ['pike','sword']){
    const squad=runtime.state.squads.find(s=>s.team==='red'&&s.type===type);
    if(!squad?.alive)continue;
    const past=runtime.assigned[type]?.stage;
    const arrived=past==='postern'&&pointDist(squad,POSTS.postern[type])<10;
    if(arrived||past==='rear'){
     command(runtime,type,'rear');
    }else command(runtime,type,'postern');
   }
  }
  runtime.realRearGuardArrivals=['pike','sword'].filter(type=>{
   const squad=runtime.state.squads.find(s=>s.team==='red'&&s.type===type);
   return !!squad?.alive&&runtime.assigned[type]?.stage==='rear'&&
    pointDist(squad,POSTS.rear[type])<12;
  }).length;
  return status(runtime);
 }
 function status(runtime){
  if(!runtime)return {installed:false};
  const s=runtime.state,o=runtime.lastObserved;
  const bound=s.squads.filter(q=>q.team==='red'&&q.siegeDefenseAIControlled);
  const bow=s.squads.find(q=>q.id===runtime.bowId);
  return {
   installed:true,castleOnly:true,originalG54:true,
   phase:runtime.phase,phaseLevel:runtime.phaseLevel,
   decisions:runtime.decisions,orders:runtime.issued,rejected:runtime.rejected,
   frontCommands:runtime.frontCommands,
   fallbackCommands:runtime.fallbackCommands,
   rearCommands:runtime.rearCommands,
   rearArchersAnchored:!!bow?.siegeDefenseAIControlled&&bow.order==='hold',
   gateMusketsHeld:!!runtime.musketGateHeld,
   originalRearArcherCount:o?.reserveBow||0,
   realDefensiveLeases:bound.length,
   totalRealSoldiers:s.soldiers.length,
   playerSquadIdUnchanged:s.playerSquadId,
   playerSquadTeam:s.squads[s.playerSquadId]?.team||null,
   posternArrivals:runtime.posternArrivals,
   realRearGuardArrivals:runtime.realRearGuardArrivals,
   gateThreats:o?.gateVicinity||0,courtyardThreats:o?.courtyard||0,
   enemyReachedSecondLine:o?.rearAttackers||0,
   lastPlanEvents:runtime.events.map(e=>({...e})),
   deniedRoutes:runtime.failedRouteRoles.slice(),
   noSoldierTeleports:true,noAddedFirepower:true,
   noBlueOrderOverrides:true,noAlternateBattleEngine:true
  };
 }
 return Object.freeze({create,observed,command,update,status,POSTS,PHASES});
})();
/**
 * AK28 — REAL G5.4 SIEGE ROUTE WATCHDOG & PHYSICAL PASSAGE AUDIT.
 * This is NOT another army AI: the existing native V27 defender commands,
 * G5.4 setDestination(), individual movement, 140 soldiers and original
 * 600HP gate remain authoritative. Never move soldiers or change HP/damage.
 *
 * One-time no-side-effect real route probes use original G5.4 path planner
 * with all live AK25/26 colliders; late real stalls receive at most two
 * original G5.4 validated re-route attempts per squad/stage.
 */
const KTKSiegeRouteWatchV28=(()=>{
 'use strict';
 const REPLAN_AFTER=13.5;
 const MAX_REPLANS=2;
 const RESAMPLE=2.6;
 const PROGRESS=1.35;
 const ARRIVAL=5.5;
 const paths=Object.freeze({
  frontPike:Object.freeze({from:{x:-8,z:14},to:{x:-18,z:10}}),
  frontSword:Object.freeze({from:{x:24,z:4},to:{x:24,z:10}}),
  posternPike:Object.freeze({from:{x:-18,z:10},to:{x:-5,z:50}}),
  posternSword:Object.freeze({from:{x:24,z:10},to:{x:5,z:50}}),
  rearPike:Object.freeze({from:{x:-5,z:50},to:{x:-7,z:76}}),
  rearSword:Object.freeze({from:{x:5,z:50},to:{x:7,z:76}})
 });
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function create(state,battle,doctrine){
  if(!state?.soldiers||state.soldiers.length!==140||
     !battle?.planSquadRoute||!battle?.setDestination||!doctrine?.assigned)
   throw Error('AK28 requires original real 140 G5.4 soldiers, routes and V27 captain');
  const liveRoutes={};
  // read-only queries: test the real collision/route graph rather than
  // synthetic coordinate guesses; do NOT mutate the live army positions.
  for(const [key,p] of Object.entries(paths)){
   const route=battle.planSquadRoute(state,p.from,p.to);
   liveRoutes[key]=!!route&&route.length>=1;
  }
  return {state,battle,doctrine,paths:liveRoutes,track:Object.create(null),
   checks:1,replans:0,routeFailures:0,releases:0,
   progressEvents:0,arrivals:0,
   lastUpdateAt:-Infinity,events:[]};
 }
 function appendEvent(w,type,stage,kind,at){
  w.events.push({type,stage,kind,at});
  if(w.events.length>16)w.events.shift();
 }
 function update(w){
  if(!w?.state||w.state.winner)return status(w);
  const now=w.state.elapsed;
  if(now-w.lastUpdateAt<RESAMPLE)return status(w);
  w.lastUpdateAt=now;w.checks++;
  for(const type of ['pike','sword']){
   const squad=w.state.squads.find(s=>s.team==='red'&&s.type===type);
   const assigned=w.doctrine.assigned[type];
   if(!squad?.alive||!assigned||!squad.siegeDefenseAIControlled||
      !squad.playerControlled||squad.order!=='position'||!squad.routeGoal){
    delete w.track[type];continue;
   }
   const stage=assigned.stage;
   const target={x:assigned.x,z:assigned.z};
   const remain=distance(squad,target);
   const prev=w.track[type];
   if(!prev||prev.stage!==stage){
    w.track[type]={stage,at:now,closest:remain,atLastProgress:now,
     attempts:0,arrived:false,issuedAt:now};
    continue;
   }
   if(remain<ARRIVAL){
    if(!prev.arrived){prev.arrived=true;w.arrivals++;appendEvent(w,type,stage,'arrived',now);}
    prev.closest=Math.min(prev.closest,remain);
    continue;
   }
   if(prev.closest-remain>=PROGRESS){
    prev.closest=remain;prev.atLastProgress=now;
    w.progressEvents++;
    continue;
   }
   if(now-prev.atLastProgress<REPLAN_AFTER||prev.attempts>=MAX_REPLANS)
    continue;
   prev.attempts++;prev.atLastProgress=now;
   const sx=type==='pike'?-1:1;
   const offset=prev.attempts===1?
     {x:target.x-sx*2.4,z:target.z+1.6}:
     {x:target.x+sx*2.4,z:target.z-1.6};
   // Original G5.4 is authoritative; no path = NO command. In particular
   // no direct write to soldier/squad.x/z or to world colliders.
   const valid=w.battle.setDestination(w.state,squad.id,offset.x,offset.z,true);
   if(valid){
    w.replans++;
    appendEvent(w,type,stage,'native-reroute',now);
   }else{
    w.routeFailures++;
    appendEvent(w,type,stage,'native-rejected',now);
    if(prev.attempts>=MAX_REPLANS){
     // Do not hold a stricken captain prisoner in a bogus 'player' route.
     // Its standard red G5.4 autonomous AI can now react to nearby soldiers;
     // the V27 stage is retained for telemetry, not retriggered endlessly.
     squad.playerControlled=false;
     squad.siegeDefenseAIControlled=false;
     squad.routeGoal=null;squad.commandRoute=[];
     delete w.doctrine.assigned[type];
     delete w.track[type];
     w.releases++;
     appendEvent(w,type,stage,'native-ai-restored',now);
    }
   }
  }
  return status(w);
 }
 function status(w){
  if(!w)return {installed:false};
  return {installed:true,originalBattleRouting:true,
   checkedFromLiveG54Colliders:true,
   routeReadiness:{...w.paths},allRequiredRoutesClear:
     Object.values(w.paths).every(Boolean),
   actorCount:w.state.soldiers.length,
   checked:w.checks,replans:w.replans,routeFailures:w.routeFailures,
   releasedToOriginalAI:w.releases,
   physicalProgress:w.progressEvents,arrived:w.arrivals,
   tracked:Object.fromEntries(Object.entries(w.track).map(([type,q])=>
    [type,{stage:q.stage,closest:q.closest,attempts:q.attempts,
     arrived:q.arrived}])),
   events:w.events.map(e=>({...e})),
   maxReplansPerStage:MAX_REPLANS,
   noTeleport:true,noExtraDamage:true,
   originalGateUntouched:true,otherMapsUntouched:true};
 }
 return Object.freeze({create,update,status,paths});
})();
        KTKBattlefieldVisualV19.installHud(document);
        KTKNativeUiV21.install(document);
        window.ktkUiV21Status=()=>KTKNativeUiV21.status(document);
        KTKNativeUiV22.install(document);
        window.ktkUiV22Status=()=>KTKNativeUiV22.status(document);
        KTKNativeUiV23.install(document);
        window.ktkUiV23Status=()=>KTKNativeUiV23.status(document);
const KTKCalmUIV25=(()=>{
 'use strict';
 const STYLE_ID='ktk-ui-calm-v25-styles';
 const CSS="\nbody.ktk-calm-ui {\n --calm-bg:#182229; --calm-panel:#1d2b31; --calm-panel-soft:#24343a;\n --calm-edge:#46575b; --calm-edge-active:#94ad9f;\n --calm-text:#e6eae6; --calm-muted:#b3c0bf; --calm-accent:#9cb9aa;\n --calm-warning:#c6a486; --calm-danger:#cd9b99;\n font-family:system-ui,-apple-system,\"Segoe UI\",sans-serif;\n}\n\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #hud .hud-box {\n background:rgba(23,35,41,.84)!important;background-image:none!important;\n border:1px solid rgba(103,125,124,.55)!important;border-radius:7px!important;\n box-shadow:0 3px 11px rgba(0,0,0,.18)!important;backdrop-filter:blur(4px)!important;\n}\nbody.ktk-calm-ui #hud {font-family:system-ui,sans-serif!important}\nbody.ktk-calm-ui #hud :is(#hud-timer,#hud-ammo){font-variant-numeric:tabular-nums!important;text-shadow:none!important;color:#e8ece7!important}\nbody.ktk-calm-ui #hud #hud-timer{font-size:20px!important;font-weight:760!important}\nbody.ktk-calm-ui #hud #radar-canvas{width:76px!important;height:76px!important;border:1px solid #536766!important;box-shadow:none!important}\nbody.ktk-calm-ui #hud #hud-hp-bar{background:#86b49b!important;box-shadow:none!important;border-radius:4px!important}\nbody.ktk-calm-ui #hud #hud-ability-badge{background:#374a4a!important;color:#c7d9cf!important;border:1px solid #60746e!important;box-shadow:none!important}\nbody.ktk-calm-ui #hud :is(#pill-1,#pill-2,#pill-3,#pill-4){font-size:11px!important;padding:5px 7px!important;box-shadow:none!important}\nbody.ktk-calm-ui #hud #kill-feed>div{background:rgba(22,34,39,.72)!important;border-left:2px solid #92a69c!important;box-shadow:none!important;color:#c6d0ca!important;padding:5px 7px!important;font-size:11px!important}\nbody.ktk-calm-ui #hud #hud-lighting-badge{color:#9faeaf!important;font-size:10px!important}\nbody.ktk-calm-ui #hud #medal-container{opacity:.82}\n\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #meadow-army-hud,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #native-siege-panel {\n background:rgba(24,37,43,.89)!important;background-image:none!important;\n border:1px solid #526967!important;border-top:1px solid #526967!important;\n box-shadow:0 5px 17px rgba(0,0,0,.22)!important;\n border-radius:8px!important;color:#dce6de!important;scrollbar-color:#617b77 #213037;\n}\nbody.ktk-calm-ui #meadow-army-hud>div:first-child,\nbody.ktk-calm-ui #native-siege-panel .ktk-siege-title {font:700 11px/1.35 system-ui,sans-serif!important;color:#cfddd6!important;letter-spacing:0!important}\nbody.ktk-calm-ui #meadow-army-hud details summary {background:transparent!important;color:#c0d5c7!important;border:0!important;padding:6px 5px!important;font:650 11px/1.3 system-ui,sans-serif!important}\nbody.ktk-calm-ui #meadow-army-hud details {border-color:#4d625f!important}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui :is(#meadow-army-hud,#army-tactical-overlay) .army-commands button,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #native-siege-panel button {\n background:#293b40!important;background-image:none!important;border:1px solid #546c6c!important;\n color:#d7e2db!important;border-radius:6px!important;\n box-shadow:none!important;font:650 11px/1.3 system-ui,sans-serif!important;\n padding:6px 8px!important;min-height:29px!important;text-shadow:none!important;\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui :is(#meadow-army-hud,#army-tactical-overlay) .army-commands button.selected,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #native-siege-panel button[aria-pressed=\"true\"] {\n background:#354f48!important;border-color:#90ae9b!important;color:#f0f5ef!important;\n}\nbody.ktk-calm-ui #native-siege-panel .ktk-siege-toggle,\nbody.ktk-calm-ui #meadow-army-hud .ktk-siege-toggle{background:#31433e!important;border:1px solid #638176!important;color:#deebe2!important}\nbody.ktk-calm-ui #meadow-army-hud #army-command-progress{border-left:2px solid #7f9c91!important;background:#2a393b!important;color:#c2d7cd!important}\nbody.ktk-calm-ui #native-siege-stats,\nbody.ktk-calm-ui #native-siege-notice{color:#bdceca!important;line-height:1.5!important}\n\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #army-tactical-overlay>div,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #match-results-overlay>section,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #match-live-scoreboard .match-live-panel {\n background:#1d2c32!important;background-image:none!important;border:1px solid #516462!important;\n border-radius:10px!important;box-shadow:0 17px 40px rgba(0,0,0,.38)!important;\n}\nbody.ktk-calm-ui #army-tactical-overlay #army-tactical-canvas{border:1px solid #668078!important;box-shadow:none!important}\nbody.ktk-calm-ui #army-tactical-overlay .army-map-control{background:#2c3f44!important;color:#d6e4dc!important;border:1px solid #627975!important;box-shadow:none!important}\nbody.ktk-calm-ui #match-results-overlay #match-results-table>div{background:#26383d!important;border-left:2px solid #6f9184!important}\n@media(max-width:700px){\n body.ktk-calm-ui #hud #radar-canvas{width:64px!important;height:64px!important}\n body.ktk-calm-ui #native-siege-panel.ktk-siege-slim{max-width:48vw!important}\n}\n";
 function install(doc){
  if(!doc?.body||!doc.head)throw Error('AK30 calmer interface requires native game document');
  if(doc.getElementById(STYLE_ID))return false;
  for(const key of ['ktk-ui-v21','ktk-ui-v22','ktk-ui-v23','ktk-ui-v24'])
   if(!doc.body.classList.contains(key))throw Error('Calm UI missing original '+key);
  for(const id of ['hud','meadow-army-hud','native-siege-panel'])
   if(!doc.getElementById(id))throw Error('Calm UI missing original element '+id);
  const siegeButtons=['native-siege-tower-order','native-siege-ram-order',
   'native-siege-cat-order','native-siege-assault-order'];
  const siegeLabels=['F6 · Kule','F7 · Koçbaşı','F8 · Mancınık','F9 · Hücum'];
  siegeButtons.forEach((id,i)=>{
   const button=doc.getElementById(id);if(!button)return;
   const full=button.textContent.trim();button.title=full;
   button.textContent=siegeLabels[i];button.setAttribute('aria-label',full);
  });
  const radar=doc.getElementById('radar-canvas')?.nextElementSibling;
  if(radar&&radar.textContent.includes('RADARI'))radar.textContent='RADAR';
  const style=doc.createElement('style');style.id=STYLE_ID;style.textContent=CSS;
  doc.head.appendChild(style);doc.body.classList.add('ktk-calm-ui');
  return true;
 }
 function status(doc){return{
  installed:!!doc?.getElementById(STYLE_ID)&&!!doc?.body?.classList.contains('ktk-calm-ui'),
  originalSiegeButtons:['native-siege-tower-order','native-siege-ram-order','native-siege-cat-order','native-siege-assault-order']
   .filter(id=>!!doc?.getElementById(id)).length,
  sameCanvas:!!doc?.getElementById('game-canvas'),sameEngine:true,cosmeticOnly:true
 };}
 return Object.freeze({install,status});
})();

        KTKNativeUiV24.install(document);
        KTKCalmUIV25.install(document);
        window.ktkCalmUiV25Status=()=>KTKCalmUIV25.status(document);
        window.ktkUiV24Status=()=>KTKNativeUiV24.status(document);
