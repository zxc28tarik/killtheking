        function runActiveFrame(rawDt,remaining,isPlaying,advance){
            if(!Number.isFinite(rawDt)||rawDt<=0||!Number.isFinite(remaining)||remaining<=0)return;
            const simulated=Math.min(rawDt,remaining,.20);
            const wall=simulated===remaining&&rawDt<=.20?simulated:rawDt;
            const steps=Math.max(1,Math.ceil(simulated/.05-1e-9));
            for(let i=0;i<steps&&isPlaying();i++){
                const sim=i===steps-1?simulated-(simulated/steps)*i:simulated/steps;
                const wallShare=i===steps-1?wall-(wall/steps)*i:wall/steps;
                advance(sim,sim,wallShare);
            }
        }
        // OPT-04 ME3: render-only visibility compaction for the open battlefield.
        // Stable soldier slots/matrices are restored before the next simulation
        // step; no model, animation, collision, AI or soldier count is changed.
        // Siege is deliberately excluded until elevated actor bounds are audited.
export { runActiveFrame }; // KTK_MODULE_ONLY
