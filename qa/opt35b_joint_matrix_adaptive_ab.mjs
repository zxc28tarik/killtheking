import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {installCaptureGate,withStableFrame} from './final_capture.mjs';
const report={source:process.env.GITHUB_SHA??null,method:'OPT35B adaptive per-role CPU update experiment; no production change or GPU FPS claim',samples:[],errors:[]};
const html=readFileSync('index.html','utf8');
const source=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).find(x=>x.includes('root.ArenaArmyRender=api;'));
assert.ok(source);
const write='for(const mesh of part.meshes)mesh.setMatrixAt(slot,worldJoint);';
const hook='if(bandDirty)teamBands.instanceMatrix.needsUpdate=true;';
assert.equal(source.split(write).length,2);
assert.equal(source.split(hook).length,2);
const begin='for(const role of Object.values(typeData))role.frameDirty=false;';
const dirty='role.frameDirty=true;';
assert.equal(source.split(begin).length,2);
assert.equal(source.split(dirty).length,2);
const candidate=source.replace(begin,`for(const role of Object.values(typeData)){
      role.frameDirty=false;
      // Prior frame count only chooses the copy policy, never which units update.
      role.bulkCopy=role.slots.size>0&&(role.matrixWriteCount||0)*2>=role.slots.size;
      role.matrixWriteCount=0;
    }`).replace(dirty,dirty+'role.matrixWriteCount++;')
    .replace(write,`if(role.bulkCopy){
      if(part.meshes.length)part.meshes[0].setMatrixAt(slot,worldJoint);
     }else for(const mesh of part.meshes)mesh.setMatrixAt(slot,worldJoint);`)
    .replace(hook,`for(const role of Object.values(typeData))if(role.frameDirty&&role.bulkCopy)
     for(const part of Object.values(role.parts)){
      const first=part.meshes[0];if(!first)continue;
      for(let i=1;i<part.meshes.length;i++)part.meshes[i].instanceMatrix.array.set(first.instanceMatrix.array);
     }
    `+hook);
const browser=await yt01Launch(chromium,process.env);
try{
 const p=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
 p.on('pageerror',e=>report.errors.push(e.stack||e.message));
 await installCaptureGate(p);
 await p.goto(pathToFileURL(resolve('index.html')).href);
 await p.waitForFunction(()=>window.ktkUI32Status?.().ready==='true',null,{timeout:45000});
 report.environment=await yt01Environment(p,process.env);
 await p.locator('[data-focus-map="arena"]').click();
 await p.locator('#fm-toggle-settings').click();
 await p.locator('#fm-quality').selectOption('medium');
 await p.locator('#fm-toggle-settings').click();
 await p.locator('[data-focus-map="meadow"]:visible').click();
 await p.locator('[data-approved-class="0"]:visible').click();
 await p.locator('#play-btn').click();
 await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:60000});
 await withStableFrame(p,async()=>{
  report.samples=await p.evaluate(candidate=>{
   const actual=meadowBattleState;
   if(actual.soldiers.length!==140)throw Error('original roster missing');
   const sandbox={};
   new Function('globalThis','module',candidate)(sandbox,undefined);
   const original=ArenaArmyRender,modified=sandbox.ArenaArmyRender;
   let state={soldiers:actual.soldiers.map(u=>({...u,alive:true,hp:100})),squads:actual.squads.map(q=>({...q})),projectiles:[],elapsed:actual.elapsed,accumulator:0,playerPosition:{x:actual.soldiers[0].x,z:actual.soldiers[0].z}};
   const a=original.create(THREE,new THREE.Scene(),state,createBotMesh,ArenaCharacterMotion);
   const b=modified.create(THREE,new THREE.Scene(),state,createBotMesh,ArenaCharacterMotion);
   const counts={checks:0};
   function bits(x,y,name){
    const aa=x.array,bb=y.array;
    if(aa.length!==bb.length)throw Error('length '+name);
    const u=new Uint32Array(aa.buffer,aa.byteOffset,aa.length),v=new Uint32Array(bb.buffer,bb.byteOffset,bb.length);
    for(let i=0;i<u.length;i++){if(u[i]!==v[i])throw Error('bit mismatch '+name+' '+i);counts.checks++;}
   }
   function verify(){
    for(const [type,role] of Object.entries(a.roles)){
     for(const [name,part] of Object.entries(role.parts)){
      const other=b.roles[type].parts[name];
      if(part.meshes.length!==other.meshes.length)throw Error('batch count');
      part.meshes.forEach((m,i)=>{
       const n=other.meshes[i];
       if(m.count!==n.count||m.instanceMatrix.version!==n.instanceMatrix.version)throw Error('matrix count/version');
       bits(m.instanceMatrix,n.instanceMatrix,type+'/'+name+'/'+i);
       if(m.instanceMatrix===n.instanceMatrix||m.instanceMatrix.array===n.instanceMatrix.array)throw Error('array alias');
      });
     }
    }
    bits(a.teamBands.instanceMatrix,b.teamBands.instanceMatrix,'bands');
    bits(a.flightArrows.instanceMatrix,b.flightArrows.instanceMatrix,'arrows');
    if(JSON.stringify(a.performance())!==JSON.stringify(b.performance()))throw Error('existing metrics changed');
   }
   function pair(){a.update(state,1/60);b.update(state,1/60);verify();}
   function measure(v,n=32){const start=performance.now();for(let i=0;i<n;i++)v.update(state,1/60);return (performance.now()-start)/n;}
   const median=x=>{const y=x.slice().sort((a,b)=>a-b);return (y[(y.length-1)>>1]+y[y.length>>1])/2;};
   const out=[];
   const cases=['all-alive','three-quarters','half-alive','quarter-alive','tenth-alive','one-per-role','mixed-density','musket-dead','all-dead','revived','new-battle'];
   try{
    verify();
    for(const name of cases){
     if(name==='new-battle')state={...state,soldiers:state.soldiers.map(s=>({...s}))};
     const seen=new Set();
     state.soldiers.forEach((s,i)=>{
      s.alive=name==='three-quarters'?i%4!==0:name==='quarter-alive'?i%4===0:name==='tenth-alive'?i%10===0:name==='mixed-density'?s.type==='musket'||(s.type==='pike'&&i%5===0)||(s.type==='bow'&&i%2===0):name==='half-alive'?i%2===0:name==='one-per-role'?!seen.has(s.type):name==='musket-dead'?s.type!=='musket':name!=='all-dead';
      seen.add(s.type);s.hp=s.alive?100:0;s.x+=.125;s.z-=.0625;s.facing+=.025;
     });
     // Immediate transition and fall completion must remain exactly equivalent.
     for(let i=0;i<25;i++)pair();
     for(const [type,role] of Object.entries(b.roles)){
      const n=state.soldiers.filter(s=>s.type===type&&s.alive).length;
      if(role.bulkCopy!==(n*2>=role.slots.size&&role.slots.size>0))throw Error('unexpected settled copy policy '+name+'/'+type);
     }
     const matrixWrites=state.soldiers.reduce((sum,s)=>sum+(s.alive?Object.values(a.roles[s.type].parts).reduce((n,p)=>n+p.meshes.length,0):0),0);
     const firstBatchWrites=state.soldiers.reduce((sum,s)=>sum+(s.alive?Object.values(a.roles[s.type].parts).filter(p=>p.meshes.length).length:0),0);
     let bulkFloats=0,adaptiveWrites=0;
     for(const s of state.soldiers)if(s.alive){const role=b.roles[s.type];adaptiveWrites+=Object.values(role.parts).reduce((n,p)=>n+(role.bulkCopy?(p.meshes.length?1:0):p.meshes.length),0);}
     for(const [type,role] of Object.entries(a.roles))if(b.roles[type].bulkCopy&&state.soldiers.some(s=>s.alive&&s.type===type))
      for(const part of Object.values(role.parts))if(part.meshes.length)bulkFloats+=(part.meshes.length-1)*part.meshes[0].instanceMatrix.array.length;
     const baseline=[],prototype=[];
     for(let r=0;r<6;r++){
      baseline.push(measure(a));prototype.push(measure(b));prototype.push(measure(b));baseline.push(measure(a));verify();
     }
     out.push({name,alive:state.soldiers.filter(s=>s.alive).length,matrixWrites,firstBatchWrites,adaptiveWrites,bulkFloats,baseline,prototype,baselineMedianMs:median(baseline),prototypeMedianMs:median(prototype),checkedComponents:counts.checks});
    }
   }finally{a.dispose();b.dispose();}
   return out;
  },candidate);
 });
 assert.equal(report.samples.length,11);
 assert.equal(report.samples.find(s=>s.name==='one-per-role').adaptiveWrites,report.samples.find(s=>s.name==='one-per-role').matrixWrites);
 assert.equal(report.samples.find(s=>s.name==='one-per-role').bulkFloats,0);
 assert.equal(report.samples[0].adaptiveWrites,report.samples[0].firstBatchWrites);
 assert.ok(report.samples[0].matrixWrites>report.samples[0].firstBatchWrites);
 assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync('opt35b-joint-matrix-evidence.json',JSON.stringify(report,null,2));console.log('OPT35B',JSON.stringify(report));await browser.close();}
assert.ok(!report.failure,report.failure);
