        // ============================================================================
        // 5. FIRST-PERSON 3D WEAPON VIEWMODELS v4.0 REALISTIC (Forged Steel, Walnut & Flintlock)
        // ============================================================================
        const weaponHolder = new THREE.Group();
        camera.add(weaponHolder);
        scene.add(camera);

        const viewmodels = [];
        // Invisible model-tip anchors for real-geometry calibration in desktop QA.
        const visualWeaponTipMarkers = [];
        const visualWeaponGripMarkers = [];
        let leftShieldGroup = null;
        let bowArrowMesh = null;
        let bowStringMesh = null;
        let musketHammerMesh = null;
        let musketRamrodMesh = null;
        let quickDaggerGroup = null;
        let fieldSwordGroup = null;
        let meleeSlashTrailMesh = null;

