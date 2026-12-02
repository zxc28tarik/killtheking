        function spawnBots() {
            BOT_PROFILES.forEach((profile, i) => {
                const mesh = createBotMesh(profile);
                const spawnList = profile.preferWall ? RAMPART_SPAWNS : COURTYARD_SPAWNS;
                const sp = spawnList[i % spawnList.length];
                const initialNode = navigator.nearest(sp);
                if (initialNode) mesh.position.set(initialNode.x, initialNode.y, initialNode.z);
                else mesh.position.copy(sp);
                scene.add(mesh);

                const label = document.createElement('div');
                label.className = 'absolute -translate-x-1/2 -translate-y-full flex flex-col items-center pointer-events-none';
                label.innerHTML = `
                    <div class="text-[11px] font-extrabold text-white krunker-text whitespace-nowrap mb-0.5">
                        ${profile.name} <span class="text-amber-300">[${profile.weapon}]</span>
                    </div>
                    <div class="w-14 h-2 bg-black/85 border border-black rounded-sm overflow-hidden p-[1px]">
                        <div class="bot-hp-fill h-full bg-rose-500 transition-all duration-75" style="width: 100%;"></div>
                    </div>
                `;
                worldLabelsContainer.appendChild(label);

                const botObj = {
                    id: i,
                    teamId: ArenaTeams.teamForBot(i),
                    name: profile.name,
                    role: profile.role,
                    weapon: profile.weapon,
                    preferWall: profile.preferWall,
                    range: profile.range,
                    speed: profile.speed,
                    damage: profile.damage,
                    hp: 100,
                    maxHp: 100,
                    hasHelmet: true,
                    mesh,
                    label,
                    hpFill: label.querySelector('.bot-hp-fill'),
                    vel: new THREE.Vector3(),
                    targetPoint: (profile.preferWall ? RAMPART_SPAWNS : COURTYARD_SPAWNS)[(i + 2) % 5].clone(),
                    navPath: [],
                    navGoal: null,
                    navRefresh: 0,
                    navStuck: 0,
                    navRecovery: ArenaBotRecovery.create(),
                    navLastPosition: mesh.position.clone(),
                    tacticMode: 'patrol', tacticGoal: null, tacticTargetKey: null,
                    tacticLastTarget: null, tacticRefresh: 0,
                    attackTimer: 0.85 + Math.random() * 0.75,
                    lastRangedShotAt: -Infinity,
                    staggerTime: 0,
                    meleeWindup: 0,
                    rangedWindup: 0,
                    windupTargetKey: null,
                    guardTime: 0,
                    guardParryTime: 0,
                    guardCooldown: 0,
                    guardFacingYaw: 0,
                    guardAttempts: 0,
                    duel: ArenaBotDuel.create(),
                    walkCycle: Math.random() * 10,
                    motionState: ArenaCharacterMotion.createState(Math.random() * Math.PI * 2),
                    strikePoseTime: 0,
                    hitFlashTimer: 0,
                    hitReactionTime: 0,
                    underFireUntil: 0,
                    hitLeanSign: 1,
                    dead: false,
                    respawnTimer: 0,
                    fallDirection: 1,
                    // Free-for-all arena: independent opponents, not a player-only pursuit.
                    arenaTargetType: null,
                    arenaTargetId: null,
                    arenaLockTime: 0,
                    brainTargetRefresh: 0,
                    arenaAggroType: null,
                    arenaAggroId: null,
                    arenaAggroUntil: 0,
                    arenaKills: 0,
                    arenaDeaths: 0
                };

                mesh.traverse(child => {
                    if (child.isMesh) child.userData.botIndex = i;
                });

                bots.push(botObj);
            });
        }
        spawnBots();

