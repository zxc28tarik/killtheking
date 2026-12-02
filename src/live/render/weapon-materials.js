        const steelMat = new THREE.MeshStandardMaterial({
            map: armorPlateBundle.map,
            bumpMap: armorPlateBundle.bumpMap,
            bumpScale: 0.03,
            color: 0xffffff,
            metalness: 0.92,
            roughness: 0.23
        });
        const gunmetalMat = new THREE.MeshStandardMaterial({
            map: armorPlateBundle.map,
            bumpMap: armorPlateBundle.bumpMap,
            bumpScale: 0.04,
            color: 0x9ca3af,
            metalness: 0.90,
            roughness: 0.24
        });
        const darkSteelMat = new THREE.MeshStandardMaterial({
            bumpMap: armorPlateBundle.bumpMap,
            bumpScale: 0.04,
            color: 0x4b5563,
            metalness: 0.88,
            roughness: 0.28
        });
        const goldMat = new THREE.MeshStandardMaterial({
            bumpMap: armorPlateBundle.bumpMap,
            bumpScale: 0.02,
            color: 0xfbbf24,
            metalness: 0.88,
            roughness: 0.20
        });
        // WG02: packed, shared metal microfinish. Red = height, green = roughness.
        // Periodic grain avoids a visible UV seam; no random work during gameplay.
        const musketIronSurface=(()=>{
            const size=64,data=new Uint8Array(size*size*4),tau=Math.PI*2;
            const byte=v=>Math.max(0,Math.min(255,Math.round(v)));
            let seed=1600;
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                seed=(Math.imul(seed,1664525)+1013904223)>>>0;
                const u=x/size*tau,v=y/size*tau;
                const grain=(seed>>>24)/255-.5;
                const flow=Math.sin(u*11+Math.sin(v)*.28);
                const tooling=Math.sin(u*23+Math.sin(v*2)*.19);
                const mottling=Math.sin(u*3+v)*Math.cos(v*2-u);
                const i=(y*size+x)*4;
                data[i]=byte(128+flow*9+tooling*4+grain*9);
                data[i+1]=byte(188+mottling*21+flow*10+grain*8);
                data[i+2]=255;data[i+3]=255;
            }
            const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
            t.wrapS=t.wrapT=THREE.RepeatWrapping;
            t.magFilter=THREE.LinearFilter;
            t.minFilter=THREE.LinearMipmapLinearFilter;
            t.generateMipmaps=true;t.needsUpdate=true;
            return t;
        })();
        const musketIronMat=new THREE.MeshStandardMaterial({
            name:'WG02 satin forged iron',color:0x85888b,
            metalness:.87,roughness:.68,roughnessMap:musketIronSurface,
            bumpMap:musketIronSurface,bumpScale:.00065,envMapIntensity:.85
        });
        const musketBrassMat=new THREE.MeshStandardMaterial({
            name:'WG02 aged satin brass',color:0xb29a68,
            metalness:.80,roughness:.74,roughnessMap:musketIronSurface,
            envMapIntensity:.78
        });
        // A single small, baked stock texture: grain follows the cylinder length.
        const musketWalnutMap=(()=>{
            const size=128,data=new Uint8Array(size*size*4),tau=Math.PI*2;
            let seed=1776;
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                seed=(Math.imul(seed,1664525)+1013904223)>>>0;
                const u=x/size*tau,v=y/size*tau;
                const warp=u+.045*Math.sin(v)+.025*Math.sin(2*v+u);
                const rings=Math.sin(warp*9+.25*Math.sin(u*3));
                const fiber=Math.sin(warp*31+.5*Math.sin(u*5));
                const grain=(seed>>>24)/255-.5;
                const tone=rings*9+fiber*3+grain*3+Math.sin(u*3)*5;
                const i=(y*size+x)*4;
                data[i]=87+tone;data[i+1]=48+tone*.62;data[i+2]=27+tone*.38;data[i+3]=255;
            }
            const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
            t.encoding=THREE.sRGBEncoding;
            t.wrapS=t.wrapT=THREE.RepeatWrapping;
            t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
            t.generateMipmaps=true;t.needsUpdate=true;
            return t;
        })();
        const musketWoodMat=new THREE.MeshStandardMaterial({
            name:'WG02 longitudinal oiled walnut',map:musketWalnutMap,
            metalness:0,roughness:.64,envMapIntensity:.38
        });
        const rubyMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.25, roughness: 0.08, emissive: 0x450a0a });
        const darkWoodMat = new THREE.MeshStandardMaterial({
            map: walnutTexBundle.map,
            bumpMap: walnutTexBundle.bumpMap,
            bumpScale: 0.05,
            roughness: 0.52,
            metalness: 0.06
        });
        const redShieldMat = new THREE.MeshStandardMaterial({
            map: heraldicShieldTex,
            bumpMap: armorPlateBundle.bumpMap,
            bumpScale: 0.04,
            roughness: 0.38,
            metalness: 0.35
        });
        const ornateArmorMat = new THREE.MeshStandardMaterial({
            map: armorPlateBundle.map,
            bumpMap: armorPlateBundle.bumpMap,
            bumpScale: 0.06,
            metalness: 0.90,
            roughness: 0.28
        });
        const chainmailMat = new THREE.MeshStandardMaterial({
            map: chainmailTex,
            bumpMap: chainmailTex,
            bumpScale: 0.08,
            metalness: 0.78,
            roughness: 0.42
        });

