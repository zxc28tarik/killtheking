import test from 'node:test';
import assert from 'node:assert/strict';
import {checkClock,checkObservation,requireComplete} from '../qa/time02_clock_evidence.mjs';
test('TIME02 reports distinguish wall time, simulated match time and hit-stop',()=>{
 const correct={matchClockSeconds:.2,activeWallSeconds:5,simulationSeconds:.18,catchupLostSeconds:4.8,hitStopLostSeconds:.02};
 assert.doesNotThrow(()=>checkClock(correct,.16));
 assert.throws(()=>checkClock({...correct,matchClockSeconds:5}));
 assert.throws(()=>checkClock({...correct,catchupLostSeconds:0}));
 assert.throws(()=>checkClock({...correct,simulationSeconds:NaN}));
 assert.throws(()=>checkClock(correct,0));
});

test('TIME closure never treats an observation as a natural result',()=>{
 const performance={matchClockSeconds:10,activeWallSeconds:200,simulationSeconds:10,catchupLostSeconds:190,hitStopLostSeconds:0};
 const raw={phase:'playing',remaining:110,performance,result:null};
 assert.equal(checkObservation(raw,120).completed,false);
 assert.throws(()=>checkObservation(raw,120,true));
 assert.throws(()=>checkObservation({...raw,remaining:0},120));
 assert.throws(()=>checkObservation({...raw,phase:'paused'},120));
 assert.throws(()=>checkObservation({...raw,result:{}},120));
 assert.equal(checkObservation({...raw,phase:'results',result:{winner:'blue'}},120).completed,true);
 assert.equal(requireComplete({KTK_BACKEND:'hardware'}),true);
 assert.equal(requireComplete({}),false);
 assert.equal(requireComplete({KTK_REQUIRE_COMPLETE:'1'}),true);
 assert.throws(()=>requireComplete({KTK_REQUIRE_COMPLETE:'yes'}));
});
