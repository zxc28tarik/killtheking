import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {yt01Launch,yt01Environment} from './yt01_benchmark_backend.mjs';
import {installCaptureGate,withStableFrame,capturePng} from './final_capture.mjs';
const map=process.env.KTK_MAP||'meadow',variant=process.env.KTK_VARIANT||'after';
assert.ok(['arena','meadow','siege'].includes(map));assert.ok(['before','after'].includes(variant));
const out='yt07-evidence';mkdirSync(out,{recursive:true});
const browser=await yt01Launch(chromium,process.env);
const report={map,variant,source:process.env.GITHUB_SHA,method:'actual WebGL scene, QA-only fixed camera at live actors; no human recognition or audio listening acceptance; single frame timing is not FPS benchmark',frames:[],errors:[]};
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
 p.on('pageerror',e=>report.errors.push(e.message));
 await installCaptureGate(p);
 await p.goto(pathToFileURL(resolve(process.env.KTK_HTML||'index.html')).href);
 await p.waitForFunction(()=>window.ktkUI32Status?.().ready==='true',null,{timeout:30000});
 report.environment=await yt01Environment(p,process.env);
 await p.locator('[data-focus-map="'+map+'"]').click();
 await p.locator('[data-approved-class="3"]:visible').click();
 await p.locator('#play-btn').click();
 await p.waitForFunction(()=>arenaMatch.phase==='playing'&&document.pointerLockElement===canvas,null,{timeout:30000});
 // Fixed-camera visual evidence, not live performance. Hold the actual frame
 // while capturing so continuous SwiftShader rendering cannot starve screenshots.
 await withStableFrame(p,async()=>{
 report.normalCapture=await capturePng(p,out+'/normal-play.png');
 const targets=await p.evaluate(()=>{
  if(meadowBattleMode)return meadowBattleState.squads.map(q=>({id:q.id,type:q.type,team:q.team,army:true}));
  return bots.map(b=>({id:b.id,type:b.role,team:'arena',army:false}));
 });
 for(const target of targets)for(const distance of [6,18,45]){
  const sample=await p.evaluate(({target,distance})=>{
   const unit=target.army?meadowBattleState.soldiers.find(u=>u.squadId===target.id&&u.alive):bots.find(b=>b.id===target.id&&!b.dead);
   if(!unit)return null;
   const pos=target.army?new THREE.Vector3(unit.x,unit.siegeY||0,unit.z):unit.mesh.position.clone();
   const facing=target.army?unit.facing:unit.mesh.rotation.y;
   const oldPos=camera.position.clone(),oldRotation=camera.quaternion.clone();
   let result;
   try{
    camera.position.set(pos.x+Math.sin(facing+.55)*distance,pos.y+2.5+distance*.035,pos.z+Math.cos(facing+.55)*distance);
    camera.lookAt(pos.x,pos.y+1.45,pos.z);camera.updateMatrixWorld(true);
    const t=performance.now();renderActiveMap();const cpuSubmitMs=performance.now()-t;
    result={png:renderer.domElement.toDataURL('image/png'),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,cpuSubmitMs,position:{x:pos.x,y:pos.y,z:pos.z},distance,actor:target};
   }finally{camera.position.copy(oldPos);camera.quaternion.copy(oldRotation);camera.updateMatrixWorld(true);}
   return result;
  },{target,distance});
  if(!sample)continue;
  const {png,...metrics}=sample;const name=target.team+'-'+target.type+'-'+target.id+'-'+distance+'m.png';
  writeFileSync(out+'/'+name,Buffer.from(png.split(',')[1],'base64'));report.frames.push({...metrics,file:name});
 }
 });
 report.performance=await p.evaluate(()=>window.krunkerPerformanceReport());
 assert.ok(report.frames.length>0);assert.deepEqual(report.errors,[]);
}catch(e){report.failure=e.stack||String(e);}
finally{writeFileSync(out+'/report.json',JSON.stringify(report,null,2));console.log('YT07_VISUAL',JSON.stringify({map,variant,frames:report.frames.length,failure:report.failure,errors:report.errors}));await browser.close();}
assert.ok(!report.failure,report.failure);
