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

