import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx={console};runInNewContext(readFileSync(new URL('../vendor/three-r128.js',import.meta.url),'utf8'),ctx);
const T=ctx.THREE;
const a=html.indexOf('function createMeadowArmyVisibility('),b=html.indexOf('        let meadowArmyVisibility=',a);
assert.ok(a>=0&&b>a);
const create=runInNewContext(html.slice(a,b)+'\ncreateMeadowArmyVisibility;',ctx);
function fixture(){
 const group=new T.Group(),geo=new T.BoxGeometry(2,2,2),mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),5);
 group.add(mesh);
 const soldiers=[{alive:true,x:0,z:-15},{alive:true,x:100,z:-15},{alive:false,x:0,z:-12},{alive:true,x:0,z:-30},{alive:true,x:0,z:20}];
 for(let i=0;i<soldiers.length;i++)mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(soldiers[i].x,1,soldiers[i].z));
 const original=Array.from(mesh.instanceMatrix.array);
 const roles={sword:{slots:new Map(soldiers.map((s,i)=>[i,i])),parts:{body:{position:new T.Vector3(0,1,0),scale:new T.Vector3(1,1,1),meshes:[mesh]}}}};
 const camera=new T.PerspectiveCamera(60,1,.1,200);
 camera.position.set(0,1,0);camera.lookAt(0,1,-1);
 return {mesh,soldiers,original,camera,group,compactor:create(T,{group,roles})};
}
test('OPT04 culls dead and offscreen soldiers without changing visible transforms or roster',()=>{
 const {mesh,soldiers,original,camera,compactor}=fixture();
 const stats=compactor.prepare({soldiers},camera);
 assert.equal(stats.alive,4);assert.equal(stats.visible,2);assert.equal(stats.culledAlive,2);assert.equal(stats.dead,1);
 assert.equal(stats.fullTriangles,60);assert.equal(stats.submittedTriangles,24);
 assert.equal(mesh.count,2);assert.equal(mesh.visible,true);
 const m=new T.Matrix4();mesh.getMatrixAt(0,m);assert.equal(m.elements[14],-15);mesh.getMatrixAt(1,m);assert.equal(m.elements[14],-30);
 compactor.restore();assert.equal(mesh.count,5);assert.equal(mesh.visible,true);assert.deepEqual(Array.from(mesh.instanceMatrix.array),original);assert.equal(soldiers.length,5);
});
test('OPT04 turning the camera reveals previously culled soldiers, repeated prepare restores stable slots',()=>{
 const {mesh,soldiers,original,camera,compactor}=fixture();
 compactor.prepare({soldiers},camera);camera.lookAt(0,1,1);
 const stats=compactor.prepare({soldiers},camera);assert.equal(stats.visible,1);
 const m=new T.Matrix4();mesh.getMatrixAt(0,m);assert.equal(m.elements[14],20);
 compactor.restore();assert.deepEqual(Array.from(mesh.instanceMatrix.array),original);
 camera.lookAt(-1,1,0);assert.equal(compactor.prepare({soldiers},camera).visible,0);assert.equal(mesh.visible,false);assert.equal(mesh.count,0);
 compactor.restore();assert.equal(mesh.visible,true);assert.equal(mesh.count,5);
});
test('OPT04 conservative radius keeps a weapon crossing the frustum boundary',()=>{
 const group=new T.Group(),geo=new T.BoxGeometry(16,1,1),mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),1);group.add(mesh);
 const roles={pike:{slots:new Map([[0,0]]),parts:{weapon:{position:new T.Vector3(),scale:new T.Vector3(1,1,1),meshes:[mesh]}}}};
 const c=create(T,{group,roles}),camera=new T.PerspectiveCamera(60,1,.1,200);camera.lookAt(0,0,-1);
 assert.equal(c.prepare({soldiers:[{alive:true,x:10,z:-10}]},camera).visible,1);c.restore();
});
test('OPT04 rendering wraps the original Meadow draw and always restores matrices; separate Siege route',()=>{
 assert.match(html,/if\(!meadowBattleMode\|\|nativeSiegeMode\|\|!meadowBattleVisual/);
 assert.match(html,/meadowArmyVisibility\.prepare\(meadowBattleState,camera\);\s*renderer.render\(scene,camera\);\s*\}finally\{meadowArmyVisibility\.restore\(\);\}/);
 assert.match(html,/updateActiveMeadowGrass\(\);\s*renderActiveMap\(\);/);
});

test('OPT05 render wrapper preserves mode routing and restores state on render exceptions',()=>{
 const start=html.indexOf('        let siegeArmyVisibility='),end=html.indexOf('        window.ktkMeadowArmyVisibilityStatus=',start);
 assert.ok(start>=0&&end>start);
 const events=[],visual={group:{visible:true}},battle={},camera={},scene={};
 const sandbox={THREE:T,meadowDenseGrass:null,ktkMeshyGrassHero:null,meadowBattleMode:false,nativeSiegeMode:false,meadowBattleVisual:visual,meadowBattleState:battle,camera,scene,
  createMeadowArmyVisibility:(three,v)=>{
   assert.equal(v,visual);events.push('create');
   return {prepare:(state,cam)=>{assert.equal(state,battle);assert.equal(cam,camera);events.push('prepare');},restore:()=>events.push('restore')};
  },
  createSiegeArmyVisibility:(three,v)=>{
   assert.equal(v,visual);events.push('siege-create');
   return {prepare:(state,cam)=>{assert.equal(state,battle);assert.equal(cam,camera);events.push('siege-prepare');},restore:()=>events.push('siege-restore')};
  },
  renderer:{render:(s,cam)=>{assert.equal(s,scene);assert.equal(cam,camera);events.push('render');}}
 };
 const render=runInNewContext(html.slice(start,end)+'\nrenderActiveMap;',sandbox);
 render();assert.deepEqual(events.splice(0),['render']);
 sandbox.meadowBattleMode=true;sandbox.nativeSiegeMode=true;
 render();assert.deepEqual(events.splice(0),['siege-create','siege-prepare','render','siege-restore']);
 sandbox.renderer.render=()=>{events.push('render');throw Error('siege render failure');};
 assert.throws(render,/siege render failure/);
 assert.deepEqual(events.splice(0),['siege-prepare','render','siege-restore']);
 sandbox.renderer.render=()=>events.push('render');
 sandbox.nativeSiegeMode=false;visual.group.visible=false;
 render();assert.deepEqual(events.splice(0),['render']);
 visual.group.visible=true;sandbox.meadowBattleState=null;
 render();assert.deepEqual(events.splice(0),['render']);
 sandbox.meadowBattleState=battle;
 render();assert.deepEqual(events.splice(0),['create','prepare','render','restore']);
 sandbox.renderer.render=()=>{events.push('render');throw Error('test render failure');};
 assert.throws(render,/test render failure/);
 assert.deepEqual(events.splice(0),['prepare','render','restore']);
 sandbox.meadowDenseGrass={visible:true};sandbox.ktkMeshyGrassHero={visible:true};
 sandbox.cullGrassChunks=(r,c)=>{assert.equal(r,sandbox.meadowDenseGrass);assert.equal(c,camera);events.push('grass-cull');};
 sandbox.createGrassDrawCompaction=(three,r)=>{assert.equal(three,T);assert.equal(r,sandbox.meadowDenseGrass);events.push('grass-create');return {prepare:()=>events.push('grass-prepare'),restore:()=>events.push('grass-restore')};};
 assert.throws(render,/test render failure/);
 assert.deepEqual(events.splice(0),['grass-cull','grass-create','grass-prepare','prepare','render','restore','grass-restore']);
});
test('OPT05 actual army batch shadow policy remains non-casting',()=>{
 const start=html.indexOf(' function getPartBatches(THREE,group,part,count,container)'),end=html.indexOf(' function create(THREE,scene,state,createOriginalBotMesh',start);
 assert.ok(start>=0&&end>start);
 assert.match(html.slice(start,end),/mesh\.castShadow=false;mesh\.receiveShadow=false;/);
});

test('OPT10 ME compaction does not dirty any hidden role matrices, but revives without stale GPU state',()=>{
 const {mesh,soldiers,camera,compactor,original}=fixture();
 for(const s of soldiers)s.alive=false;
 const initialVersion=mesh.instanceMatrix.version;
 const hidden=compactor.prepare({soldiers},camera);
 assert.equal(hidden.visible,0);
 assert.equal(hidden.emptyRoleMeshes,1);
 assert.equal(mesh.count,0);assert.equal(mesh.visible,false);
 assert.equal(mesh.instanceMatrix.version,initialVersion);
 compactor.restore();
 assert.equal(mesh.count,5);assert.equal(mesh.visible,true);
 assert.equal(mesh.instanceMatrix.version,initialVersion);
 assert.deepEqual(Array.from(mesh.instanceMatrix.array),original);
 soldiers[0].alive=true;
 const alive=compactor.prepare({soldiers},camera);
 assert.equal(alive.visible,1);
 assert.equal(alive.emptyRoleMeshes,0);
 assert.equal(alive.prefixOnlyRoleMeshes,1);
 assert.equal(mesh.instanceMatrix.version,initialVersion); // stable slot zero needs no rewrite
 const m=new T.Matrix4();mesh.getMatrixAt(0,m);assert.equal(m.elements[14],-15);
 compactor.restore();
 assert.deepEqual(Array.from(mesh.instanceMatrix.array),original);
});

test('OPT19 all 32 visibility masks preserve exact draw prefix, untouched suffix and restored slots',()=>{
 for(let mask=0;mask<32;mask++){
  const {mesh,soldiers,original,camera,compactor}=fixture();
  const visible=[];
  for(let i=0;i<5;i++){
   soldiers[i].alive=!!(mask&(1<<i));soldiers[i].x=0;soldiers[i].z=-15;
   if(soldiers[i].alive)visible.push(i);
  }
  const version=mesh.instanceMatrix.version,originalArray=mesh.instanceMatrix.array;
  let first=0;while(first<visible.length&&visible[first]===first)first++;
  const changed=visible.length-first;
  const stat=compactor.prepare({soldiers},camera);
  assert.equal(stat.visible,visible.length);
  assert.equal(mesh.count,visible.length);
  const expected=original.slice();
  for(let i=0;i<visible.length;i++)expected.splice(i*16,16,...original.slice(visible[i]*16,visible[i]*16+16));
  assert.deepEqual(Array.from(mesh.instanceMatrix.array),expected);
  const scratch=5<2*changed;
  assert.equal(stat.matrixFloatsCopied,scratch?(5+changed)*16:changed*32);
  if(scratch){assert.notEqual(mesh.instanceMatrix.array,originalArray);assert.deepEqual(Array.from(originalArray),original);}
  assert.equal(mesh.instanceMatrix.version,version+(changed?1:0));
  compactor.restore();
  assert.deepEqual(Array.from(mesh.instanceMatrix.array),original);
  assert.equal(mesh.count,5);assert.equal(mesh.visible,true);
  assert.equal(mesh.instanceMatrix.array,originalArray);
  assert.equal(compactor.status().matrixFloatsCopied,scratch?(5+changed)*16:changed*48);
  assert.equal(mesh.instanceMatrix.version,version+(changed?2:0));
 }
});
test('OPT19 nonprefix revival uploads and restores a previously hidden role',()=>{
 const {mesh,soldiers,original,camera,compactor}=fixture();
 for(const s of soldiers)s.alive=false;
 compactor.prepare({soldiers},camera);compactor.restore();
 const version=mesh.instanceMatrix.version;
 soldiers[3].alive=true;
 assert.equal(compactor.prepare({soldiers},camera).visible,1);
 assert.equal(mesh.instanceMatrix.version,version+1);
 const m=new T.Matrix4();mesh.getMatrixAt(0,m);assert.equal(m.elements[14],-30);
 compactor.restore();assert.equal(mesh.instanceMatrix.version,version+2);
 assert.deepEqual(Array.from(mesh.instanceMatrix.array),original);
});
