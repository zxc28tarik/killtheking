/* YT-01: per-round, bounded local diagnostics. Never drives simulation. */
const KTKRoundPerformance = (() => {
    const STALL_MS=500;
    function create(){return {ring:ArenaPerformance.create(),match:null,frames:0,frameMs:0,maxFrameMs:0,
        stalls:0,stallMs:0,wallSeconds:0,matchSeconds:0,simSeconds:0,catchupLostSeconds:0,hitStopLostSeconds:0,firstFrameMs:null};}
    function begin(state,match){
        Object.assign(state,create(),{match:{...match}});
    }
    function record(state,dt){
        if(!Number.isFinite(dt)||dt<=0)return false;
        const ms=dt*1000;
        if(!Number.isFinite(ms))return false;
        const ring=state.ring;
        // Preserve the existing sampler for normal intervals; its legacy 500ms
        // ceiling is bypassed only for genuine long intervals.
        if(!ArenaPerformance.record(ring,dt)){
            ring.frames[ring.index]=ms;
            ring.index=(ring.index+1)%ring.frames.length;
            ring.count=Math.min(ring.count+1,ring.frames.length);
        }
        state.frames++;state.frameMs+=ms;state.maxFrameMs=Math.max(state.maxFrameMs,ms);
        if(ms>STALL_MS){state.stalls++;state.stallMs+=ms;}
        return true;
    }
    function step(state,wall,sim,actual){
        state.wallSeconds+=wall;state.matchSeconds+=sim;state.simSeconds+=actual;
        state.catchupLostSeconds+=Math.max(0,wall-sim);
        state.hitStopLostSeconds+=Math.max(0,sim-actual);
    }
    function snapshot(state,renderer){
        return {...ArenaPerformance.snapshot(state.ring,renderer),
            match:state.match?{...state.match}:null,
            firstActiveRenderCompleteMs:state.firstFrameMs,
            sampleWindow:'last 1800 active frame intervals; includes stalls',
            matchFrameCount:state.frames,matchFrameSeconds:state.frameMs/1000,
            matchAverageFPS:state.frames?Math.round(10000*state.frames/state.frameMs)/10:null,
            maxFrameMs:state.frames?state.maxFrameMs:null,
            stallThresholdMs:STALL_MS,stallCount:state.stalls,stallTotalMs:state.stallMs,
            matchClockSeconds:state.matchSeconds,activeWallSeconds:state.wallSeconds,simulationSeconds:state.simSeconds,
            catchupLostSeconds:state.catchupLostSeconds,hitStopLostSeconds:state.hitStopLostSeconds};
    }
    return {create,begin,record,step,snapshot};
})();
        const performanceSamples = KTKRoundPerformance.create();
