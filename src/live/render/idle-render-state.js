        // ============================================================================
        // 4. THREE.JS HD RENDERER, SKY DOME, CLOUDS, TORCHES & CASTLE ARENA
        // ============================================================================
        const idleSceneState={dirty:true,rendered:0,skipped:0,wasPlaying:false};
        function invalidateIdleScene(){idleSceneState.dirty=true;}
        window.ktkIdleRenderStatus=()=>({...idleSceneState});
