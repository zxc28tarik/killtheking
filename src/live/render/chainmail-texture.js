        function createChainmailTexture() {
            const c = document.createElement('canvas');
            c.width = 128; c.height = 128;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#1f242d';
            ctx.fillRect(0, 0, 128, 128);
            for (let y = 0; y < 128; y += 8) {
                for (let x = 0; x < 128; x += 8) {
                    const ox = (y % 16 === 0) ? 0 : 4;
                    ctx.strokeStyle = '#9ca3af';
                    ctx.lineWidth = 2.2;
                    ctx.beginPath();
                    ctx.arc(x + ox, y, 3.6, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.strokeStyle = '#e5e7eb';
                    ctx.lineWidth = 1.0;
                    ctx.beginPath();
                    ctx.arc(x + ox - 0.5, y - 0.5, 3.2, -0.8, 0.8);
                    ctx.stroke();
                }
            }
            const tex = new THREE.CanvasTexture(c);
            tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(2, 2);
            return tex;
        }

