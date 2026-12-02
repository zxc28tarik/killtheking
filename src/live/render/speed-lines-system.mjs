        function drawSpeedLines(deps,displaySpeed) {
            const {speedLinesCtx,speedLinesCanvas,now}=deps;
            if(deps.drawn) speedLinesCtx.clearRect(0,0,speedLinesCanvas.width,speedLinesCanvas.height);
            deps.drawn=displaySpeed>=130;
            if (!deps.drawn) return;

            const alpha = Math.min(0.45, (displaySpeed - 130) / 110);
            const cx = speedLinesCanvas.width / 2;
            const cy = speedLinesCanvas.height / 2;
            const maxR = Math.hypot(cx, cy);

            speedLinesCtx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
            speedLinesCtx.lineWidth = 2;

            const t = now() * 0.02;
            for (let i = 0; i < 28; i++) {
                const angle = (i / 28) * Math.PI * 2 + Math.sin(t + i) * 0.04;
                const innerR = maxR * (0.58 + (Math.sin(t * 2 + i * 3) * 0.08));
                speedLinesCtx.beginPath();
                speedLinesCtx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
                speedLinesCtx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
                speedLinesCtx.stroke();
            }
        }

export { drawSpeedLines }; // KTK_MODULE_ONLY
