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
