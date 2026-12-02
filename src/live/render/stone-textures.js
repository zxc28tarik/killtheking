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

