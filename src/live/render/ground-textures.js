        function createCourtyardGroundTextures() {
            const c = document.createElement('canvas');
            const b = document.createElement('canvas');
            c.width = 256; c.height = 256;
            b.width = 256; b.height = 256;
            const ctx = c.getContext('2d');
            const bctx = b.getContext('2d');

            // Warm packed earth base
            ctx.fillStyle = '#7d5a38';
            ctx.fillRect(0, 0, 256, 256);
            bctx.fillStyle = '#606060';
            bctx.fillRect(0, 0, 256, 256);

            // Cobblestone pavers & dirt patches
            const grid = 8;
            const cell = 256 / grid;
            for (let gx = 0; gx < grid; gx++) {
                for (let gy = 0; gy < grid; gy++) {
                    const x = gx * cell;
                    const y = gy * cell;
                    if ((gx + gy) % 3 !== 0) {
                        const s = 105 + Math.floor(Math.random() * 25);
                        ctx.fillStyle = `rgb(${s}, ${s - 6}, ${s - 14})`;
                        ctx.fillRect(x + 3, y + 3, cell - 6, cell - 6);
                        ctx.fillStyle = 'rgba(255,255,255,0.1)';
                        ctx.fillRect(x + 3, y + 3, cell - 6, 3);
                        bctx.fillStyle = '#d4d4d4';
                        bctx.fillRect(x + 3, y + 3, cell - 6, cell - 6);
                    } else {
                        ctx.fillStyle = '#6e4e2e';
                        ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
                        bctx.fillStyle = '#888888';
                        bctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
                    }
                }
            }

            // Fine grit & pebbles
            for (let i = 0; i < 180; i++) {
                ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,235,200,0.12)';
                const px = Math.random() * 250;
                const py = Math.random() * 250;
                ctx.fillRect(px, py, 4, 4);
                bctx.fillStyle = i % 2 === 0 ? '#333' : '#fff';
                bctx.fillRect(px, py, 4, 4);
            }

            const map = new THREE.CanvasTexture(c);
            const bumpMap = new THREE.CanvasTexture(b);
            map.magFilter = THREE.NearestFilter;
            map.wrapS = map.wrapT = THREE.RepeatWrapping;
            bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
            map.repeat.set(20, 20);
            bumpMap.repeat.set(20, 20);
            return { map, bumpMap };
        }

