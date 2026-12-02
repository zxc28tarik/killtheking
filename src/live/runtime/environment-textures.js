        // ============================================================================
        // 3. HIGH-DETAIL PROCEDURAL PBR TEXTURES & BUMP MAPS (v3.0 HD)
        // ============================================================================
        function createStoneBrickTextures() {
            const c = document.createElement('canvas');
            const b = document.createElement('canvas');
            c.width = 256; c.height = 256;
            b.width = 256; b.height = 256;
            const ctx = c.getContext('2d');
            const bctx = b.getContext('2d');

            // Dark mortar base
            ctx.fillStyle = '#2d3138';
            ctx.fillRect(0, 0, 256, 256);
            bctx.fillStyle = '#151515';
            bctx.fillRect(0, 0, 256, 256);

            const rows = 8, cols = 4;
            const bh = 256 / rows, bw = 256 / cols;

            for (let r = 0; r < rows; r++) {
                const offset = (r % 2) * (bw / 2);
                for (let col = -1; col <= cols; col++) {
                    const x = col * bw + offset;
                    const y = r * bh;
                    const baseTone = 92 + Math.floor(Math.random() * 28);
                    const warmShift = Math.floor(Math.random() * 10);
                    ctx.fillStyle = `rgb(${baseTone + warmShift}, ${baseTone + 4}, ${baseTone + 8})`;
                    ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);

                    // Highlight top/left bevel for crisp stone depth
                    ctx.fillStyle = `rgba(255, 255, 255, 0.14)`;
                    ctx.fillRect(x + 3, y + 3, bw - 6, 3);
                    ctx.fillRect(x + 3, y + 3, 3, bh - 6);

                    // Shadow bottom/right bevel
                    ctx.fillStyle = `rgba(0, 0, 0, 0.25)`;
                    ctx.fillRect(x + 3, y + bh - 6, bw - 6, 3);
                    ctx.fillRect(x + bw - 6, y + 3, 3, bh - 6);

                    // Bump map stone elevation
                    const bVal = 185 + Math.floor(Math.random() * 55);
                    bctx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
                    bctx.fillRect(x + 4, y + 4, bw - 8, bh - 8);

                    // Micro-cracks & stone grain
                    for (let n = 0; n < 18; n++) {
                        const nx = x + 5 + Math.random() * (bw - 12);
                        const ny = y + 5 + Math.random() * (bh - 12);
                        ctx.fillStyle = n % 2 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)';
                        ctx.fillRect(nx, ny, 3, 3);
                        bctx.fillStyle = n % 2 === 0 ? '#777' : '#fff';
                        bctx.fillRect(nx, ny, 3, 3);
                    }
                }
            }

            const map = new THREE.CanvasTexture(c);
            const bumpMap = new THREE.CanvasTexture(b);
            map.wrapS = map.wrapT = THREE.RepeatWrapping;
            bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
            map.magFilter = THREE.NearestFilter;
            return { map, bumpMap };
        }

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

        function createRoofTileTexture() {
            const c = document.createElement('canvas');
            c.width = 128; c.height = 128;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#7f291e';
            ctx.fillRect(0, 0, 128, 128);
            for (let r = 0; r < 8; r++) {
                ctx.fillStyle = r % 2 === 0 ? '#913124' : '#6e2117';
                ctx.fillRect(0, r * 16, 128, 13);
                ctx.fillStyle = '#47130c';
                ctx.fillRect(0, r * 16 + 13, 128, 3);
            }
            const tex = new THREE.CanvasTexture(c);
            tex.magFilter = THREE.NearestFilter;
            tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(4, 4);
            return tex;
        }

