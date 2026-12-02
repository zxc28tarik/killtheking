        let fpsFrames = 0;
        let fpsTimer = 0;
        let radarRefreshElapsed = 1 / 30;
        const frameUiQueue=createFrameUiQueue();
        window.ktkFrameUiStatus=()=>frameUiQueue.status();
