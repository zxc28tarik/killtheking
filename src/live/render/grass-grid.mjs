        // OPT02: optimized grass placement in the unpinned GAME layer.
        // All original native gameplay modules and their pinned hashes remain intact.
        const OPT_GRASS_GRID=10, OPT_GRASS_SLOTS=100;
        const optGrassMod=(n,m)=>((n%m)+m)%m;
        function optGrassRandom(seed){
            let state=seed>>>0;
            return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;
                return state/4294967296;};
        }
        // r128 has no per-instance culling. Keep 25 small shared-geometry batches
        // and use conservative world-space boxes (including toroidal wrap seams).
export { OPT_GRASS_GRID, OPT_GRASS_SLOTS, optGrassMod, optGrassRandom }; // KTK_MODULE_ONLY
