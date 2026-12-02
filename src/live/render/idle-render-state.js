        // ============================================================================
        // 4. THREE.JS HD RENDERER, SKY DOME, CLOUDS, TORCHES & CASTLE ARENA
        // ============================================================================
        const idleSceneState={dirty:true,rendered:0,skipped:0,wasPlaying:false};
        function invalidateIdleScene(){idleSceneState.dirty=true;}
        function shouldRenderScene(state,playing,hidden){
            if(hidden){state.dirty=true;state.wasPlaying=false;state.skipped++;return false;}
            const needed=playing||state.dirty||state.wasPlaying;
            state.wasPlaying=playing;
            if(!needed)state.skipped++;
            return needed;
        }
        function acknowledgeSceneRender(state){state.dirty=false;state.rendered++;}
        window.ktkIdleRenderStatus=()=>({...idleSceneState});
