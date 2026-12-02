        function resizeGameCanvases(deps) {
            const {camera,renderer,speedLinesCanvas,viewport,gameSettings,ktkQualityPixelRatio,invalidateIdleScene}=deps;
            invalidateIdleScene();
            camera.aspect = viewport.innerWidth / viewport.innerHeight;
            camera.updateProjectionMatrix();
            const targetRatio=ktkQualityPixelRatio(gameSettings.quality,viewport.devicePixelRatio);
            if(Math.abs(renderer.getPixelRatio()-targetRatio)>.001)renderer.setPixelRatio(targetRatio);
            renderer.setSize(viewport.innerWidth, viewport.innerHeight);
            speedLinesCanvas.width = viewport.innerWidth;
            speedLinesCanvas.height = viewport.innerHeight;
        }

export { resizeGameCanvases }; // KTK_MODULE_ONLY
