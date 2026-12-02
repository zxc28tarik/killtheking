        function playerHitArmySoldier(hit,damage,weaponName,attackContext=null){
            if(!meadowBattleMode||!meadowBattleState||!hit)return null;
            const playerWeapon=attackContext?.weapon??(weaponName==='Barut Fıçısı'?null:weaponName==='Kalkan Çarpması'?'bash':
                weaponName==='Süngü / Hançer'?'dagger':
                ArenaWeaponBalance.weaponForRole(['knight','pikeman','archer','musket'][player.classIdx]));
            const result=ArenaArmyBattle.damageSoldier(meadowBattleState,hit.targetId,damage,
                {source:'player',zone:hit.zone||'body',weapon:playerWeapon,
                 attackerPosition:attackContext?.origin??{x:player.pos.x,z:player.pos.z}});
            if(!result)return null;
            if(result.blocked){
                sfx.playMetalClang();
                addScorePopup('KALKAN BLOK!', 'text-sky-300');
                return result;
            }
            const pos=new THREE.Vector3(hit.point?.x??hit.soldier.x,
                hit.point?.y??1.7,hit.point?.z??hit.soldier.z);
            triggerHitmarker(hit.zone==='head',result.killed,false);
            registerConfirmedHit(weaponName,hit.zone==='head',result.killed,result.damage);
            spawnFloatingDamage(pos,result.damage,hit.zone==='head');
            if(result.killed){
                player.kills++;
                player.streak++;
                addKillFeed('Sen_1600',weaponName,ArenaArmyBattle.TYPES[hit.soldier.type].name,true);
                addScorePopup('+100 ASKER ETKİSİZ!', 'text-amber-300');
            }
            updateHUD();
            return result;
        }
        function armyPlayerConeContact(range,threshold=.63){
            if(!meadowBattleMode||!meadowBattleState)return null;
            const facing=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
            const feet={x:player.pos.x,y:player.pos.y-player.currentHeight,z:player.pos.z};
            const soldier=ArenaArmyBattle.soldierInCone(meadowBattleState,feet,facing,range,'blue',threshold);
            if(!soldier)return null;
            const point=new THREE.Vector3(soldier.x,(soldier.siegeY||0)+1.65,soldier.z);
            if(arenaWorldBlockBetween(playerAttackOrigin(),point))return null;
            return {soldier,targetId:soldier.id,zone:'body',point};
        }

        // Quick Melee [F] or [V] (Bayonet / Dagger / Shield Bash / Spear Surge)
        function performFieldSwordStrike(){
            if(!isGameActive||!meadowBattleMode||player.classIdx===0||
               player.quickMeleeTime>0||arenaClock-(player.lastFieldSwordAt??-Infinity)<.85)return false;
            player.lastFieldSwordAt=arenaClock;
            player.quickMeleeTime=.82;
            registerWeaponSwing('sword');
            sfx.playMeleeSwing(1.05);
            const contact=armyPlayerConeContact(6.25,.57);
            if(contact)playerHitArmySoldier(contact,20,'Yedek Kılıç',
                {weapon:'sword',origin:{x:player.pos.x,z:player.pos.z}});
            return true;
        }

