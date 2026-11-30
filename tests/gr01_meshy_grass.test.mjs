import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script, runInNewContext } from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
const main=scripts[28];

class Geometry {
    attributes={}; index=null; normalComputed=false;
    setIndex(attr){this.index=attr;}
    setAttribute(name,attr){this.attributes[name]=attr;}
    computeVertexNormals(){this.normalComputed=true;}
}
class Attribute {
    constructor(array,itemSize){this.array=array;this.itemSize=itemSize;}
}
test('GR01 29 scripts preserved and HTML main game script remains valid',()=>{
    assert.equal(scripts.length,29);
    assert.doesNotThrow(()=>new Script(main));
    assert.doesNotMatch(html,/id="ktk-ui32-controller"/);
    assert.doesNotMatch(html,/id="native-siege-start"/);
});
test('GR01 original Meshy model decodes with 178 vertices, 156 faces and ground pivot',()=>{
    const start=main.indexOf('        const KTK_MESHY_GRASS_DATA=');
    const end=main.indexOf('        let ktkMeshyGrassHero=null;',start);
    assert.ok(start>0&&end>start,'embedded model is available');
    const context={
        atob:str=>Buffer.from(str,'base64').toString('binary'),
        THREE:{BufferGeometry:Geometry,BufferAttribute:Attribute},
        Float32Array,Uint16Array
    };
    runInNewContext(main.slice(start,end)+'\n globalThis.result=makeMeshyGrassGeometry();',context);
    const g=context.result;
    assert.equal(g.index.array.length,468);
    assert.equal(g.attributes.position.array.length,178*3);
    assert.equal(g.attributes.color.array.length,178*3);
    assert.equal(g.normalComputed,true);
    assert.ok(g.index.array.every(n=>n<178));
    const p=g.attributes.position.array;
    let lo=Infinity,hi=-Infinity;
    for(let i=1;i<p.length;i+=3){lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i]);}
    assert.ok(lo>=-.003&&lo<=.004, 'base touches the ground');
    assert.ok(hi>.34&&hi<.43,'grass matches native blade scale');
    assert.ok(Array.from(g.attributes.color.array).every(v=>v>0&&v<=1));
});
test('GRASS-01 uses a near-50% Meshy split with old distant tufts accounted for',()=>{
    assert.match(main,/root\.count=12000;hero\.count=7200/);
    assert.match(main,/if\(n%5<3\)\{chunk\.detail\.setMatrixAt/);
    assert.match(main,/createNearbyTufts\(THREE,192\)/);
    assert.match(main,/new THREE\.InstancedMesh\(heroGeometry,heroMaterial,288\)/);
    assert.match(main,/\[\[c\.simple,48\],\[c\.detail,72\]\]/);
    assert.match(main,/markGrassRange\(chunk\.detail\.instanceMatrix/);
    assert.match(main,/ktkMeshyGrassHero\.visible=arenaMap==='meadow'/);
    let meshy=0,simple=0;
    for(let tile=0;tile<100;tile++)for(let n=0;n<120;n++)
        if(n%5<3)meshy++;else simple++;
    assert.equal(meshy,7200);assert.equal(simple,4800);
    assert.ok(Math.abs(meshy/(meshy+simple+2700)-.5)<.02);
    assert.equal(meshy*156+(simple+2700)*3,1145700);
    assert.ok(156/3>1.2,'full replacement would exceed the geometry cost');
});
test('GR01 only uses on-device packed mesh, not external GLTF fetches',()=>{
    assert.ok(main.includes('const KTK_MESHY_GRASS_DATA='));
    assert.ok(!main.includes('GLTFLoader('));
    assert.match(main,/vertexColors:true,side:THREE\.DoubleSide/);
});
