        // ============================================================================
        // 4. THREE.JS HD RENDERER, SKY DOME, CLOUDS, TORCHES & CASTLE ARENA
        // ============================================================================
        const idleSceneState={dirty:true,rendered:0,skipped:0,wasPlaying:false};
        function invalidateIdleScene(){idleSceneState.dirty=true;}
        function shouldRenderScene(state,playing,hidden){
            if(hidden){state.dirty=true;state.wasPlaying=false;state.skipped++;return false;}
            const needed=playing||state.dirty||state.wasPlaying;
            state.wasPlaying=playing;
            if(!needed)state.skipped++;
            return needed;
        }
        function acknowledgeSceneRender(state){state.dirty=false;state.rendered++;}
        window.ktkIdleRenderStatus=()=>({...idleSceneState});
        const canvas = document.getElementById('game-canvas');
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(
            ktkQualityPixelRatio(gameSettings.quality,window.devicePixelRatio));
        canvas.addEventListener('webglcontextrestored',invalidateIdleScene);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0xd97736);
        scene.fog = new THREE.FogExp2(0xd9824c, 0.0046);

        // Generate realistic PBR Metallic Environment Map (PMREM) so armor, blades & musket barrels gleam like real forged metal!
        if (THREE.PMREMGenerator) {
            const pmremGenerator = new THREE.PMREMGenerator(renderer);
            pmremGenerator.compileCubemapShader();
            const envScene = new THREE.Scene();
            envScene.background = new THREE.Color(0x64748b);
            const eSky = new THREE.Mesh(
                new THREE.SphereGeometry(50, 16, 12),
                new THREE.MeshBasicMaterial({ color: 0xffedd5, side: THREE.BackSide })
            );
            const eGround = new THREE.Mesh(
                new THREE.PlaneGeometry(100, 100),
                new THREE.MeshBasicMaterial({ color: 0x292524, side: THREE.DoubleSide })
            );
            eGround.rotation.x = Math.PI / 2;
            eGround.position.y = -10;
            const eSun = new THREE.Mesh(
                new THREE.SphereGeometry(8, 12, 12),
                new THREE.MeshBasicMaterial({ color: 0xffffff })
            );
            eSun.position.set(25, 32, 20);
            envScene.add(eSky, eGround, eSun);
            scene.environment = pmremGenerator.fromScene(envScene, 0.04).texture;
            pmremGenerator.dispose();
        }

        const camera = new THREE.PerspectiveCamera(80, window.innerWidth / window.innerHeight, 0.1, 350);
        camera.rotation.order = 'YXZ';

        // Sky & Ground Hemisphere Light + Warm Directional Sun Light
        const hemiLight = new THREE.HemisphereLight(0xffedd5, 0x3f2e21, 0.68);
        scene.add(hemiLight);

        const sunLight = new THREE.DirectionalLight(0xffd28a, 1.25);
        sunLight.position.set(55, 68, 42);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 2048;
        sunLight.shadow.mapSize.height = 2048;
        sunLight.shadow.bias = -0.0005;
        const d = 58;
        sunLight.shadow.camera.left = -d;
        sunLight.shadow.camera.right = d;
        sunLight.shadow.camera.top = d;
        sunLight.shadow.camera.bottom = -d;
        scene.add(sunLight);

        // Muzzle flash dynamic point light attached to player
        const muzzleLight = new THREE.PointLight(0xffaa33, 0, 16);
        scene.add(muzzleLight);

        // Procedural Sky Dome, Glowing Sun Orb & Drifting Voxel Clouds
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

        window.setAtmosphere = function(idx) {
            invalidateIdleScene();
            currentAtmosphereIdx = idx % ATMOSPHERES.length;
            const atmo = ATMOSPHERES[currentAtmosphereIdx];

            if (skyDomeMesh&&!window.__ktkMeadowLightActive) {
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
            if(window.__ktkMeadowLightActive) window.ktkMeadowLightStatus=KTKMeadowNaturalLighting.apply(THREE,{scene,renderer,sunLight,hemiLight,skyDomeMesh,sunDiscMesh,sunHaloMesh,createSkyGradientTexture},currentAtmosphereIdx);

            const badge = document.getElementById('hud-lighting-badge');
            if (badge) badge.textContent = atmo.name;

        };

        buildSkyAndClouds();
        setAtmosphere(0); // Default to dramatic Golden Hour Sunset Siege!

        // Map geometry & interactive containers
        const colliders = [];
        const ramps = [];
        const worldMeshes = [];
        const torches = [];
        const jumpPads = [];
        const barrels = [];

        const stoneTexBundle = createStoneBrickTextures();
        const crateTexBundle = createWoodCrateTextures();
        const groundTexBundle = createCourtyardGroundTextures();
        const roofTex = createRoofTileTexture();

        const stoneMat = new THREE.MeshStandardMaterial({
            map: stoneTexBundle.map,
            bumpMap: stoneTexBundle.bumpMap,
            bumpScale: 0.14,
            roughness: 0.85,
            metalness: 0.05
        });
        const darkStoneMat = new THREE.MeshStandardMaterial({
            color: 0x3b404a,
            bumpMap: stoneTexBundle.bumpMap,
            bumpScale: 0.1,
            roughness: 0.88,
            metalness: 0.12
        });
        const roofMat = new THREE.MeshStandardMaterial({
            map: roofTex,
            roughness: 0.75,
            metalness: 0.08
        });
        const crateMat = new THREE.MeshStandardMaterial({
            map: crateTexBundle.map,
            bumpMap: crateTexBundle.bumpMap,
            bumpScale: 0.10,
            roughness: 0.78,
            metalness: 0.08
        });
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 });
        const grassMat = new THREE.MeshStandardMaterial({ color: 0x4b7a30, roughness: 0.92 });
        const ironMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.82, roughness: 0.32 });

        // OPT-O2/AR2/KU2: level-owned immutable resources. Mesh identity,
        // transforms, UV repeat, material parameters and collision stay unchanged.
        const staticBoxGeometries=new Map(),staticStoneMaterials=new Map();
        let staticBoxRequests=0,staticStoneRequests=0;
        function sharedStaticBoxGeometry(w,h,d){
            staticBoxRequests++;
            const key=JSON.stringify([w,h,d]);
            let geo=staticBoxGeometries.get(key);
            if(!geo){geo=new THREE.BoxGeometry(w,h,d);staticBoxGeometries.set(key,geo);}
            return geo;
        }
        function sharedStaticStoneMaterial(w,h,d){
            staticStoneRequests++;
            const rx=Math.max(1,Math.round(Math.max(w,d)/6));
            const ry=Math.max(1,Math.round(h/6));
            const key=rx+':'+ry;
            let material=staticStoneMaterials.get(key);
            if(!material){
                const clonedMap=stoneTexBundle.map.clone(),clonedBump=stoneTexBundle.bumpMap.clone();
                clonedMap.repeat.set(rx,ry);clonedBump.repeat.set(rx,ry);
                clonedMap.needsUpdate=true;clonedBump.needsUpdate=true;
                material=new THREE.MeshStandardMaterial({
                    map:clonedMap,bumpMap:clonedBump,bumpScale:.14,roughness:.85,metalness:.05
                });
                staticStoneMaterials.set(key,material);
            }
            return material;
        }
        window.ktkStaticResourceStatus=()=>({boxRequests:staticBoxRequests,uniqueBoxes:staticBoxGeometries.size,
            stoneRequests:staticStoneRequests,uniqueStoneMaterials:staticStoneMaterials.size,
            avoidedBoxAllocations:staticBoxRequests-staticBoxGeometries.size,
            avoidedStoneTextureClones:2*(staticStoneRequests-staticStoneMaterials.size)});
        function addBox(x, y, z, w, h, d, mat, isSolid = true, castShadow = true) {
            const useMat=mat===stoneMat?sharedStaticStoneMaterial(w,h,d):mat;
            const mesh = new THREE.Mesh(sharedStaticBoxGeometry(w,h,d), useMat);
            mesh.userData.ktkStaticDecoration=!isSolid;
            mesh.userData.ktkStaticSolid=isSolid;
            mesh.position.set(x, y, z);
            mesh.castShadow = castShadow;
            mesh.receiveShadow = true;
            scene.add(mesh);
            if (isSolid) {
                colliders.push({
                    minX: x - w / 2, maxX: x + w / 2,
                    minY: y - h / 2, maxY: y + h / 2,
                    minZ: z - d / 2, maxZ: z + d / 2
                });
                worldMeshes.push(mesh);
            }
            return mesh;
        }

        function createTorch(x, y, z) {
            // Iron wall bracket + wooden torch + multi-layer glowing flame
            const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.35), ironMat);
            bracket.position.set(x, y - 0.15, z);
            const stick = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.92, 0.20), woodMat);
            stick.position.set(x, y, z);
            const outerFlame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.38), new THREE.MeshBasicMaterial({ color: 0xff6600, transparent: true, opacity: 0.82 }));
            outerFlame.position.set(x, y + 0.58, z);
            const innerCore = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.30, 0.22), new THREE.MeshBasicMaterial({ color: 0xfffbeb }));
            innerCore.position.set(x, y + 0.56, z);

            const light = new THREE.PointLight(0xff7b00, 1.35, 18);
            light.position.set(x, y + 0.75, z);
            scene.add(bracket, stick, outerFlame, innerCore, light);
            torches.push({ flame: outerFlame, innerCore, light, basePos: outerFlame.position.clone(), phase: Math.random() * 10 });
        }

        function createSiegeCannon(x, y, z, rotY = 0) {
            const g = new THREE.Group();
            g.position.set(x, y, z);
            g.rotation.y = rotY;
            const carriage = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 2.2), woodMat);
            carriage.position.y = 0.45;
            const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.2, 10);
            wheelGeo.rotateZ(Math.PI / 2);
            [[-0.7, 0.45, -0.6], [0.7, 0.45, -0.6], [-0.7, 0.45, 0.6], [0.7, 0.45, 0.6]].forEach(([wx, wy, wz]) => {
                const w = new THREE.Mesh(wheelGeo, darkStoneMat);
                w.position.set(wx, wy, wz);
                g.add(w);
            });
            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 2.6, 12), ironMat);
            barrel.rotation.x = Math.PI / 2 - 0.12;
            barrel.position.set(0, 0.95, 0.25);
            barrel.castShadow = true;
            g.add(carriage, barrel);
            scene.add(g);
            // Solid cannon carriage/wheels/barrel: the original geometry was
            // rendered without a physical obstacle, letting players pass through.
            const cos = Math.abs(Math.cos(rotY)), sin = Math.abs(Math.sin(rotY));
            const halfX = cos * 0.95 + sin * 1.65;
            const halfZ = sin * 0.95 + cos * 1.65;
            colliders.push({
                minX: x - halfX, maxX: x + halfX,
                minY: y + 0.04, maxY: y + 1.50,
                minZ: z - halfZ, maxZ: z + halfZ
            });
            // Melee/musket visibility must respect the same real meshes.
            g.traverse(child => {
                if (child.isMesh) worldMeshes.push(child);
            });
        }

        function createJumpPad(x, z) {
            const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 3.2), woodMat);
            base.position.set(x, 0.22, z);
            // YT-03D: amber-toned timber pressure plate; same unlit draw path.
            const padMat = new THREE.MeshBasicMaterial({ color: 0xe5bc66, map:woodMat.map||null });
            const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.2, 2.5), padMat);
            top.position.set(x, 0.50, z);
            const ring = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 2.8), new THREE.MeshBasicMaterial({ color: 0xb58a46 }));
            ring.position.set(x, 0.38, z);
            scene.add(base, top, ring);
            jumpPads.push({ x, z, radius: 1.85, topMesh: top, cooldown: 0 });
        }

        function createExplosiveBarrel(x, y, z) {
            const group = new THREE.Group();
            group.position.set(x, y, z);

            const bodyMat = new THREE.MeshLambertMaterial({ color: 0x991b1b });
            const bandMat = new THREE.MeshLambertMaterial({ color: 0x1f2937 });
            const topMat = new THREE.MeshLambertMaterial({ color: 0x78350f });

            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.2, 8), bodyMat);
            body.position.y = 1.1;
            body.castShadow = true;

            const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.22, 8), bandMat);
            band1.position.y = 0.55;
            const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.22, 8), bandMat);
            band2.position.y = 1.65;

            const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 8), topMat);
            lid.position.y = 2.21;

            group.add(body, band1, band2, lid);
            scene.add(group);

            const label = document.createElement('div');
            label.className = 'absolute -translate-x-1/2 -translate-y-full pointer-events-none text-[10px] font-black text-amber-300 bg-red-950/85 border border-red-500/60 px-1.5 py-0.5 rounded krunker-text whitespace-nowrap';
            label.innerHTML = '💥 BARUT FIÇISI';
            document.getElementById('world-labels-container').appendChild(label);

            const barrelObj = {
                group,
                pos: new THREE.Vector3(x, y, z),
                hp: 40,
                active: true,
                respawnTimer: 0,
                label
            };
            const barrelIndex = barrels.length;
            group.traverse(c => { if (c.isMesh) c.userData.barrelIndex = barrelIndex; });
            barrels.push(barrelObj);
        }

        const castleBegin = scene.children.length;
