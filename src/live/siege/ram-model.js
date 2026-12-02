        const nativeSiegeRam=new THREE.Group();nativeSiegeParts.add(nativeSiegeRam);
        for(const x of [-1.3,1.3]){
          nativeSiegeMesh(nativeSiegeRam,x,1.3,0,.35,.45,5.6,nativeSiegeWood);
          for(const z of [-2.0,2.0]){
            const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,.30,12),nativeSiegeWood);
            wheel.rotation.z=Math.PI/2;wheel.position.set(x,.8,z);nativeSiegeRam.add(wheel);
          }
        }
        nativeSiegeMesh(nativeSiegeRam,0,2.4,0,3.6,.35,5.5,nativeSiegeMetal);
        nativeSiegeMesh(nativeSiegeRam,0,1.8,1.8,.62,.65,2.5,nativeSiegeWood);
        nativeSiegeMesh(nativeSiegeRam,0,1.8,3.1,.85,.80,.6,nativeSiegeMetal);
