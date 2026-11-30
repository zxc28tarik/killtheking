// Verify actual measured time, not a synthesized result.
export function checkClock(report,armyElapsed=null){
 const {matchClockSeconds:m,activeWallSeconds:w,simulationSeconds:s,catchupLostSeconds:c,hitStopLostSeconds:h}=report;
 for(const n of [m,w,s,c,h])if(!Number.isFinite(n)||n<0)throw Error('invalid time telemetry');
 const near=(a,b,limit=1e-6)=>{if(Math.abs(a-b)>limit)throw Error('clock identity: '+a+' vs '+b);};
 near(w,m+c);near(m,s+h);
 if(armyElapsed!==null)near(armyElapsed,s,.081);
}

 // Software-WebGL observation is not a natural-match acceptance.
export function requireComplete(env){
 if(env.KTK_REQUIRE_COMPLETE!==undefined){
  if(!['0','1'].includes(env.KTK_REQUIRE_COMPLETE))throw Error('KTK_REQUIRE_COMPLETE must be 0 or 1');
  return env.KTK_REQUIRE_COMPLETE==='1';
 }
 return env.KTK_BACKEND==='hardware';
}
export function checkObservation(raw,duration,strict=false){
 checkClock(raw.performance);
 const {matchClockSeconds:clock}=raw.performance;
 if(!Number.isFinite(raw.remaining)||raw.remaining<0||raw.remaining>duration)throw Error('invalid remaining time');
 if(Math.abs(duration-raw.remaining-clock)>1e-5)throw Error('remaining time disagrees with match clock');
 if(clock<=0)throw Error('no match progress');
 if(raw.phase==='results'&&raw.result)return {completed:true,status:'natural-result',matchSeconds:clock,remaining:raw.remaining};
 if(raw.phase!=='playing'||raw.result||raw.remaining<=0)throw Error('unexpected incomplete match state');
 if(strict)throw Error('natural match not completed within observation window');
 return {completed:false,status:'wall-window-ended',matchSeconds:clock,remaining:raw.remaining};
}
