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

