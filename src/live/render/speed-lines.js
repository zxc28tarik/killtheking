        let speedLinesDrawn=false;
        const speedLinesDependencies={speedLinesCtx,speedLinesCanvas,now:()=>performance.now(),
            get drawn(){return speedLinesDrawn;},set drawn(value){speedLinesDrawn=value;}};
        function renderSpeedLines(displaySpeed) {
            return drawSpeedLines(speedLinesDependencies,displaySpeed);
        }

