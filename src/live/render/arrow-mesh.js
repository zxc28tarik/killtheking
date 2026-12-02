        // OPT-O2: every launched/stuck player arrow shares the two immutable
        // geometry buffers; only transient Object3D state is per projectile.
        let sharedArrowShaft=null,sharedArrowHead=null;
        function createPlayerArrowMesh(){
            if(!sharedArrowShaft)sharedArrowShaft=new THREE.BoxGeometry(.05,.05,1.25);
            if(!sharedArrowHead)sharedArrowHead=new THREE.ConeGeometry(.06,.22,4);
            const arrowGroup=new THREE.Group();
            const shaft=new THREE.Mesh(sharedArrowShaft,goldMat);
            const head=new THREE.Mesh(sharedArrowHead,steelMat);
            head.rotation.x = -Math.PI / 2; head.position.z = -0.68;
            arrowGroup.add(shaft,head);
            return arrowGroup;
        }
        function releaseArrow(mesh) {
            scene.remove(mesh);
            mesh.traverse(child=>{
                if(child.isMesh&&child.geometry!==sharedArrowShaft&&child.geometry!==sharedArrowHead)
                    child.geometry.dispose();
            });
        }
