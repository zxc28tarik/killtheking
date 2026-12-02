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

