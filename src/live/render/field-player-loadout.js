        function updateFieldPlayerLoadoutVisual() {
            // Third-person field loadout really draws the carried sword.
            const fieldModel=fieldPlayerClassModels[player.classIdx];
            if(fieldModel?.userData.fieldDrawnSword){
                const drawn=meadowBattleMode&&player.quickMeleeTime>0;
                fieldModel.userData.fieldDrawnSword.visible=drawn;
                fieldModel.userData.fieldPrimaryWeapon.visible=!drawn;
                if(fieldModel.userData.fieldScabbard)
                    fieldModel.userData.fieldScabbard.visible=!drawn;
            }
        }

