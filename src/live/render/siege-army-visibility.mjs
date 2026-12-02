import { createMeadowArmyVisibility } from './meadow-army-visibility.mjs'; // KTK_MODULE_ONLY
        // Largest eigenvalue of A^T A is bounded by its maximum absolute row sum
        // and by its trace. Rigid rotations no longer inflate the radius by sqrt(3).
        function siegeAffineRadiusScale(e){
            if(e[3]!==0||e[7]!==0||e[11]!==0||e[15]!==1)return Infinity;
            const x=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],
                y=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],
                z=e[8]*e[8]+e[9]*e[9]+e[10]*e[10],
                xy=Math.abs(e[0]*e[4]+e[1]*e[5]+e[2]*e[6]),
                xz=Math.abs(e[0]*e[8]+e[1]*e[9]+e[2]*e[10]),
                yz=Math.abs(e[4]*e[8]+e[5]*e[9]+e[6]*e[10]);
            const bound=Math.min(x+y+z,Math.max(x+xy+xz,y+xy+yz,z+xz+yz));
            if(!Number.isFinite(bound)||bound<0)return Infinity;
            return Math.sqrt(bound)*(1+1e-12);
        }
        // OPT30: exact support of a conservative local AABB under an affine
        // transform, without allocating corners or approximating with a large sphere.
        function siegeJointBoxIntersects(planes,e,box){
            if(!box)return true;
            const {cx,cy,cz,hx,hy,hz}=box;
            const x=e[0]*cx+e[4]*cy+e[8]*cz+e[12],
                y=e[1]*cx+e[5]*cy+e[9]*cz+e[13],
                z=e[2]*cx+e[6]*cy+e[10]*cz+e[14];
            for(const p of planes){
                const a=p.normal.x,b=p.normal.y,c=p.normal.z;
                const d=a*x+b*y+c*z+p.constant;
                const r=hx*Math.abs(a*e[0]+b*e[1]+c*e[2])+
                    hy*Math.abs(a*e[4]+b*e[5]+c*e[6])+
                    hz*Math.abs(a*e[8]+b*e[9]+c*e[10]);
                if(!Number.isFinite(d)||!Number.isFinite(r))return true;
                const tolerance=1e-9*(1+Math.abs(a*x)+Math.abs(b*y)+Math.abs(c*z)+Math.abs(p.constant)+r);
                if(d+r < -tolerance)return false;
            }
            return true;
        }
        function createSiegeArmyVisibility(THREE,visual,fastTransforms=true){
            const joints=new Map(),local=new THREE.Matrix4(),world=new THREE.Matrix4(),
                sphere=new THREE.Sphere(),identity=new THREE.Matrix4();
            const metrics={jointWorldMultiplies:0,jointIdentityBypasses:0,jointParentTraversals:0,jointParentBypasses:0};
            // OPT32: the enclosing compactor has already updated visual.group.
            // Direct children do not need to recursively update the same parent.
            function updateJointWorld(mesh){
                const needsParents=!fastTransforms||mesh.parent!==visual.group;
                mesh.updateWorldMatrix(needsParents,false);
                if(needsParents)metrics.jointParentTraversals++;
                else metrics.jointParentBypasses++;
            }
            for(const role of Object.values(visual.roles)){
                const parts=[];
                for(const part of Object.values(role.parts)){
                    if(!part.meshes.length)continue;
                    let radius=0,boxSafe=true;
                    const bounds=new THREE.Box3();
                    for(const mesh of part.meshes){
                        if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
                        const bound=mesh.geometry.boundingSphere;
                        radius=Math.max(radius,bound.center.length()+bound.radius);
                        if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
                        const b=mesh.geometry.boundingBox;
                        if(!b||b.isEmpty()||![b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite))boxSafe=false;
                        else bounds.union(b);
                    }
                    let box=null;
                    if(boxSafe&&!bounds.isEmpty()){
                        const center=bounds.getCenter(new THREE.Vector3()),half=bounds.getSize(new THREE.Vector3()).multiplyScalar(.5).addScalar(.02);
                        box={cx:center.x,cy:center.y,cz:center.z,hx:half.x,hy:half.y,hz:half.z};
                    }
                    parts.push({meshes:part.meshes,first:part.meshes[0],radius:radius+.02,box,safe:true,identity:false});
                }
                joints.set(role,parts);
            }
            const policy={
                begin(){
                    for(const k of Object.keys(metrics))metrics[k]=0;
                    for(const parts of joints.values())for(const p of parts){
                        updateJointWorld(p.first);
                        p.safe=Number.isFinite(p.radius)&&p.meshes.every(m=>{
                            if(!fastTransforms||m!==p.first)updateJointWorld(m);
                            return !m.castShadow&&m.matrixWorld.equals(p.first.matrixWorld);
                        });
                        // Exact identity only, no epsilon or approximate transform.
                        p.identity=fastTransforms&&p.first.matrixWorld.equals(identity);
                    }
                },
                status:()=>({...metrics}),
                visible(role,slot,frustum){
                    const parts=joints.get(role);
                    if(!parts?.length)return true;
                    for(const p of parts){
                        // Fail open if a future model has shadow casters,
                        // different object transforms, or invalid matrices.
                        if(!p.safe||slot>=p.first.instanceMatrix.count)return true;
                        p.first.getMatrixAt(slot,local);
                        let matrix;
                        if(p.identity){matrix=local;metrics.jointIdentityBypasses++;}
                        else{matrix=world.multiplyMatrices(p.first.matrixWorld,local);metrics.jointWorldMultiplies++;}
                        const e=matrix.elements;
                        if(!e.every(Number.isFinite))return true;
                        sphere.center.setFromMatrixPosition(matrix);
                        // Tighter conservative bound, including nonuniform scale and shear.
                        sphere.radius=p.radius*siegeAffineRadiusScale(e);
                        if(!Number.isFinite(sphere.radius))return true;
                        if(frustum.intersectsSphere(sphere)&&siegeJointBoxIntersects(frustum.planes,e,p.box))return true;
                    }
                    return false;
                }
            };
            return createMeadowArmyVisibility(THREE,visual,policy);
        }
export { siegeAffineRadiusScale, siegeJointBoxIntersects, createSiegeArmyVisibility }; // KTK_MODULE_ONLY
