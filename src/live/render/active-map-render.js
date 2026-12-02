        let siegeArmyVisibility=null,siegeArmyVisibilityOwner=null;
        let meadowArmyVisibility=null,meadowArmyVisibilityOwner=null;
        let meadowGrassDrawCompaction=null,meadowGrassDrawOwner=null;
        function renderActiveMap(){
            if(nativeSiegeMode&&meadowBattleVisual?.group.visible&&meadowBattleState){
                if(siegeArmyVisibilityOwner!==meadowBattleVisual){
                    siegeArmyVisibility=createSiegeArmyVisibility(THREE,meadowBattleVisual);
                    siegeArmyVisibilityOwner=meadowBattleVisual;
                }
                try{
                    siegeArmyVisibility.prepare(meadowBattleState,camera);
                    renderer.render(scene,camera);
                }finally{siegeArmyVisibility.restore();}
                return;
            }
            if(!meadowBattleMode||nativeSiegeMode||!meadowBattleVisual?.group.visible||!meadowBattleState){
                renderer.render(scene,camera);return;
            }
            if(meadowArmyVisibilityOwner!==meadowBattleVisual){
                meadowArmyVisibility=createMeadowArmyVisibility(THREE,meadowBattleVisual);
                meadowArmyVisibilityOwner=meadowBattleVisual;
            }
            let grass=null;
            if(meadowDenseGrass?.visible&&ktkMeshyGrassHero?.visible){
                cullGrassChunks(meadowDenseGrass,camera);
                if(meadowGrassDrawOwner!==meadowDenseGrass){
                    meadowGrassDrawCompaction=createGrassDrawCompaction(THREE,meadowDenseGrass);
                    meadowGrassDrawOwner=meadowDenseGrass;
                }
                grass=meadowGrassDrawCompaction;
            }
            try{
                if(grass)grass.prepare();
                try{
                    meadowArmyVisibility.prepare(meadowBattleState,camera);
                    renderer.render(scene,camera);
                }finally{meadowArmyVisibility.restore();}
            }finally{if(grass)grass.restore();}
        }
        window.ktkMeadowArmyVisibilityStatus=()=>meadowArmyVisibility?.status()??null;
        window.ktkMeadowGrassDrawStatus=()=>meadowGrassDrawCompaction?.status()??null;
        window.ktkSiegeArmyVisibilityStatus=()=>siegeArmyVisibility?.status()??null;
