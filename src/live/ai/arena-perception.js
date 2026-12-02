        function arenaWorldBlockBetween(from, to) {
            const displacement = arenaAimTmp.copy(to).sub(from);
            const distance = displacement.length();
            if (distance <= 0.15) return false;
            arenaSightRay.set(from, displacement.multiplyScalar(1 / distance));
            arenaSightRay.near = 0.05;
            arenaSightRay.far = distance - 0.10;
            return arenaSightBlocked();
        }

        function arenaLineOfSight(bot, targetPos, targetIsPlayer) {
            return arenaCanSeeFrom(bot.mesh.position, targetPos, targetIsPlayer);
        }

        // Tactical vantage checks use the same world occlusion as real shots.
        function arenaCanSeeFrom(point, targetPos, targetIsPlayer) {
            const origin = arenaAimOrigin.set(point.x,point.y+1.8,point.z);
            const end = arenaAimTmp.copy(targetPos);
            end.y += targetIsPlayer ? 1.0 : 1.65;
            const direction = end.sub(origin), distance = direction.length();
            if (distance < 0.01) return true;
            arenaSightRay.set(origin, direction.multiplyScalar(1 / distance));
            arenaSightRay.near = 0.12;
            arenaSightRay.far = Math.max(0.12, distance - 0.55);
            return !arenaSightBlocked();
        }
