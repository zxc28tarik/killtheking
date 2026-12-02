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

