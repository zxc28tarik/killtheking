        // V19/V20 boxes. Every parent retains its own motion/visibility authority.
        // No original native solid, rotating arm itself, wheel, banner or rut is selected.
        function batchSiegeCosmeticBoxes(THREE,roots,v19GateDecor){
            const sections=roots.map(root=>({
                root,allow:new Set(root.children.filter(m=>
                    m.name==='KTK_VIS20_COSMETIC_NO_COLLIDER'||v19GateDecor.has(m)))
            }));
            const originals=new Set(roots.flatMap(root=>root.children.slice()));
            const stats=batchSiegeStaticVisuals(THREE,sections,24);
            for(const root of roots)for(const child of root.children){
                if(!originals.has(child)&&child.name==='OPT06 static siege regional visual'){
                    child.name='OPT12 siege cosmetic regional visual';
                    // No new projectile or recursive raycast target. Source meshes
                    // retain their exact object identities and original side flags.
                    child.raycast=()=>{};
                }
            }
            return stats;
        }
        const siegeCosmeticBatchStats=batchSiegeCosmeticBoxes(THREE,[
            nativeSiegeParts,nativeSiegeGateMesh,nativeSiegeRam,
            nativeSiegeCatapult,nativeSiegeTower,nativeSiegeArm
        ],siegeV19GateDecor);
        window.ktkSiegeCosmeticBatchStatus=()=>({...siegeCosmeticBatchStats});
