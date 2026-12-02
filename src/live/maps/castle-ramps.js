        function createRamp(cx, startY, endY, w, d, dir) {
            const steps = 10;
            for (let i = 0; i < steps; i++) {
                const t = (i + 1) / steps;
                const h = startY + (endY - startY) * t;
                if (dir === 'N') {
                    const sz = d / steps;
                    const z = (cx < 0 ? 3 : -4) + (d / 2) - (i + 0.5) * sz;
                    addBox(cx, h / 2, z, w, h, sz, woodMat, false);
                } else if (dir === 'S') {
                    const sz = d / steps;
                    const z = -7 - (d / 2) + (i + 0.5) * sz;
                    addBox(cx, h / 2, z, w, h, sz, woodMat, false);
                } else if (dir === 'NN') {
                    const sz = d / steps;
                    const z = -25 - (i + 0.5) * sz;
                    const northHeight = Math.min(endY, h * steps / 9);
                    addBox(cx, northHeight / 2, z, w, northHeight, sz, woodMat, false);
                } else if (dir === 'W') {
                    const sx = w / steps;
                    const x = cx + (w / 2) - (i + 0.5) * sx;
                    addBox(x, h / 2, endY > 0 ? 36.5 : 0, sx, h, d, woodMat, false);
                }
            }
            if (dir === 'N') {
                ramps.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: 3 - d / 2, maxZ: 3 + d / 2, startY, endY, dir: 'N' });
            } else if (dir === 'S') {
                ramps.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: -7 - d / 2, maxZ: -7 + d / 2, startY, endY, dir: 'S' });
            } else if (dir === 'NN') {
                ramps.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: -40, maxZ: -25, startY, endY, dir: 'NN' });
            } else if (dir === 'W') {
                ramps.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: 36.5 - d / 2, maxZ: 36.5 + d / 2, startY, endY, dir: 'W' });
            }
        }

        // Keep both arenas as independent, toggleable scene/object batches.
        // Swapping a map changes *real* collision, raycast and AI navigation arrays;
        // merely hiding castle meshes would leave invisible walls behind.
        // OPT-AR2/KU2: only original, non-colliding static decoration.
