        // Pop enemy helmet into the air on Headshot!
        function popBotHelmet(bot) {
            if (!bot.hasHelmet) return;
            bot.hasHelmet = false;
            const helm = bot.mesh._parts.helmetGroup;
            helm.visible = false;

            const flyingHelm = helm.clone();
            flyingHelm.visible = true;
            flyingHelm.position.copy(bot.mesh.position).add(new THREE.Vector3(0, 2.75, 0));
            scene.add(flyingHelm);

            flyingHelmets.push({
                mesh: flyingHelm,
                vel: new THREE.Vector3((Math.random() - 0.5) * 6, 9 + Math.random() * 4, (Math.random() - 0.5) * 6),
                rotVel: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10),
                life: 2.2
            });
        }

