        // ============================================================================
        // FREE-FOR-ALL ARENA AI: six independent fighters + the player.
        // This module deliberately keeps the original model, rendering and player combat.
        // ============================================================================
        const arenaSightRay = new THREE.Raycaster();
        const arenaAimTmp = new THREE.Vector3();
        const arenaAimOrigin = new THREE.Vector3();
        // FIT03c: synchronous sight queries reuse scratch storage. Raycaster
        // appends to its optional target array, so clear it before AND after.
        const arenaSightHits = [];
        function arenaSightBlocked() {
            arenaSightHits.length=0;
            arenaSightRay.intersectObjects(worldMeshes,false,arenaSightHits);
            const blocked=arenaSightHits.length>0;
            arenaSightHits.length=0;
            return blocked;
        }

        function arenaActorPosition(type, id) {
            if (type === 'player') return isGameActive ? player.pos : null;
            const foe = bots[id];
            return foe && !foe.dead ? foe.mesh.position : null;
        }

        function arenaTargetDistance(bot, type, id, pos = arenaActorPosition(type, id)) {
            if (!pos) return Infinity;
            const dx = pos.x - bot.mesh.position.x;
            const dz = pos.z - bot.mesh.position.z;
            const dy = pos.y - bot.mesh.position.y;
            // Height adds a targeting penalty; use the ramp network when it connects.
            return Math.hypot(dx, dz, dy * 1.2);
        }

        function arenaTargetCounts(excludeId) {
            const byBot = new Map();
            let playerCount = 0;
            for (const other of bots) {
                if (other.id === excludeId || other.dead) continue;
                if (other.arenaTargetType === 'player') playerCount++;
                else if (other.arenaTargetType === 'bot') {
                    const id = other.arenaTargetId;
                    byBot.set(id, (byBot.get(id) || 0) + 1);
                }
            }
            return { byBot, playerCount };
        }

        function setArenaTarget(bot, type, id) {
            const changed=bot.arenaTargetType!==type||
                (type==='bot'&&bot.arenaTargetId!==id);
            bot.arenaTargetType=type;
            bot.arenaTargetId=type==='bot'?id:null;
            if(changed){
                bot.arenaLockTime=arenaClock+2.1+bot.id*.23;
                bot.tacticRefresh=0;
                bot.navRefresh=0;
            }
        }

        function chooseArenaTarget(bot) {
            if(bot.dead||!isGameActive)return null;
            const maxDetection=arenaMap==='meadow'?420:bot.range>8?48:38;
            const keyFor=(type,id)=>type==='player'?'player:player':'bot:'+id;
            const current=arenaActorPosition(bot.arenaTargetType,bot.arenaTargetId);
            const currentDistance=arenaTargetDistance(bot,bot.arenaTargetType,bot.arenaTargetId,current);
            const currentKey=current?keyFor(bot.arenaTargetType,bot.arenaTargetId):null;
            const currentValid=!!(current&&currentDistance<maxDetection+5&&
                arenaCanTarget(bot,bot.arenaTargetType,bot.arenaTargetId)&&
                ArenaBotRecovery.allows(bot.navRecovery,currentKey));
            // A successful parry opens a short counterattack opportunity.  Still
            // requires a living HOSTILE, nav-reachable enemy and normal weapon cadence.
            const counterId=ArenaBotDuel.counterTarget(bot.duel,arenaClock,id=>{
                const foe=bots[id];
                return !!(foe&&!foe.dead&&arenaCanTarget(bot,'bot',id)&&
                    arenaTargetDistance(bot,'bot',id)<maxDetection&&
                    ArenaBotRecovery.allows(bot.navRecovery,'bot:'+id));
            });
            if(counterId!==null){
                setArenaTarget(bot,'bot',counterId);
                return {type:'bot',id:counterId,position:bots[counterId].mesh.position};
            }
            // Cache perception for ~0.5s, but still check deaths/target validity every frame.
            if(currentValid&&arenaClock<bot.brainTargetRefresh)
                return {type:bot.arenaTargetType,id:bot.arenaTargetId,position:current};
            if(!currentValid&&arenaClock<bot.brainTargetRefresh)
                bot.brainTargetRefresh=0;
            bot.brainTargetRefresh=arenaClock+.43+bot.id*.047;
            const aggroKey=bot.arenaAggroType&&arenaClock<bot.arenaAggroUntil?
                keyFor(bot.arenaAggroType,bot.arenaAggroId):null;
            const candidates=[];
            const targetCounts=arenaTargetCounts(bot.id);
            for(const other of bots){
                if(other===bot||other.dead||!arenaCanTarget(bot,'bot',other.id))continue;
                if(!ArenaBotRecovery.allows(bot.navRecovery,'bot:'+other.id))continue;
                const dist=arenaTargetDistance(bot,'bot',other.id,other.mesh.position);
                if(dist>=maxDetection)continue;
                candidates.push({type:'bot',id:other.id,role:other.role,
                    position:other.mesh.position,
                    distance:dist,attackers:targetCounts.byBot.get(other.id)||0,
                    hpFraction:other.hp/other.maxHp,range:bot.range,
                    visible:arenaLineOfSight(bot,other.mesh.position,false)});
            }
            const playerDistance=arenaTargetDistance(bot,'player',null);
            const retaliating=aggroKey==='player:player';
            // Allow one normal player pursuer; direct retaliation is the exception.
            if(playerDistance<Math.min(maxDetection,arenaMap==='meadow'?120:26)&&
                arenaCanTarget(bot,'player',null)&&
                ArenaBotRecovery.allows(bot.navRecovery,'player:player')&&
                (retaliating||currentKey==='player:player'||
                 targetCounts.playerCount===0)){
                candidates.push({type:'player',id:null,
                    role:['knight','pikeman','archer','musket'][player.classIdx]||'knight',
                    position:player.pos,
                    distance:playerDistance,attackers:targetCounts.playerCount,
                    hpFraction:Math.max(0,player.hp)/Math.max(1,player.maxHp),
                    range:bot.range,visible:arenaLineOfSight(bot,player.pos,true)});
            }
            const pick=ArenaBotBrain.selectTarget({role:bot.role,candidates,
                oldKey:currentKey,aggroKey,lockActive:arenaClock<bot.arenaLockTime});
            if(!pick){
                bot.arenaTargetType=null;
                bot.arenaTargetId=null;
                bot.arenaLockTime=0;
                return null;
            }
            setArenaTarget(bot,pick.type,pick.id);
            return {type:pick.type,id:pick.id,position:pick.position};
        }

        function markArenaAggro(victim, type, attackerId) {
            victim.arenaAggroType = type;
            victim.arenaAggroId = type === 'bot' ? attackerId : null;
            victim.arenaAggroUntil = arenaClock + 3.7;
            victim.arenaLockTime = 0;
            victim.brainTargetRefresh = 0;
        }

        // Combat foundation: prevent strikes and hitscan shots from hitting through stone/props.
        // Only static world colliders participate; characters are checked separately.
