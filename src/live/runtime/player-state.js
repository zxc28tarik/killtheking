        // ============================================================================
        // 6. PLAYER STATE & KRUNKER SLIDE-HOPPING / ABILITY MECHANICS
        // ============================================================================
        // Declared before initial selectClass(3) to avoid pre-init TDZ.
        let arenaClock = 0;
        const player = {
            pos: new THREE.Vector3(0, 2.5, 28),
            vel: new THREE.Vector3(0, 0, 0),
            yaw: 0,
            pitch: 0,
            standHeight: 2.35,
            crouchHeight: 1.35,
            currentHeight: 2.35,
            radius: 0.75,
            onGround: false,
            isSliding: false,
            isThirdPerson: false,
            walkCycle: 0,
            // TPS pose is visual-only; movement/collisions stay in player physics.
            tpsMotionState: ArenaCharacterMotion.createState(),
            hp: 100,
            maxHp: 100,
            classIdx: 3, // Starts as 1600 Musketeer
            ammo: 1,
            isReloading: false,
            reloadTimer: 0,
            attackCooldown: 0,
            attackAnimTime: 0,
            comboStep: 0,
            // Bow drawing
            isDrawingBow: false,
            bowCharge: 0,
            bowDrawSeconds: 0,
            // Persistent across mid-round class switches: switching cannot reload early.
            lastBowShotAt: -Infinity,
            lastMusketShotAt: -Infinity,
            // Right-Click / Secondary Ability States
            isRMBDown: false,
            isShielding: false,
            shieldParryTime: 0,
            shieldParryCooldown: 0,
            parries: 0,
            abilityCooldown: 0,
            quickMeleeTime: 0,
            // Camera Feel (Sway & Shake)
            swayX: 0,
            swayY: 0,
            shakeIntensity: 0,
            weaponKick: 0,
            weaponTilt: 0,
            cameraImpactPitch: 0,
            cameraImpactYaw: 0,
            // Stats
            kills: 0,
            deaths: 0,
            streak: 0,
            bhopChain: 0
        };

        const keys = {};
        let activeWeaponSwing = null;
        let pendingMusketReload = null;
        let damageOverlayTimeout = null;
        let lastWeaponSwingRaycasts = 0;
        let isGameActive = false;
        let arenaMode = 'ffa'; // Default stays the approved everyone-vs-everyone mode.
        let arenaMap = 'castle'; // Original castle remains the default.
        let meadowBattleMode = false; // Existing native G5.4 army gameplay.
        let nativeSiegeMode = false; // SAME gameplay, castle siege map + equipment.
        let meadowBattleState = null;
        let meadowBattleVisual = null;
        let meadowBattleHudTimer = 0;
        // The player's selected class chooses their *own* blue troop unit.
        const armyTypeByClass=['sword','pike','bow','musket'];
        let meadowArmySelectedOrder='hold';

        let mouseSensitivity = gameSettings.sensitivity;
        let playerCharGroup = null;
        const playerClassModels = [];
        const fieldPlayerClassModels = [];

        window.toggleThirdPerson = function() {
            invalidateIdleScene();
            player.isThirdPerson = !player.isThirdPerson;
            player.tpsMotionState = ArenaCharacterMotion.createState();
            weaponHolder.visible = !player.isThirdPerson;
            if (playerCharGroup) {
                playerCharGroup.visible = player.isThirdPerson;
            }
            const statusEl = document.getElementById('hud-status-badge');
            if (statusEl) {
                statusEl.textContent = player.isThirdPerson ? '🎥 3. ŞAHIS (TPS)' : 'HAZIR';
            }
        };

        function syncFieldPolearmVisual(){
            const p=viewmodels[1]?.userData.fieldPolearm;
            if(!p)return;
            const field=meadowBattleMode;
            p.shaft.scale.y=field?1.35:1;
            p.shaft.position.z=field?-1.36:-.98;
            const dz=field?-0.85:0;
            p.socketCollar.position.z=-1.86+dz;
            p.tassel.position.z=-1.74+dz;
            p.halberdAxe.position.z=-1.96+dz;
            p.rearFluke.position.z=-1.96+dz;
            p.tip.position.z=-2.28+dz;
            p.spearVisualTip.position.z=-2.59+dz;
        }
        window.selectClass = function(idx) {
            // Switching class mid battle would illegally grant a second squad.
            if(meadowBattleMode && arenaMatch.phase==='playing')return;
            if(meadowBattleMode&&idx===0)idx=1;
            invalidateIdleScene();
            activeWeaponSwing = null;
            player.tpsMotionState = ArenaCharacterMotion.createState();
            player.classIdx = idx;
            const cls = CLASSES[idx];
            // Preserve the current health fraction when switching during a match.
            const healthFraction = player.maxHp > 0
                ? Math.max(0,Math.min(1,player.hp/player.maxHp)) : 1;
            player.maxHp = cls.maxHp;
            player.hp = isGameActive ? healthFraction*cls.maxHp : cls.maxHp;
            player.isReloading = false;
            player.reloadTimer = 0;
            // Per-weapon shot stamps enforce 4/15s even after class switching.
            // YT-02A: class switching cannot erase an outstanding attack recovery.
            // Only the new-round reset owns these timers.
            player.isDrawingBow = false;
            player.bowCharge = 0;
            player.bowDrawSeconds = 0;
            player.isShielding = false;
            player.shieldParryTime = 0;
            // Keep the parry cooldown even when the shield is put away.
            player.ammo = ArenaWeaponBalance.ready(player.lastMusketShotAt, arenaClock, 'musket') ? 1 : 0;
            if (idx === 3 && player.ammo === 0) {
                player.isReloading = true;
                player.reloadTimer = Math.max(0, ArenaWeaponBalance.SHOT_INTERVAL.musket -
                    (arenaClock - player.lastMusketShotAt));
            }

            player.lastReloadStep = 1;
            document.getElementById('reload-indicator').classList.toggle('hidden',
                !(idx === 3 && player.isReloading));
            document.getElementById('bow-charge-ui').classList.add('hidden');
            document.getElementById('shield-overlay').style.opacity = '0';
            document.getElementById('ads-overlay').style.opacity = '0';

            for (let i = 0; i < 4; i++) {
                if (viewmodels[i]) viewmodels[i].visible = (i === idx);
                if (playerClassModels[i]) playerClassModels[i].visible = (i === idx && (!meadowBattleMode||i===0));
                if (fieldPlayerClassModels[i]) fieldPlayerClassModels[i].visible = (i===idx&&meadowBattleMode);
            }
            syncFieldPolearmVisual();
            updateHUD();
        };

        // FIT03a: write HUD text/class only when the visible value changes.
        function setHudText(el,value) {
            const text=String(value);
            if(el.textContent!==text)el.textContent=text;
        }
        function setHudClass(el,value) {
            if(el.className!==value)el.className=value;
        }
        let lastHudWeaponIcon=null;
        function updateHUD() {
            const cls = CLASSES[player.classIdx];
            setHudText(document.getElementById('hud-hp-text'),`${Math.ceil(player.hp)} / ${player.maxHp}`);
            const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
            const hpBar = document.getElementById('hud-hp-bar');
            const hpWidth=`${hpPct}%`;
            if(hpBar.style.width!==hpWidth)hpBar.style.width=hpWidth;
            setHudClass(hpBar,`h-full transition-all duration-150 ${hpPct > 55 ? 'bg-lime-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'}`);

            setHudText(document.getElementById('hud-class-name'),cls.name);
            const shortTips=meadowBattleMode?
                ['','F: Mızrak hücumu · V: Kılıç','Yay · F/V: Kılıç','Tüfek · R: Doldur · F/V: Kılıç']:
                ['Sağ tık: Kalkan','Sağ tık: Hücum · Hız hasarı','Sol tık basılı: Yayı ger','Sağ tık: Nişan · R: Doldur'];
            setHudText(document.getElementById('hud-class-tip'),shortTips[player.classIdx]);
            if(lastHudWeaponIcon!==cls.svgIcon){
                document.getElementById('hud-weapon-icon').innerHTML=cls.svgIcon;
                lastHudWeaponIcon=cls.svgIcon;
            }

            if (cls.id === 3) {
                setHudText(document.getElementById('hud-ammo'),player.isReloading
                    ? 'Dolduruluyor…'
                    : `${meadowBattleMode?'':'Mermi '}${player.ammo} / 1${meadowBattleMode?' · Kılıç [V]':''}`);
            } else {
                setHudText(document.getElementById('hud-ammo'),['Kılıç','Kargı','Yay'][player.classIdx]+(meadowBattleMode?' + Kılıç [V]':''));
            }

            // Ability status badge
            const abilBadge = document.getElementById('hud-ability-badge');
            if (player.abilityCooldown > 0) {
                setHudText(abilBadge,`Yetenek · ${player.abilityCooldown.toFixed(1)} sn`);
                setHudClass(abilBadge,'text-[11px] font-extrabold bg-slate-800 text-gray-400 border border-white/10 px-2 py-0.5 rounded krunker-text');
            } else {
                const labels = [
                    'F · Kalkan çarpması',
                    'F · Kargı hücumu',
                    'F · Hançer',
                    'F · Süngü / hançer'
                ];
                setHudText(abilBadge,labels[player.classIdx]);
                setHudClass(abilBadge,'text-[11px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded krunker-text');
            }

            setHudText(document.getElementById('hud-kills'),player.kills);
            setHudText(document.getElementById('hud-deaths'),player.deaths);
            setHudText(document.getElementById('hud-streak'),player.streak);
            const streakNode=document.getElementById('kiss-arena-streak');
            const zeroStreak=String(player.streak===0);
            if(streakNode.dataset.kissZeroStreak!==zeroStreak)streakNode.dataset.kissZeroStreak=zeroStreak;
        }

        selectClass(3);

