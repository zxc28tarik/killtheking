        function rampHeightAt(ramps,x,z) {
            for (const r of ramps) {
                if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
                    let t = 0;
                    if (r.dir === 'NN') t = (r.maxZ - z) / (r.maxZ - r.minZ - 1.5);
                    else if (r.dir === 'N') t = (r.maxZ - z) / (r.maxZ - r.minZ);
                    else if (r.dir === 'S') t = (z - r.minZ) / (r.maxZ - r.minZ);
                    else if (r.dir === 'W') t = (r.maxX - x) / (r.maxX - r.minX);
                    return r.startY + Math.max(0, Math.min(1, t)) * (r.endY - r.startY);
                }
            }
            return 0;
        }

        // BUG16: overhead contact uses the same physical footprint as XZ motion.
        function playerCeilingLimit(x,z,head,radius,solids) {
            let limit=Infinity;
            for(const c of solids){
                if(x+radius<=c.minX||x-radius>=c.maxX||z+radius<=c.minZ||z-radius>=c.maxZ)continue;
                if(c.minY<head-0.001||c.maxY<=head)continue;
                limit=Math.min(limit,c.minY-0.0001);
            }
            return limit;
        }

        // BUG26: sweep a small camera volume from the player eye to its
        // desired shoulder position. Shorten the arm before any solid AABB.
        function thirdPersonCameraFraction(origin,offset,solids,padding=.24){
            let nearest=1;
            for(const b of solids){
                let enter=0,exit=nearest;
                for(const axis of ['X','Y','Z']){
                    const k=axis.toLowerCase();
                    const start=origin[k],delta=offset[k];
                    const lo=b['min'+axis]-padding,hi=b['max'+axis]+padding;
                    if(Math.abs(delta)<1e-8){
                        if(start<lo||start>hi){enter=Infinity;break;}
                    }else{
                        const a=(lo-start)/delta,c=(hi-start)/delta;
                        enter=Math.max(enter,Math.min(a,c));
                        exit=Math.min(exit,Math.max(a,c));
                        if(enter>exit)break;
                    }
                }
                if(enter<=exit&&enter<nearest)
                    nearest=Math.max(0,enter-.02);
            }
            return nearest;
        }

export { rampHeightAt, playerCeilingLimit, thirdPersonCameraFraction }; // KTK_MODULE_ONLY
