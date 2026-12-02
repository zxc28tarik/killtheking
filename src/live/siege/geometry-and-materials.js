        const nativeSiegeParts=new THREE.Group();
        nativeSiegeParts.name='AK_MAP_REAL_ORIGINAL_GAME_SIEGE_EQUIPMENT';
        nativeSiegeParts.visible=false;
        scene.add(nativeSiegeParts);
        const nativeSiegeStone=new THREE.MeshStandardMaterial({color:0x717881,roughness:.92});
        const nativeSiegeGateMat=new THREE.MeshStandardMaterial({color:0x64452e,roughness:.85});
        const nativeSiegeWood=new THREE.MeshStandardMaterial({color:0x785438,roughness:.85});
        const nativeSiegeMetal=new THREE.MeshStandardMaterial({color:0x45464c,metalness:.64,roughness:.46});
        const nativeSiegeShotMat=new THREE.MeshStandardMaterial({color:0x9e9992,roughness:.93});
        function nativeSiegeMesh(group,x,y,z,w,h,d,mat){
          const m=new THREE.Mesh(sharedStaticBoxGeometry(w,h,d),mat);
          m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
        }
        function nativeSiegeAabb(x,y,z,w,h,d){return {
          minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,
          minZ:z-d/2,maxZ:z+d/2};}
