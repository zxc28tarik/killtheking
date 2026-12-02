        // ============================================================================
        // 8. PROJECTILES, STICKING ARROWS, VOLUMETRIC SMOKE & FLOATING DAMAGE NUMBERS
        // ============================================================================
        const arrows = [];
        // BUG20: the existing arrow tip points along local -Z, not +Z.
        const playerArrowForward=new THREE.Vector3(0,0,-1);
        const playerArrowDirection=new THREE.Vector3();
        function orientPlayerArrow(mesh,velocity) {
            if(velocity.lengthSq()<1e-12)return;
            mesh.quaternion.setFromUnitVectors(playerArrowForward,
                playerArrowDirection.copy(velocity).normalize());
        }
        const stuckArrows = [];
        const particles = [];

