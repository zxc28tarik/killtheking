        function createHeraldicShieldTexture(primaryHex = '#881313', accentHex = '#d97706') {
            const c = document.createElement('canvas');
            c.width = 256; c.height = 256;
            const ctx = c.getContext('2d');

            // Quartered royal background with aged vignette
            ctx.fillStyle = primaryHex;
            ctx.fillRect(0, 0, 128, 128);
            ctx.fillRect(128, 128, 128, 128);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(128, 0, 128, 128);
            ctx.fillRect(0, 128, 128, 128);

            // Metallic gold cross & heraldic border
            const goldGrad = ctx.createLinearGradient(0, 0, 256, 256);
            goldGrad.addColorStop(0, '#fef08a');
            goldGrad.addColorStop(0.5, accentHex);
            goldGrad.addColorStop(1, '#78350f');

            ctx.strokeStyle = goldGrad;
            ctx.lineWidth = 18;
            ctx.strokeRect(9, 9, 238, 238);

            ctx.fillStyle = goldGrad;
            ctx.fillRect(112, 18, 32, 220);
            ctx.fillRect(18, 112, 220, 32);

            // Battle scratches & weathering
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.lineWidth = 2;
            for (let i = 0; i < 16; i++) {
                ctx.beginPath();
                const sx = 25 + Math.random() * 200;
                const sy = 25 + Math.random() * 200;
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx + (Math.random() - 0.5) * 45, sy + (Math.random() - 0.5) * 45);
                ctx.stroke();
            }

            const tex = new THREE.CanvasTexture(c);
            tex.anisotropy = 4;
            return tex;
        }

