        // ============================================================================
        // 9. COMBAT, MEDALS, HITMARKERS & KILL FEED
        // ============================================================================
        const raycaster = new THREE.Raycaster();
        let hitmarkerTimeout = null;
        let impactHoldSeconds = 0;
        const impactVignetteEl = document.getElementById('impact-vignette');
        const impactTextEl = document.getElementById('impact-text');
        let impactTextTimeout = null;

        // Keep high-speed movement responsive; only slow simulation for a few real milliseconds.
        // Values deliberately below cinematic-style 100+ ms pauses.
        function registerWeaponSwing(type) {
            const kick = type === 'musket' ? 0.36 : type === 'spear' ? 0.19 : type === 'bow' ? 0.13 : 0.22;
            player.weaponKick = Math.max(player.weaponKick, kick);
            player.weaponTilt += type === 'musket' ? 0.09 : type === 'spear' ? -0.065 : 0.055;
            player.cameraImpactPitch += type === 'musket' ? 0.055 : type === 'bow' ? 0.009 : 0.016;
            player.shakeIntensity = Math.max(player.shakeIntensity, type === 'musket' ? 0.26 : 0.085);
        }
        function showImpactScreen(isHeadshot, lethal, heavy) {
            if (!impactVignetteEl || !impactTextEl) return;
            impactVignetteEl.className = 'impact-vignette ' + (lethal ? 'impact-kill' : isHeadshot ? 'impact-head' : 'impact-body');
            impactVignetteEl.style.animation = 'none';
            void impactVignetteEl.offsetWidth;
            impactVignetteEl.style.animation = '';
            if (isHeadshot || lethal) {
                impactTextEl.textContent = lethal ? '✦ DÜŞMAN DÜŞTÜ' : '✦ KRİTİK İSABET';
                impactTextEl.className = 'impact-text' + (lethal ? ' impact-text-kill' : '');
                impactTextEl.style.animation = 'none';
                void impactTextEl.offsetWidth;
                impactTextEl.style.animation = '';
                clearTimeout(impactTextTimeout);
                impactTextTimeout = setTimeout(() => { impactTextEl.textContent = ''; }, 440);
            }
        }
        function registerConfirmedHit(weaponName, isHeadshot, lethal, damage) {
            const melee = /Kılıç|Kargı|Kalkan|Süngü|Hançer/.test(weaponName);
            sfx.playWeaponImpact(weaponName, isHeadshot, lethal);
            impactHoldSeconds = Math.max(impactHoldSeconds, lethal ? 0.052 : melee ? 0.036 : isHeadshot ? 0.032 : 0.019);
            player.shakeIntensity = Math.max(player.shakeIntensity, lethal ? 0.26 : isHeadshot ? 0.22 : melee ? 0.16 : 0.105);
            player.cameraImpactPitch += lethal ? 0.022 : isHeadshot ? 0.016 : 0.009;
            player.cameraImpactYaw += (Math.random() - 0.5) * (lethal ? 0.026 : 0.015);
            player.weaponKick = Math.max(player.weaponKick, melee ? 0.23 : 0.14);
            showImpactScreen(isHeadshot, lethal, melee);
        }

        function triggerHitmarker(isHeadshot = false, lethal = false, playTone = true) {
            if(playTone)sfx.playHitmarker(isHeadshot);
            const hm = document.getElementById('hitmarker');
            hm.classList.toggle('hitmarker-head', isHeadshot);
            hm.classList.toggle('hitmarker-kill', lethal);
            hm.classList.remove('impact-marker-pop');
            void hm.offsetWidth;
            hm.classList.add('impact-marker-pop');
            hm.style.opacity = '1';
            clearTimeout(hitmarkerTimeout);
            hitmarkerTimeout = setTimeout(() => {
                hm.style.opacity = '0';
            }, lethal ? 230 : 175);
        }

        function showMedal(title, subtitle, colorClasses = 'bg-amber-600 border-amber-300') {
            const container = document.getElementById('medal-container');
            if (!container) return;
            const medal = document.createElement('div');
            medal.className = `medal-anim ${colorClasses} border-2 px-3.5 py-1 rounded-lg shadow-xl flex flex-col items-center krunker-text`;
            medal.innerHTML = `
                <div class="text-xs sm:text-sm font-black tracking-wider text-white">${title}</div>
                <div class="text-[10px] font-bold text-amber-200">${subtitle}</div>
            `;
            container.replaceChildren(medal);
            setTimeout(() => medal.remove(), 1800);
        }

        function showFriendlyLaneBlocked(){
            addScorePopup('DOST ATEŞ HATTINDA', 'text-sky-300');
        }

        function addScorePopup(text, colorClass = 'text-amber-300') {
            const container = document.getElementById('score-popup-container');
            const el = document.createElement('div');
            el.className = `score-popup-anim text-base sm:text-lg font-black italic tracking-wider krunker-text ${colorClass}`;
            el.textContent = text;
            container.replaceChildren(el);
            setTimeout(() => el.remove(), 1150);
        }

        function addKillFeed(killer, weapon, victim, isPlayerKiller = true) {
            const feed = document.getElementById('kill-feed');
            const item = document.createElement('div');
            item.className = 'hud-box px-3 py-1 rounded text-xs sm:text-sm font-bold krunker-text flex items-center gap-1.5';
            const killerColor = isPlayerKiller ? 'text-rose-400' : 'text-amber-400';
            const victimColor = isPlayerKiller ? 'text-amber-300' : 'text-rose-400';
            item.innerHTML = `
                <span class="${killerColor}">${killer}</span>
                <span class="text-gray-200">[${weapon}]</span>
                <span class="${victimColor}">${victim}</span>
            `;
            feed.prepend(item);
            while (feed.children.length > 3) feed.lastChild.remove();
            setTimeout(() => { if (item.parentNode) item.remove(); }, 4500);
        }

        // Combat impulses must obey the same castle colliders as navigation.
        // Raw mesh.position.addScaledVector bypassed wall/ramp checks and could
        // push bots through parapets during hits or the shield-bash ability.
        function applyBotWorldKnockback(bot, direction, distance) {
            if (!bot || !(distance > 0)) return 0;
            const planar = Math.hypot(direction.x, direction.z);
            if (planar < 0.000001) return 0;
            const x = bot.mesh.position.x, z = bot.mesh.position.z;
            const origin = {x, z, y: navigator.heightAt(x, z)};
            const next = navigator.safeAdvance(origin,
                {x: direction.x / planar, z: direction.z / planar}, distance);
            if (!navigator.walkableAt(next.x, next.z, next.y)) return 0;
            const actual = Math.hypot(next.x - x, next.z - z);
            bot.mesh.position.x = next.x;
            bot.mesh.position.z = next.z;
            if (actual > 0.025) {
                // An impulse invalidates the old AI route; replan from safe ground.
                bot.navPath.length = 0;
                bot.navGoal = null;
                bot.navRefresh = 0;
                bot.navStuck = 0;
                bot.tacticRefresh = 0;
            }
            return actual;
        }

        function damageBot(bot, dmg, isHeadshot, weaponName, prefixTag = '', impactPoint = null) {
            if (!bot || bot.dead) return;
            // In team matches player's blue teammates cannot be harmed by friendly fire.
            if (!ArenaTeams.canDamage(arenaMode,ArenaTeams.PLAYER_TEAM,botTeam(bot))) {
                if(weaponName!=='Barut Fıçısı')showFriendlyLaneBlocked();
                return;
            }
            // The player's REAL melee sweep can also meet a prepared knight
            // shield. Guard must have been raised earlier by a visible windup.
            if(bot.role==='knight'&&bot.guardTime>0&&
                /Kılıç|Kargı|Hançer|Süngü/.test(weaponName)){
                const shield=ArenaCombatDefense.assessShield({
                    shielding:true,defender:bot.mesh.position,attacker:player.pos,
                    yaw:bot.guardFacingYaw,parryTime:bot.guardParryTime,melee:true
                });
                if(shield.kind==='parry'){
                    bot.guardParryTime=0;
                    bot.guardTime=0;
                    markArenaAggro(bot,'player',null);
                    bot.tacticRefresh=0;
                    player.attackCooldown=Math.max(player.attackCooldown,.28);
                    spawnHitSparks(bot.mesh.position.clone().add(
                        new THREE.Vector3(0,1.7,0)),false,'Kalkan');
                    sfx.playMetalClang();
                    return;
                }
                if(shield.kind==='block'){
                    dmg=Math.round(dmg*shield.multiplier);
                    sfx.playMetalClang();
                }
            }
            bot.hp -= dmg;
            // A player's attack draws THIS bot's attention, not the entire arena.
            if (bot.hp > 0) markArenaAggro(bot, 'player', null);
            const lethal = bot.hp <= 0;
            bot.hitFlashTimer = 0.17;
            bot.hitReactionTime = lethal ? 0.38 : 0.24;
            if (!lethal) {
                bot.underFireUntil = (typeof arenaClock === 'number' ? arenaClock : 0) + 2;
                bot.tacticRefresh = 0;
            }
            bot.hitLeanSign = (player.pos.x < bot.mesh.position.x) ? -1 : 1;
            bot.mesh.scale.set(lethal ? 1.17 : 1.10, lethal ? 0.86 : 0.91, 1.08);
            // Small impact displacement; does not change nominal damage or weapon range.
            const knock = bot.mesh.position.clone().sub(player.pos);
            knock.y = 0;
            if (knock.lengthSq() > 0.0001) applyBotWorldKnockback(bot, knock, lethal ? 0.35 : 0.16);
            triggerHitmarker(isHeadshot, lethal, false);
            registerConfirmedHit(weaponName, isHeadshot, lethal, dmg);

            const hitPos = impactPoint ? impactPoint.clone() : bot.mesh.position.clone().add(new THREE.Vector3(0, isHeadshot ? 2.6 : 1.6, 0));
            spawnHitSparks(hitPos, isHeadshot, weaponName);
            spawnFloatingDamage(hitPos, dmg, isHeadshot, prefixTag);

            if (isHeadshot) {
                popBotHelmet(bot);
            }

            if (bot.hp <= 0) {
                player.kills++;
                bot.arenaDeaths++;
                ArenaTelemetry.recordKill(arenaTelemetry, 'player', 'bot:' + bot.id, {
                    classIdx:player.classIdx, weapon:weaponName,
                    second:arenaMatch.durationSeconds - arenaMatch.remaining
                });
                player.streak++;
                player.hp = Math.min(player.maxHp, player.hp + 30);
                updateHUD();

                const isAirborneKill = !player.onGround && player.pos.y > 4.2;
                if (isHeadshot) {
                    addScorePopup('KAFADAN VURUŞ!', 'text-rose-400');
                    showMedal('🎯 KAFADAN İNFAZ!', 'MİĞFER UÇURULDU', 'bg-rose-600 border-amber-300');
                } else if (isAirborneKill) {
                    addScorePopup('HAVADAN İNFAZ!', 'text-sky-300');
                    showMedal('🦅 HAVADAN İNFAZ!', 'AKROBATİK VURUŞ', 'bg-sky-600 border-sky-200');
                } else {
                    addScorePopup('DÜŞMAN DEVİRİLDİ', 'text-amber-300');
                }

                if (player.streak > 0 && player.streak % 3 === 0) {
                    showMedal(`🔥 ${player.streak}x SERİ KATİL!`, 'KESİNTİSİZ GALİBİYET SERİSİ', 'bg-purple-700 border-amber-300');
                }

                addKillFeed('Sen_1600', weaponName, bot.name, true);

                // Let the final blow read on screen before bringing this combatant back.
                // The same six AI fighters respawn after the fall; no corpses accumulate.
                bot.dead = true;
                bot.hp = 0;
                bot.respawnTimer = 1.15;
                bot.fallDirection = bot.hitLeanSign;
                bot.label.style.display = 'none';
                bot.arenaTargetType = null;
                bot.arenaTargetId = null;
                bot.arenaAggroType = null;
                bot.arenaAggroUntil = 0;
            }
        }

