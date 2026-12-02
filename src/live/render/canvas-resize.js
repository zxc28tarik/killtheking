        const speedLinesCanvas = document.getElementById('speed-lines-canvas');
        const speedLinesCtx = speedLinesCanvas.getContext('2d');

        function resizeCanvases() {
            return resizeGameCanvases({camera,renderer,speedLinesCanvas,viewport:window,gameSettings,
                ktkQualityPixelRatio,invalidateIdleScene});
        }
        window.addEventListener('resize', resizeCanvases);
        resizeCanvases();

