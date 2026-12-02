        function shouldRenderScene(state,playing,hidden){
            if(hidden){state.dirty=true;state.wasPlaying=false;state.skipped++;return false;}
            const needed=playing||state.dirty||state.wasPlaying;
            state.wasPlaying=playing;
            if(!needed)state.skipped++;
            return needed;
        }
        function acknowledgeSceneRender(state){state.dirty=false;state.rendered++;}
export { shouldRenderScene, acknowledgeSceneRender }; // KTK_MODULE_ONLY
