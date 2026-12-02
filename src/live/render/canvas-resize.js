        const speedLinesCanvas = document.getElementById('speed-lines-canvas');
        const speedLinesCtx = speedLinesCanvas.getContext('2d');

        function resizeCanvases() {
            invalidateIdleScene();
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            const targetRatio=ktkQualityPixelRatio(gameSettings.quality,window.devicePixelRatio);
            if(Math.abs(renderer.getPixelRatio()-targetRatio)>.001)renderer.setPixelRatio(targetRatio);
            renderer.setSize(window.innerWidth, window.innerHeight);
            speedLinesCanvas.width = window.innerWidth;
            speedLinesCanvas.height = window.innerHeight;
        }
        window.addEventListener('resize', resizeCanvases);
        resizeCanvases();

