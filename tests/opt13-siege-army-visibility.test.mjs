import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx={console};
runInNewContext(readFileSync(new URL('../vendor/three-r128.js',import.meta.url),'utf8'),ctx);
const T=ctx.THREE;
const a=html.indexOf('function createMeadowArmyVisibility(');
const b=html.indexOf('        let siegeArmyVisibility=',a);
assert.ok(a>=0&&b>a);
const create=runInNewContext(html.slice(a,b)+'\ncreateSiegeArmyVisibility;',ctx);
function fixture(){
 const group=new T.Group(),mat=new T.MeshBasicMaterial();
 const body=new T.InstancedMesh(new T.BoxGeometry(1,2,1),mat,5);
 const weapon=new T.InstancedMesh(new T.BoxGeometry(8,.2,.2),mat,5);
 group.add(body,weapon);
 const soldiers=[{alive:true,x:0,z:-15},{alive:true,x:0,z:-15},
  {alive:true,x:100,z:-15},{alive:false,x:0,z:-15},{alive:true,x:16,z:-15}];
 const y=[0,55,55,55,55];
 for(let i=0;i<5;i++){
  body.setMatrixAt(i,new T.Matrix4().makeTranslation(soldiers[i].x,y[i]+1,soldiers[i].z));
  weapon.setMatrixAt(i,new T.Matrix4().makeTranslation(i===4?5:soldiers[i].x,y[i]+1,soldiers[i].z));
 }
 const parts={body:{position:new T.Vector3(0,1,0),scale:new T.Vector3(1,1,1),meshes:[body]},
  weapon:{position:new T.Vector3(0,1,0),scale:new T.Vector3(1,1,1),meshes:[weapon]}};
 const visual={group,roles:{sword:{slots:new Map(soldiers.map((s,i)=>[i,i])),parts}}};
 const camera=new T.PerspectiveCamera(24,1,.1,200);
 camera.position.set(0,56,0);camera.lookAt(0,56,-15);
 return {body,weapon,soldiers,visual,camera,group,c:create(T,visual)};
}
const matrices=m=>Array.from(m.instanceMatrix.array);
test('OPT13 elevated and weapon-only visible soldiers are retained; ground and remote ones culled',()=>{
 const f=fixture(),{body,weapon,soldiers,c,camera}=f;
 const before=[matrices(body),matrices(weapon)];
 const stat=c.prepare({soldiers},camera);
 assert.equal(stat.alive,4);assert.equal(stat.dead,1);assert.equal(stat.visible,2);
 assert.equal(stat.culledAlive,2);assert.equal(body.count,2);
 const m=new T.Matrix4();body.getMatrixAt(0,m);assert.equal(m.elements[13],56);
 body.getMatrixAt(1,m);assert.equal(m.elements[12],16);
 c.restore();assert.equal(body.count,5);
 assert.deepEqual(matrices(body),before[0]);assert.deepEqual(matrices(weapon),before[1]);
 camera.position.y=1;camera.lookAt(0,1,-15);
 assert.equal(c.prepare({soldiers},camera).visible,1);c.restore();
});
test('OPT13 falling/climbing actual matrices change visibility and restore full slots',()=>{
 const {body,weapon,soldiers,c,camera}=fixture();
 for(const mesh of [body,weapon])mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(0,56,-15));
 assert.equal(c.prepare({soldiers},camera).visible,3);c.restore();
 for(const mesh of [body,weapon])mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(0,20,-15));
 assert.equal(c.prepare({soldiers},camera).visible,2);c.restore();
 assert.equal(body.count,5);
});
test('OPT13 nonfinite matrices, changed shadow policy, and transformed group fail safely',()=>{
 const {body,weapon,soldiers,c,camera,group}=fixture();
 body.setMatrixAt(2,new T.Matrix4().makeTranslation(NaN,56,-15));
 assert.equal(c.prepare({soldiers},camera).visible,3);c.restore();
 body.setMatrixAt(2,new T.Matrix4().makeTranslation(100,56,-15));
 weapon.castShadow=true;
 assert.equal(c.prepare({soldiers},camera).visible,4);c.restore();
 weapon.castShadow=false;
 group.position.y=55;camera.position.y=56;camera.lookAt(0,56,-15);
 assert.equal(c.prepare({soldiers},camera).visible,1);c.restore();
});
test('OPT13 siege and meadow routing keep original army code and canonical files',()=>{
 assert.match(html,/siegeArmyVisibility\.prepare\(meadowBattleState,camera\);\s*renderer.render\(scene,camera\);\s*\}finally\{siegeArmyVisibility\.restore\(\);\}/);
 assert.match(html,/nativeSiegeTowerMatrix\.elements\[13\]\+=walk\.y/);
 assert.equal(html,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});

test('OPT27 affine bound retains rotation, nonuniform stretch and shear conservatively',()=>{
 const bound=runInNewContext(html.slice(html.indexOf('function siegeAffineRadiusScale('),html.indexOf('        function createSiegeArmyVisibility('))+'\nsiegeAffineRadiusScale;',ctx);
 assert.ok(Math.abs(bound(new T.Matrix4().makeRotationY(.71).elements)-1)<1e-10);
 assert.ok(Math.abs(bound(new T.Matrix4().makeScale(2,3,4).elements)-4)<1e-10);
 const e=[1,2,0,0,3,1,0,0,0,0,2,0,0,0,0,1],r=bound(e);
 for(let i=0;i<360;i++){
  const a=i*Math.PI/180,x=Math.cos(a),y=Math.sin(a);
  assert.ok(Math.hypot(x+3*y,2*x+y)<=r+1e-10);
 }
 assert.equal(bound([1,0,0,1,0,1,0,0,0,0,1,0,0,0,0,1]),Infinity);
 assert.equal(bound([NaN,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),Infinity);
});
test('OPT27 tighter rigid joint bounds reject only off-frustum slots in controlled fixture',()=>{
 const group=new T.Group(),mesh=new T.InstancedMesh(new T.BoxGeometry(1,2,1),new T.MeshBasicMaterial(),140);
 group.add(mesh);
 const soldiers=Array.from({length:140},(_,i)=>({alive:true,x:(i%35-17)*1.5,z:-10-Math.floor(i/35)*8}));
 for(let i=0;i<140;i++)mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(soldiers[i].x,1,soldiers[i].z));
 const visual={group,roles:{sword:{slots:new Map(soldiers.map((s,i)=>[i,i])),parts:{body:{position:new T.Vector3(0,1,0),scale:new T.Vector3(1,1,1),meshes:[mesh]}}}}};
 const camera=new T.PerspectiveCamera(30,1,.1,200);camera.position.set(0,1,0);camera.lookAt(0,1,-15);
 const saved=matrices(mesh),c=create(T,visual);
 const boxTest=ctx.siegeJointBoxIntersects;
 try{
  ctx.siegeJointBoxIntersects=()=>true;
  const stats=c.prepare({soldiers},camera);
  assert.equal(stats.alive,140);assert.equal(stats.visible,38);assert.equal(stats.submittedTriangles,456);
 }finally{c.restore();ctx.siegeJointBoxIntersects=boxTest;}
 const tighter=c.prepare({soldiers},camera);
 assert.equal(tighter.alive,140);assert.equal(tighter.visible,36);assert.equal(tighter.submittedTriangles,432);
 c.restore();assert.equal(mesh.count,140);assert.deepEqual(matrices(mesh),saved);
});

test('OPT30 affine box support agrees with independent transformed-corner plane tests',()=>{
 const check=ctx.siegeJointBoxIntersects;
 assert.equal(typeof check,'function');
 let seed=5721;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*2-1;
 for(let i=0;i<5000;i++){
  const e=[rand()*4,rand()*4,rand()*4,0,rand()*4,rand()*4,rand()*4,0,rand()*4,rand()*4,rand()*4,0,rand()*15,rand()*15,rand()*15,1];
  const box={cx:rand()*3,cy:rand()*3,cz:rand()*3,hx:Math.abs(rand()*5),hy:Math.abs(rand()*5),hz:Math.abs(rand()*5)};
  const planes=Array.from({length:6},()=>({normal:new T.Vector3(rand(),rand(),rand()).normalize(),constant:rand()*15}));
  const matrix=new T.Matrix4().fromArray(e),corners=[];
  for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1])
   corners.push(new T.Vector3(box.cx+sx*box.hx,box.cy+sy*box.hy,box.cz+sz*box.hz).applyMatrix4(matrix));
  const reference=planes.every(p=>corners.some(c=>p.normal.dot(c)+p.constant>=-1e-9));
  if(reference)assert.equal(check(planes,e,box),true);
 }
 assert.equal(check([],new T.Matrix4().elements,null),true);
});

test('OPT32 exact identity skips joint composition, direct children skip parent traversal; transformed and nested fallback unchanged',()=>{
 const {body,weapon,soldiers,visual,camera,group}=fixture();
 const slow=create(T,visual,false),fast=create(T,visual,true),matricesBefore=[body.instanceMatrix.array,weapon.instanceMatrix.array];
 function compare(){
  const a={...slow.prepare({soldiers},camera)},expected=[matrices(body),matrices(weapon)];slow.restore();
  const x=slow.status(),b=fast.prepare({soldiers},camera);
  for(const k of ['alive','visible','culledAlive','submittedTriangles'])assert.equal(a[k],b[k]);
  assert.deepEqual([matrices(body),matrices(weapon)],expected);
  fast.restore();const y=fast.status();
  assert.equal(body.instanceMatrix.array,matricesBefore[0]);assert.equal(weapon.instanceMatrix.array,matricesBefore[1]);
  assert.equal(y.jointWorldMultiplies+y.jointIdentityBypasses,x.jointWorldMultiplies);
  return {x,y};
 }
 let r=compare();
 assert.ok(r.y.jointIdentityBypasses>0);assert.equal(r.y.jointWorldMultiplies,0);
 assert.equal(r.y.jointParentTraversals,0);assert.ok(r.y.jointParentBypasses>0);
 group.position.set(3,2,0);group.rotation.y=.17;group.scale.set(1.2,1,1);
 r=compare();assert.equal(r.y.jointIdentityBypasses,0);assert.ok(r.y.jointWorldMultiplies>0);
 const nested=new T.Group();group.add(nested);nested.add(weapon);nested.position.y=2;
 r=compare();assert.ok(r.y.jointParentTraversals>0);
 weapon.castShadow=true;r=compare();assert.equal(r.y.visible,4);
});
