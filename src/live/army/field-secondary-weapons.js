        // FIELD-02: authentic army soldier sidearms, without changing native G5.4 identities.
        // Ranged infantry strike only when physically crowded; pikes exploit their
        // visibly longer polearms only beyond the native short-spear range.
        function stepFieldSecondaryWeapons(state){
            if(!state||state.winner)return 0;
            let strikes=0;
            const now=state.elapsed;
            for(const soldier of state.soldiers){
                if(!soldier.alive)continue;
                const ranged=soldier.type==='bow'||soldier.type==='musket';
                const pike=soldier.type==='pike';
                if(!ranged&&!pike)continue;
                // Pikemen draw their sword only when the primary spear is
                // recovering; do not double-hit during the original thrust.
                if(pike&&soldier.attackPose>0)continue;
                const sword=ranged||(pike&&soldier.reload>0);
                if(sword&&now<(soldier.fieldSwordReadyAt??0))continue;
                const reach=sword?3.45:6.8,minReach=sword?.8:5.45;
                let nearest=null,best=reach;
                for(const enemy of ArenaArmyBattle.nearbySoldiers(state,soldier.x,soldier.z,reach)){
                    if(!enemy.alive||enemy.team===soldier.team)continue;
                    const distance=Math.hypot(enemy.x-soldier.x,enemy.z-soldier.z);
                    if(distance<minReach||distance>=best)continue;
                    if(!ArenaArmyBattle.meleeElevationReach(soldier,enemy,reach))continue;
                    const facing=(Math.sin(soldier.facing)*(enemy.x-soldier.x)+
                        Math.cos(soldier.facing)*(enemy.z-soldier.z))/Math.max(.01,distance);
                    if(facing<.45)continue;
                    const from={x:soldier.x,y:(soldier.siegeY||0)+1.5,z:soldier.z};
                    const to={x:enemy.x,y:(enemy.siegeY||0)+1.5,z:enemy.z};
                    if(ArenaArmyBattle.worldLineBlocked(state,from,to)||
                       ArenaArmyBattle.friendlyFireLaneBlocked(state,soldier,enemy))continue;
                    nearest=enemy;best=distance;
                }
                if(!nearest)continue;
                const eventStart=state.combatEvents.length;
                const hit=ArenaArmyBattle.damageSoldier(state,nearest.id,sword?17:19,
                    {attackerId:soldier.id,weapon:sword?'sword':'spear',zone:'body'});
                if(!hit)continue;
                for(let j=eventStart;j<state.combatEvents.length;j++){
                    const e=state.combatEvents[j];
                    if(e.attackerId===soldier.id&&e.targetId===nearest.id)
                        e.fieldWeapon=sword?'sword':'pike';
                }
                if(sword){
                    soldier.fieldSwordReadyAt=now+1.25+(soldier.id%5)*.07;
                    soldier.fieldSwordDrawnUntil=now+.28;
                }else soldier.reload=ArenaArmyBattle.TYPES.pike.cooldown;
                soldier.attackPose=.32;
                strikes++;
                if(state.winner)break;
            }
            return strikes;
        }
