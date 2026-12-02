        const toggleThirdPerson = window.toggleThirdPerson = function() {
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

