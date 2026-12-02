        function createArmorPlateTexture() {
            const c = document.createElement('canvas');
            const b = document.createElement('canvas');
            c.width = 256; c.height = 256;
            b.width = 256; b.height = 256;
            const ctx = c.getContext('2d');
            const bctx = b.getContext('2d');

            // Brushed forged steel gradient
            const grad = ctx.createLinearGradient(0, 0, 256, 0);
            grad.addColorStop(0, '#9ca3af');
            grad.addColorStop(0.25, '#e5e7eb');
            grad.addColorStop(0.5, '#f9fafb');
            grad.addColorStop(0.75, '#d1d5db');
            grad.addColorStop(1, '#9ca3af');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 256, 256);

            bctx.fillStyle = '#808080';
            bctx.fillRect(0, 0, 256, 256);

            // Fine brushed metal grain & battle micro-scratches
            for (let i = 0; i < 350; i++) {
                const y = Math.random() * 256;
                ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
                ctx.fillRect(0, y, 256, 1);
                bctx.fillStyle = i % 2 === 0 ? '#969696' : '#6e6e6e';
                bctx.fillRect(0, y, 256, 1);
            }

            // Gothic fluted armor ridges (kabartma oluklar)
            [64, 128, 192].forEach(rx => {
                ctx.fillStyle = 'rgba(17, 24, 39, 0.32)';
                ctx.fillRect(rx - 3, 18, 6, 220);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
                ctx.fillRect(rx + 3, 18, 3, 220);
                bctx.fillStyle = '#ffffff';
                bctx.fillRect(rx - 4, 18, 8, 220);
            });

            // Engraved brass/gold border & rivets
            ctx.fillStyle = '#d97706';
            ctx.fillRect(0, 0, 256, 14);
            ctx.fillRect(0, 242, 256, 14);
            bctx.fillStyle = '#ffffff';
            bctx.fillRect(0, 0, 256, 14);
            bctx.fillRect(0, 242, 256, 14);

            for (let x = 20; x < 256; x += 36) {
                ctx.fillStyle = '#fef08a';
                ctx.beginPath();
                ctx.arc(x, 7, 3.5, 0, Math.PI * 2);
                ctx.arc(x, 249, 3.5, 0, Math.PI * 2);
                ctx.fill();
            }

            const map = new THREE.CanvasTexture(c);
            const bumpMap = new THREE.CanvasTexture(b);
            map.anisotropy = 4;
            return { map, bumpMap };
        }

