        function createWoodCrateTextures() {
            const c = document.createElement('canvas');
            const b = document.createElement('canvas');
            c.width = 128; c.height = 128;
            b.width = 128; b.height = 128;
            const ctx = c.getContext('2d');
            const bctx = b.getContext('2d');

            ctx.fillStyle = '#7c4722';
            ctx.fillRect(0, 0, 128, 128);
            bctx.fillStyle = '#999999';
            bctx.fillRect(0, 0, 128, 128);

            // Wood planks & grain
            for (let i = 0; i < 4; i++) {
                const py = i * 32;
                ctx.fillStyle = i % 2 === 0 ? '#854d27' : '#73411f';
                ctx.fillRect(0, py, 128, 30);
                ctx.fillStyle = '#3d200d';
                ctx.fillRect(0, py + 30, 128, 2);
                bctx.fillStyle = '#222222';
                bctx.fillRect(0, py + 30, 128, 2);

                for (let g = 0; g < 10; g++) {
                    ctx.fillStyle = 'rgba(45, 20, 5, 0.22)';
                    ctx.fillRect(Math.random() * 110, py + Math.random() * 26, 18, 2);
                }
            }

            // Heavy outer frame + diagonal brace
            ctx.strokeStyle = '#542d12';
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.moveTo(10, 10); ctx.lineTo(118, 118);
            ctx.stroke();

            ctx.fillStyle = '#4a2810';
            ctx.fillRect(0, 0, 128, 12);
            ctx.fillRect(0, 116, 128, 12);
            ctx.fillRect(0, 0, 12, 128);
            ctx.fillRect(116, 0, 12, 128);

            bctx.fillStyle = '#eeeeee';
            bctx.fillRect(0, 0, 128, 12);
            bctx.fillRect(0, 116, 128, 12);
            bctx.fillRect(0, 0, 12, 128);
            bctx.fillRect(116, 0, 12, 128);

            // Iron corner brackets & golden rivets
            const corners = [[0, 0], [104, 0], [0, 104], [104, 104]];
            corners.forEach(([cx, cy]) => {
                ctx.fillStyle = '#27272a';
                ctx.fillRect(cx, cy, 24, 24);
                ctx.fillStyle = '#f59e0b';
                ctx.fillRect(cx + 6, cy + 6, 4, 4);
                ctx.fillRect(cx + 14, cy + 14, 4, 4);
            });

            const map = new THREE.CanvasTexture(c);
            const bumpMap = new THREE.CanvasTexture(b);
            map.magFilter = THREE.NearestFilter;
            return { map, bumpMap };
        }

