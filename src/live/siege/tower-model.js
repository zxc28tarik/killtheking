        const nativeSiegeTowerWood=new THREE.MeshStandardMaterial({
          color:0x785438,roughness:.85});
        const nativeSiegeTower=new THREE.Group();nativeSiegeTower.position.set(28,0,-62);
        nativeSiegeParts.add(nativeSiegeTower);
        for(const x of [-2,2])for(const z of [-2,2]){
          nativeSiegeMesh(nativeSiegeTower,x,4,z,.40,8,.40,nativeSiegeTowerWood);
          const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,.28,12),nativeSiegeTowerWood);
          wheel.position.set(x*.94,.78,z*.94);wheel.rotation.z=Math.PI/2;
          nativeSiegeTower.add(wheel);
        }
        for(const y of [1,3,5,7]){
          nativeSiegeMesh(nativeSiegeTower,0,y,-2,4.3,.25,.35,nativeSiegeTowerWood);
          nativeSiegeMesh(nativeSiegeTower,0,y,2,4.3,.25,.35,nativeSiegeTowerWood);
        }
        nativeSiegeMesh(nativeSiegeTower,0,8.1,0,4.6,.35,4.8,nativeSiegeTowerWood);
        // Visible interior stepped ramp at the exact positions the original
        // fighters and player are physically raised to (no instant jump).
        for(let i=0;i<12;i++){
          const f=(i+.5)/12;
          nativeSiegeMesh(nativeSiegeTower,0,8.05*f,-3.8+7.7*f,
            3.55,.2,.68,nativeSiegeTowerWood);
        }
        const nativeSiegeTowerBridge=new THREE.Group();
        nativeSiegeTower.add(nativeSiegeTowerBridge);
        nativeSiegeMesh(nativeSiegeTowerBridge,0,8.06,7.4,3.7,.33,10.3,nativeSiegeTowerWood);
        for(const x of [-1.85,1.85])
          nativeSiegeMesh(nativeSiegeTowerBridge,x,8.62,7.4,.13,1.05,10.3,nativeSiegeMetal);
        nativeSiegeTowerBridge.visible=false;
