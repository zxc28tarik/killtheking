// Verify actual measured time, not a synthesized result.
export function checkClock(report,armyElapsed=null){
 const {matchClockSeconds:m,activeWallSeconds:w,simulationSeconds:s,catchupLostSeconds:c,hitStopLostSeconds:h}=report;
 for(const n of [m,w,s,c,h])if(!Number.isFinite(n)||n<0)throw Error('invalid time telemetry');
 const near=(a,b,limit=1e-6)=>{if(Math.abs(a-b)>limit)throw Error('clock identity: '+a+' vs '+b);};
 near(w,m+c);near(m,s+h);
 if(armyElapsed!==null)near(armyElapsed,s,.081);
}
