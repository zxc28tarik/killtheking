import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
// Load Three.js and the extracted runtime in one VM realm; otherwise
// Float32Array instanceof checks reject real arrays from the other realm.
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),ctx=createContext({console});
runInContext(readFileSync(new URL('../vendor/three-r128.js',import.meta.url),'utf8'),ctx);
const a=html.indexOf('function createGrassDrawCompaction('),b=html.indexOf('        function updateActiveMeadowGrass(){',a);
assert.ok(a>=0&&b>a);
const create=runInContext(html.slice(a,b)+'\ncreateGrassDrawCompaction;',ctx),T=ctx.THREE;
function fixture(){
 const simple=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),360),detail=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),120);
 for(const m of [simple,detail])for(let i=0;i<m.count;i++){
  m.setMatrixAt(i,new T.Matrix4().makeTranslation(i,-i/5,i/2));
  if(m===simple)m.setColorAt(i,new T.Color(i/360,.3,.7));
 }
 const c={simple,detail,tileVisibilityMask:15},root={userData:{chunks:[c]}};
 return {c,root,comp:create(T,root),source:[simple,detail].map(m=>({m,matrix:m.instanceMatrix,color:m.instanceColor,count:m.count}))};
}
test('OPT34 all 15 nonempty masks preserve exact slot order, color, source attributes and versions',()=>{
 const {c,comp,source}=fixture();
 const VMFloat32Array=runInContext('Float32Array',ctx);
 for(const item of source)console.log('OPT34-DIAG',JSON.stringify({
  count:item.m.count,visible:item.m.visible,castShadow:item.m.castShadow,
  matrixLength:item.matrix.array.length,matrixItemSize:item.matrix.itemSize,
  matrixMeshPerAttr:item.matrix.meshPerAttribute,typed:item.matrix.array instanceof VMFloat32Array,
  colorLength:item.color?.array.length,colorItemSize:item.color?.itemSize,
  colorMeshPerAttr:item.color?.meshPerAttribute,colorTyped:item.color?.array instanceof VMFloat32Array
 }));
 for(let mask=1;mask<=15;mask++){
  c.tileVisibilityMask=mask;const tiles=[0,1,2,3].filter(t=>mask&(1<<t));
  const versions=source.map(s=>[s.matrix.version,s.color?.version]);
  for(let repeat=0;repeat<2;repeat++){
   const stats={...comp.prepare()};if(mask===1&&repeat===0)console.log('OPT34-STATS',JSON.stringify(stats));
   for(const s of source){
    const slots=s.count/4,n=slots*tiles.length;
    assert.equal(s.m.count,n);
    for(let i=0;i<n;i++){
     const j=tiles[Math.floor(i/slots)]*slots+i%slots;
     assert.deepEqual(s.m.instanceMatrix.array.slice(i*16,i*16+16),s.matrix.array.slice(j*16,j*16+16));
     if(s.color)assert.deepEqual(s.m.instanceColor.array.slice(i*3,i*3+3),s.color.array.slice(j*3,j*3+3));
    }
   }
   assert.equal(stats.omittedSlots,480-120*tiles.length);
   if(repeat){assert.equal(stats.rebuiltBatches,0);assert.equal(stats.copiedComponents,0);}
   comp.restore();
   for(const [i,s] of source.entries()){
    assert.equal(s.m.instanceMatrix,s.matrix);assert.equal(s.m.instanceColor,s.color);assert.equal(s.m.count,s.count);
    assert.deepEqual([s.matrix.version,s.color?.version],versions[i]);
   }
  }
 }
 assert.ok(comp.status().cacheBytes<=35040);
});
test('OPT34 source version change invalidates one cache; pending source ranges and fail-open survive',()=>{
 const {c,comp,source}=fixture(),s=source[0];c.tileVisibilityMask=10;
 comp.prepare();comp.restore();
 s.m.setMatrixAt(90,new T.Matrix4().makeTranslation(999,0,0));s.matrix.updateRange.offset=90*16;s.matrix.updateRange.count=16;s.matrix.needsUpdate=true;
 s.m.setColorAt(90,new T.Color(.11,.22,.33));s.color.needsUpdate=true;
 const r=comp.prepare();assert.equal(r.rebuiltBatches,1);assert.equal(r.reusedBatches,1);assert.equal(s.m.instanceMatrix.array[12],999);
 comp.restore();assert.equal(s.m.instanceMatrix,s.matrix);assert.equal(s.matrix.updateRange.offset,1440);assert.equal(s.matrix.updateRange.count,16);
 c.tileVisibilityMask=null;assert.equal(comp.prepare().omittedSlots,0);comp.restore();
 c.tileVisibilityMask=10;s.m.castShadow=true;assert.equal(comp.prepare().omittedSlots,60);assert.equal(s.m.count,360);comp.restore();
});
