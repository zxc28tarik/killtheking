import test from 'node:test';
import assert from 'node:assert/strict';
import {checkClock} from '../qa/time02_clock_evidence.mjs';
test('TIME02 reports distinguish wall time, simulated match time and hit-stop',()=>{
 const correct={matchClockSeconds:.2,activeWallSeconds:5,simulationSeconds:.18,catchupLostSeconds:4.8,hitStopLostSeconds:.02};
 assert.doesNotThrow(()=>checkClock(correct,.16));
 assert.throws(()=>checkClock({...correct,matchClockSeconds:5}));
 assert.throws(()=>checkClock({...correct,catchupLostSeconds:0}));
 assert.throws(()=>checkClock({...correct,simulationSeconds:NaN}));
 assert.throws(()=>checkClock(correct,0));
});
