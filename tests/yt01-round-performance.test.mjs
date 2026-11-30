import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const ctx={};
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
runInNewContext(scripts.find(s=>s.includes('root.ArenaPerformance=api;')),ctx);
const start=html.indexOf('const KTKRoundPerformance ='),end=html.indexOf('        const performanceSamples =',start);
const p=runInNewContext(html.slice(start,end)+'\nKTKRoundPerformance;',ctx);
test('YT01 retains severe frame stalls and whole-round totals beyond the ring',()=>{
 const s=p.create();p.begin(s,{map:'meadow'});
 p.record(s,.016);p.record(s,3);p.record(s,.016);
 let r=p.snapshot(s);assert.equal(r.sampleCount,3);assert.equal(r.stallCount,1);assert.equal(r.maxFrameMs,3000);assert.equal(r.onePercentLowFPS,.3);
 for(let i=0;i<1900;i++)p.record(s,.02);
 r=p.snapshot(s);assert.equal(r.sampleCount,1800);assert.equal(r.matchFrameCount,1903);assert.equal(r.stallCount,1);
});
test('YT01 separates simulated time, catch-up loss and hit-stop and resets per round',()=>{
 const s=p.create();p.begin(s,{map:'arena'});p.step(s,3,.2,.15);
 let r=p.snapshot(s);assert.equal(r.matchClockSeconds,.2);assert.equal(r.activeWallSeconds,3);assert.equal(r.simulationSeconds,.15);
 assert.ok(Math.abs(r.catchupLostSeconds-2.8)<1e-9);assert.ok(Math.abs(r.hitStopLostSeconds-.05)<1e-9);
 p.begin(s,{map:'castle'});r=p.snapshot(s);assert.equal(r.match.map,'castle');assert.equal(r.matchClockSeconds,0);assert.equal(r.matchFrameCount,0);
 assert.equal(p.record(s,NaN),false);assert.equal(p.record(s,0),false);assert.equal(p.record(s,-1),false);
});
test('YT01 uses actual round/frame paths and preserves canonical HTML parity',()=>{
 assert.match(html,/KTKRoundPerformance\.begin\(performanceSamples,/);
 assert.match(html,/KTKRoundPerformance\.record\(performanceSamples,rawDt\)/);
 assert.match(html,/KTKRoundPerformance\.step\(performanceSamples,wall,sim,sim-hold\*\.84\)/);
 assert.match(html,/updateGame\(sim-hold\*\.84,clock\)/);
 assert.equal(html,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});

test('YT01B actual quality scaling differs on standard screens, high unchanged',()=>{
 const settings={};runInNewContext(scripts.find(s=>s.includes('root.ArenaSettings=api;')),settings);
 const a=html.indexOf('function ktkQualityPixelRatio('),b=html.indexOf('        // ============================================================================',a);
 const f=runInNewContext(html.slice(a,b)+'\nktkQualityPixelRatio;',settings);
 for(const dpr of [1,1.25,2,3]){
  assert.ok(f('low',dpr)<f('medium',dpr));assert.ok(f('medium',dpr)<f('high',dpr));
  assert.equal(f('high',dpr),settings.ArenaSettings.pixelRatio('high',dpr));
 }
 assert.match(html,/nativeSiegeMode\?'siege':meadowBattleMode\?'meadow':arenaMap==='castle'\?'arena'/);
 assert.match(html,/currentRender:\{quality:gameSettings\.quality,pixelRatio:renderer\.getPixelRatio\(\)/);
 assert.match(html,/if\(playing&&performanceSamples\.firstFrameMs===null\)/);
 const state=p.create();state.firstFrameMs=50;p.begin(state,{map:'arena'});
 assert.equal(p.snapshot(state).firstActiveRenderCompleteMs,null);
});

// TIME01: exercise actual frame splitter and measurement with the new clock policy.
test('YT01C actual frame splitter accounts for normal, stalled, hit-stop and final partial frames',()=>{
 const a=html.indexOf('function runActiveFrame('),b=html.indexOf('        // OPT-04 ME3:',a);
 assert.ok(a>=0&&b>a);
 const frame=runInNewContext(html.slice(a,b)+'\nrunActiveFrame;',{});
 const s=p.create();p.begin(s,{map:'siege'});
 let remaining=1.4,hold=.025,steps=0;
 for(const dt of [.016,.016,.6,.1,2]){
  p.record(s,dt);
  frame(dt,remaining,()=>remaining>1e-9,(sim,clock,wall)=>{
   const stop=Math.min(Math.max(0,hold),sim);hold=Math.max(0,hold-clock);
   p.step(s,wall,sim,sim-stop*.84);remaining-=clock;steps++;
  });
 }
 const r=p.snapshot(s),near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y);
 near(remaining,.868);near(r.matchClockSeconds,.532);near(r.activeWallSeconds,2.732);
 near(r.catchupLostSeconds,2.2);near(r.hitStopLostSeconds,.021);
 near(r.simulationSeconds,.511);near(r.simulationSeconds+r.hitStopLostSeconds,r.matchClockSeconds);
 near(r.matchClockSeconds+r.catchupLostSeconds,r.activeWallSeconds);
 assert.equal(r.stallCount,2);assert.equal(steps,12);
 frame(5,.07,()=>true,(sim,clock)=>near(sim,clock));
});
