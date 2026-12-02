        const selectClass = window.selectClass = function(idx) {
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

