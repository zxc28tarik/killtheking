import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const scripts=[...h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
const ctx=vm.createContext({console});
for(const name of ['ArenaWeaponBalance','ArenaArmyBattle','ArenaCharacterMotion','ArenaArmyRender']){
 const script=scripts.find(s=>s.includes('root.'+name+'=api;'));assert.ok(script,name);vm.runInContext(script,ctx);
}
const R=ctx.ArenaArmyRender,M=ctx.ArenaCharacterMotion,A=ctx.ArenaArmyBattle;
test('YT07 spatial battle contacts use true events and distance, preserve personal priority',()=>{
 const e={source:'soldier',kind:'soldier',x:20,z:0},listener={x:0,z:0},m=R.contactMix(e,{type:'bow'},listener,0);
 assert.equal(m.pan,1);assert.equal(m.kind,'bow');
 assert.equal(R.contactMix({...e,x:-20},{type:'pike'},listener,0).pan,-1);
 assert.ok(R.contactMix({...e,x:100},{type:'bow'},listener,0).gain<m.gain);
 assert.equal(R.contactMix({...e,x:160},{type:'bow'},listener,0),null);
 assert.equal(R.contactMix({...e,source:'player'},{type:'bow'},listener,0),null);
 assert.equal(R.contactMix({...e,kind:'shield'},{type:'sword'},listener,0).kind,'shield');
});
test('YT07 real Three.js instancing: bounded visual fall, team color, dead slot cleanup',()=>{
 const THREE=vm.runInNewContext('const module={exports:{}};const exports=module.exports;\n'+scripts[0]+'\nmodule.exports;',{console});
 const state=A.create(1600,'sword','blue'),scene=new THREE.Scene();
 function rig(){const g=new THREE.Group();g._parts={};for(const n of R.PART_NAMES){
  const p=new THREE.Group();p.name=n;p.add(new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.2),new THREE.MeshBasicMaterial({color:0xffffff})));g.add(p);g._parts[n]=p;
 }return g;}
 const visual=R.create(THREE,scene,state,rig,M),u=state.soldiers[0],band=visual.teamBands;
 const x=new THREE.Matrix4(),c=new THREE.Color();band.getMatrixAt(u.id,x);assert.ok(Math.hypot(x.elements[0],x.elements[1],x.elements[2])>.9);
 band.getColorAt(u.id,c);assert.equal(c.getHex(),0x4bbafa);
 band.getColorAt(state.soldiers.find(x=>x.team==='red').id,c);assert.equal(c.getHex(),0xfc5c65);
 state.playerPosition={x:u.x,z:u.z};u.alive=false;visual.update(state,.04);assert.ok(visual.isFalling(u.id));assert.equal(u.alive,false);
 for(let i=0;i<12;i++)visual.update(state,.04);
 band.getMatrixAt(u.id,x);assert.ok(!visual.isFalling(u.id));assert.equal(Math.hypot(x.elements[0],x.elements[1],x.elements[2]),0);
 assert.ok(visual.performance().hiddenSoldiersSkipped>=1);
 // FINAL: the global band is included in the real matrix batch counters.
 for(const soldier of state.soldiers)soldier.alive=false;
 delete state.playerPosition;visual.update(state,.04);visual.update(state,.04);
 const bandVersion=band.instanceMatrix.version;
 visual.update(state,.04);
 assert.equal(visual.performance().uploadedBatches,0);
 assert.equal(visual.performance().skippedBatchUploads,visual.drawBatches-1);
 assert.equal(band.instanceMatrix.version,bandVersion);
 u.alive=true;visual.update(state,.04);
 assert.ok(band.instanceMatrix.version>bandVersion);
 assert.equal(visual.performance().uploadedBatches,visual.roles[u.type].batches+1);
 assert.equal(R.canShowFall({x:0,z:0},{x:33,z:0}),false);assert.equal(R.fallProgress(0),1);
 visual.dispose();assert.equal(scene.children.length,0);
});
test('YT07 army render and siege height share existing rig, no double confirmed-hit tone',()=>{
 assert.match(h,/teamBands\.setMatrixAt\(s\.id,bandMatrix\)/);
 assert.match(h,/bands\.getMatrixAt\(u\.id,nativeSiegeTowerMatrix\)/);
 assert.match(h,/visual\.isFalling\?\.\(id\)/);
 assert.match(h,/triggerHitmarker\(isHeadshot, lethal, false\)/);
 assert.match(h,/triggerHitmarker\(hit\.zone==='head',result\.killed,false\)/);
 assert.match(h,/sfx\.playBattleContacts\(recentHits,meadowBattleState,player\.pos,player\.yaw\)/);
 assert.equal(h,fs.readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
