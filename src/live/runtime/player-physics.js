        // ============================================================================
        // 11. COLLISION DETECTION, JUMP PADS & SLIDE-HOPPING PHYSICS
        // ============================================================================
        function getRampHeightAt(x,z) {
            return rampHeightAt(ramps,x,z);
        }

        function adjustPlayerHeight(nextHeight) {
            const current=player.currentHeight;
            const feet=player.pos.y-current;
            if(nextHeight>current){
                const ceiling=playerCeilingLimit(player.pos.x,player.pos.z,player.pos.y,player.radius,colliders);
                nextHeight=Math.min(nextHeight,Math.max(current,ceiling-feet));
            }
            // Keep feet fixed during crouch/stand transitions, including mid-air.
            player.currentHeight=nextHeight;
            player.pos.y=feet+nextHeight;
        }

        function resolvePlayerCollisions(dt) {
            const rad = player.radius;
            const h = player.currentHeight;
            // Sweep the entire player footprint across each frame: endpoint
            // overlap tests let high-speed slide-hops pass through narrow walls.
            const swept = ArenaPlayerCollision.move({
                from: player.pos, velocity: player.vel, dt,
                radius: rad, height: h, colliders
            });
            // A wooden ramp is a walkable slope from its entrance but a
            // raised vertical side from the courtyard. Reject side teleports.
            const terrain = ArenaPlayerCollision.limitRampEntry({
                from: player.pos, to: {x: swept.x, z: swept.z},
                radius: rad, height: h, groundAt: getRampHeightAt
            });
            player.pos.x = terrain.x;
            player.pos.z = terrain.z;
            // BUG23: the visible meadow fence is low by design, but its playable
            // boundary must hold even during a jump or high-speed slide-hop.
            if(arenaMap==='meadow'){
                const limit=Math.max(0,meadowSpec.half-.75-rad);
                const x=Math.max(-limit,Math.min(limit,player.pos.x));
                const z=Math.max(-limit,Math.min(limit,player.pos.z));
                if(x!==player.pos.x&&Math.sign(player.vel.x)===Math.sign(player.pos.x))player.vel.x=0;
                if(z!==player.pos.z&&Math.sign(player.vel.z)===Math.sign(player.pos.z))player.vel.z=0;
                player.pos.x=x;player.pos.z=z;
            }
            // Keep tangential slide-hop movement; stop only blocked axes.
            if (swept.hitX || terrain.hitX) player.vel.x = 0;
            if (swept.hitZ || terrain.hitZ) player.vel.z = 0;

            const previousHead=player.pos.y;
            const previousFoot=previousHead-h;
            const verticalVelocity=player.vel.y;
            let nextHead=previousHead+verticalVelocity*dt;
            if(verticalVelocity>0){
                const ceiling=playerCeilingLimit(player.pos.x,player.pos.z,previousHead,rad,colliders);
                if(nextHead>=ceiling){
                    nextHead=Math.max(previousHead,ceiling);
                    player.vel.y=0;
                }
            }
            player.pos.y=nextHead;
            let floorY=getRampHeightAt(player.pos.x,player.pos.z);

            // Descending sweep catches thin platforms even if a fast fall crosses them.
            if(verticalVelocity<=0)for(const c of colliders){
                if(player.pos.x+rad>c.minX&&player.pos.x-rad<c.maxX&&
                   player.pos.z+rad>c.minZ&&player.pos.z-rad<c.maxZ&&
                   previousFoot>=c.maxY-1.15){
                    floorY=Math.max(floorY,c.maxY);
                }
            }
            if(player.pos.y-h<=floorY){
                player.pos.y=floorY+h;
                player.vel.y=0;
                player.onGround=true;
            }else{
                player.onGround=false;
            }

            // Check Jump Pads in Courtyard
            for (const pad of jumpPads) {
                if (pad.cooldown > 0) pad.cooldown -= dt;
                const dPad = Math.hypot(player.pos.x - pad.x, player.pos.z - pad.z);
                if (dPad < pad.radius && player.pos.y - h < 1.2 && pad.cooldown <= 0) {
                    pad.cooldown = 0.45;
                    player.vel.y = 21.5; // High siege launch!
                    player.onGround = false;
                    player.bhopChain = Math.min(6, player.bhopChain + 1.5);
                    sfx.playJumpPad();
                    addScorePopup('🚀 MANCINIK SIÇRAMASI!', 'text-sky-300');
                }
            }
        }

