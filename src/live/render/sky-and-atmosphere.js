        // Procedural Sky Dome, Glowing Sun Orb & Drifting Voxel Clouds
        let meadowLightActive=false;
        let skyDomeMesh = null;
        let sunDiscMesh = null;
        let sunHaloMesh = null;
        const skyClouds = [];
        let currentAtmosphereIdx = 0;
        let activeArenaFogMultiplier = 1;

        const ATMOSPHERES = [
            {
                name: '🌅 GÜN BATIMI [H]',
                topCol: '#1e2952', midCol: '#c2593f', botCol: '#f59e0b',
                fogCol: 0xc86d45, fogDensity: 0.0045,
                sunCol: 0xffb76b, sunIntensity: 1.32, sunPos: [58, 46, 48],
                hemiSky: 0xffd8a8, hemiGround: 0x3b281e, hemiIntensity: 0.68,
                exposure: 1.15
            },
            {
                name: '☀️ ÖĞLE GÜNEŞİ [H]',
                topCol: '#1d4ed8', midCol: '#38bdf8', botCol: '#bae6fd',
                fogCol: 0x7dd3fc, fogDensity: 0.0038,
                sunCol: 0xfffbeb, sunIntensity: 1.35, sunPos: [40, 88, 30],
                hemiSky: 0xe0f2fe, hemiGround: 0x4b5563, hemiIntensity: 0.78,
                exposure: 1.12
            },
            {
                name: '🌙 GECE KUŞATMASI [H]',
                topCol: '#030712', midCol: '#0f172a', botCol: '#1e1b4b',
                fogCol: 0x0f172a, fogDensity: 0.0062,
                sunCol: 0x818cf8, sunIntensity: 0.55, sunPos: [-45, 72, -40],
                hemiSky: 0x312e81, hemiGround: 0x111827, hemiIntensity: 0.45,
                exposure: 1.05
            }
        ];

        function createSkyGradientTexture(topC, midC, botC) {
            const c = document.createElement('canvas');
            c.width = 32; c.height = 256;
            const ctx = c.getContext('2d');
            const grad = ctx.createLinearGradient(0, 0, 0, 256);
            grad.addColorStop(0.0, topC);
            grad.addColorStop(0.55, midC);
            grad.addColorStop(1.0, botC);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 32, 256);
            const texture=new THREE.CanvasTexture(c);
            (texture.userData||(texture.userData={})).ktkGradientKey=JSON.stringify([topC,midC,botC]);
            return texture;
        }
        function refreshSkyGradient(mesh,create,top,mid,bottom){
            const previous=mesh.material.map,key=JSON.stringify([top,mid,bottom]);
            if(previous?.userData?.ktkGradientKey===key)return false;
            const next=create(top,mid,bottom);
            (next.userData||(next.userData={})).ktkGradientKey=key;
            mesh.material.map=next;
            mesh.material.needsUpdate=true;
            if(previous&&previous!==next)previous.dispose();
            return true;
        }

        function buildSkyAndClouds() {
            const skyGeo = new THREE.SphereGeometry(240, 24, 16);
            const skyMat = new THREE.MeshBasicMaterial({
                map: createSkyGradientTexture(ATMOSPHERES[0].topCol, ATMOSPHERES[0].midCol, ATMOSPHERES[0].botCol),
                side: THREE.BackSide,
                fog: false
            });
            skyDomeMesh = new THREE.Mesh(skyGeo, skyMat);
            scene.add(skyDomeMesh);

            // Glowing Sun / Moon Orb in Sky
            sunDiscMesh = new THREE.Mesh(
                new THREE.SphereGeometry(11, 16, 16),
                new THREE.MeshBasicMaterial({ color: 0xffedd5, fog: false })
            );
            sunHaloMesh = new THREE.Mesh(
                new THREE.SphereGeometry(19, 16, 16),
                new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.28, fog: false })
            );
            scene.add(sunDiscMesh, sunHaloMesh);

            // 18 Drifting Low-Poly Voxel Clouds
            const cloudMat = new THREE.MeshLambertMaterial({ color: 0xfff7ed, transparent: true, opacity: 0.85 });
            for (let i = 0; i < 18; i++) {
                const cg = new THREE.Group();
                const blocks = 3 + Math.floor(Math.random() * 3);
                for (let b = 0; b < blocks; b++) {
                    const cw = 8 + Math.random() * 10;
                    const ch = 2.5 + Math.random() * 2.5;
                    const cd = 6 + Math.random() * 8;
                    const part = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), cloudMat);
                    part.position.set((b - 1) * 5.5, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 3);
                    cg.add(part);
                }
                cg.position.set((Math.random() - 0.5) * 240, 46 + Math.random() * 24, (Math.random() - 0.5) * 240);
                scene.add(cg);
                skyClouds.push({ mesh: cg, speed: 1.2 + Math.random() * 1.8 });
            }
        }

        const setAtmosphere = window.setAtmosphere = function(idx) {
            invalidateIdleScene();
            currentAtmosphereIdx = idx % ATMOSPHERES.length;
            const atmo = ATMOSPHERES[currentAtmosphereIdx];

            if (skyDomeMesh&&!meadowLightActive) {
                refreshSkyGradient(skyDomeMesh,createSkyGradientTexture,atmo.topCol,atmo.midCol,atmo.botCol);
            }
            scene.fog.color.setHex(atmo.fogCol);
            scene.fog.density = atmo.fogDensity * activeArenaFogMultiplier;

            sunLight.color.setHex(atmo.sunCol);
            sunLight.intensity = atmo.sunIntensity;
            sunLight.position.set(...atmo.sunPos);

            if (sunDiscMesh && sunHaloMesh) {
                const sp = new THREE.Vector3(...atmo.sunPos).normalize().multiplyScalar(195);
                sunDiscMesh.position.copy(sp);
                sunHaloMesh.position.copy(sp);
                sunHaloMesh.material.color.setHex(atmo.sunCol);
            }

            hemiLight.color.setHex(atmo.hemiSky);
            hemiLight.groundColor.setHex(atmo.hemiGround);
            hemiLight.intensity = atmo.hemiIntensity;
            renderer.toneMappingExposure = atmo.exposure;
            if(meadowLightActive) window.ktkMeadowLightStatus=KTKMeadowNaturalLighting.apply(THREE,{scene,renderer,sunLight,hemiLight,skyDomeMesh,sunDiscMesh,sunHaloMesh,createSkyGradientTexture},currentAtmosphereIdx);

            const badge = document.getElementById('hud-lighting-badge');
            if (badge) badge.textContent = atmo.name;

        };

        buildSkyAndClouds();
        setAtmosphere(0); // Default to dramatic Golden Hour Sunset Siege!

