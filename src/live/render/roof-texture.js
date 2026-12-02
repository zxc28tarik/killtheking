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

