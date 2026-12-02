        // Build Player's Own 3D Character Model for [P] Third-Person Camera View!
        function buildPlayerThirdPersonCharacters() {
            playerCharGroup = new THREE.Group();
            playerCharGroup.visible = false;
            const playerProfiles = [
                { role: 'knight', color: 0xd97706 },
                { role: 'pikeman', color: 0x0284c7 },
                { role: 'archer', color: 0x16a34a },
                { role: 'musket', color: 0xb91c1c }
            ];
            playerProfiles.forEach((prof, idx) => {
                const m = createBotMesh(prof);
                m.visible = (idx === player.classIdx);
                playerCharGroup.add(m);
                playerClassModels.push(m);
                if(idx>0){
                    const field=createBotMesh({...prof,fieldKit:true,fieldPlayer:true});
                    field.visible=false;
                    playerCharGroup.add(field);
                    fieldPlayerClassModels[idx]=field;
                }
            });
            scene.add(playerCharGroup);
        }
        buildPlayerThirdPersonCharacters();

