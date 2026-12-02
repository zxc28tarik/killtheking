        function updateArenaBotNameplate(bot,distToPlayer) {
                // Project bot nameplate in place without temporary frame allocations.
                const projected = distToPlayer<75 ? botHeadProjection.set(
                    bot.mesh.position.x, bot.mesh.position.y + 3.4,
                    bot.mesh.position.z).project(camera):null;
                if (projected && projected.z < 1.0) {
                    const sx = (projected.x * 0.5 + 0.5) * window.innerWidth;
                    const sy = (-projected.y * 0.5 + 0.5) * window.innerHeight;
                    bot.label.style.display = 'flex';
                    bot.label.style.left = `${sx}px`;
                    bot.label.style.top = `${sy}px`;
                    bot.hpFill.style.width = `${Math.max(0, (bot.hp / bot.maxHp) * 100)}%`;
                } else {
                    bot.label.style.display = 'none';
                }
        }

