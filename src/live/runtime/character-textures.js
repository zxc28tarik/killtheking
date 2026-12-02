        // ============================================================================
        // 3B. PROCEDURAL CHARACTER TEXTURES (Faces, Heraldry, Chainmail & Armor)
        // ============================================================================
        function createCharacterFaceTexture(role) {
            const c = document.createElement('canvas');
            c.width = 256; c.height = 256;
            const ctx = c.getContext('2d');

            // Realistic skin tone gradient with facial contour shading
            const skinGrad = ctx.createRadialGradient(128, 120, 20, 128, 128, 140);
            skinGrad.addColorStop(0, '#eac096');
            skinGrad.addColorStop(0.65, '#d89e6c');
            skinGrad.addColorStop(1, '#b37745');
            ctx.fillStyle = skinGrad;
            ctx.fillRect(0, 0, 256, 256);

            // Cheekbone & eye-socket ambient occlusion
            ctx.fillStyle = 'rgba(70, 35, 15, 0.28)';
            ctx.beginPath();
            ctx.ellipse(78, 102, 28, 16, 0, 0, Math.PI * 2);
            ctx.ellipse(178, 102, 28, 16, 0, 0, Math.PI * 2);
            ctx.fill();

            // Realistic Eyes (Sclera, iris ring, pupil, specular catchlight)
            [[78, 102], [178, 102]].forEach(([ex, ey]) => {
                ctx.fillStyle = '#f8fafc';
                ctx.beginPath();
                ctx.ellipse(ex, ey, 20, 10, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = role === 'knight' ? '#1e40af' : role === 'archer' ? '#15803d' : '#3e2723';
                ctx.beginPath();
                ctx.arc(ex, ey, 9, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#090d16';
                ctx.beginPath();
                ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(ex - 3, ey - 3, 2.2, 0, Math.PI * 2);
                ctx.fill();
            });

            // Furrowed eyebrows
            ctx.strokeStyle = '#26170c';
            ctx.lineWidth = 10;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(50, 84); ctx.quadraticCurveTo(78, 76, 104, 88);
            ctx.moveTo(206, 84); ctx.quadraticCurveTo(178, 76, 152, 88);
            ctx.stroke();

            // Battle scar across cheek
            if (role === 'pikeman' || role === 'knight') {
                ctx.strokeStyle = 'rgba(136, 19, 55, 0.65)';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(168, 62); ctx.lineTo(186, 148);
                ctx.stroke();
            }

            // Stubble shading on jaw
            ctx.fillStyle = 'rgba(40, 26, 16, 0.22)';
            ctx.fillRect(36, 155, 184, 90);

            // Lips
            ctx.fillStyle = '#8c4a32';
            ctx.fillRect(98, 178, 60, 9);

            const tex = new THREE.CanvasTexture(c);
            tex.anisotropy = 4;
            return tex;
        }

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

        function createWalnutWoodTexture() {
            const c = document.createElement('canvas');
            const b = document.createElement('canvas');
            c.width = 256; c.height = 256;
            b.width = 256; b.height = 256;
            const ctx = c.getContext('2d');
            const bctx = b.getContext('2d');

            const grad = ctx.createLinearGradient(0, 0, 0, 256);
            grad.addColorStop(0, '#4a2511');
            grad.addColorStop(0.5, '#5c2f16');
            grad.addColorStop(1, '#3b1d0c');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 256, 256);

            bctx.fillStyle = '#808080';
            bctx.fillRect(0, 0, 256, 256);

            // Realistic walnut wood fibers
            for (let i = 0; i < 240; i++) {
                ctx.fillStyle = i % 3 === 0 ? 'rgba(20, 8, 2, 0.28)' : 'rgba(120, 65, 30, 0.16)';
                const y = Math.random() * 256;
                ctx.fillRect(0, y, 256, 1 + Math.random() * 2);
                bctx.fillStyle = i % 3 === 0 ? '#606060' : '#989898';
                bctx.fillRect(0, y, 256, 2);
            }

            const map = new THREE.CanvasTexture(c);
            const bumpMap = new THREE.CanvasTexture(b);
            map.anisotropy = 4;
            return { map, bumpMap };
        }

        const charFaceTextures = {
            knight: createCharacterFaceTexture('knight'),
            pikeman: createCharacterFaceTexture('pikeman'),
            archer: createCharacterFaceTexture('archer'),
            musket: createCharacterFaceTexture('musket')
        };
        const heraldicShieldTex = createHeraldicShieldTexture('#881313', '#f59e0b');
        const blueHeraldicTex = createHeraldicShieldTexture('#1e3a8a', '#f59e0b');
        const chainmailTex = createChainmailTexture();
        const armorPlateBundle = createArmorPlateTexture();
        const walnutTexBundle = createWalnutWoodTexture();

