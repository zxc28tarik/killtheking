        function cullGrassChunks(root,viewCamera){
            const data=root.userData;
            viewCamera.updateMatrixWorld();
            data.viewProjection.multiplyMatrices(viewCamera.projectionMatrix,viewCamera.matrixWorldInverse);
            data.frustum.setFromProjectionMatrix(data.viewProjection);
            let visible=0,coarse=0;
            const tileSize=ArenaMeadowGrass.NEAR_TILE_SIZE,box=data.tileCullBox;
            for(const c of data.chunks){
                const broad=!c.bounds.isEmpty()&&data.frustum.intersectsBox(c.bounds);
                if(broad)coarse++;
                // OPT14: toroidal wrapping can put four world tiles far apart.
                // Test each actual padded tile, not the empty space between them.
                let mask=0,known=0;
                if(broad)for(let t=0;t<4;t++){
                    const tile=c.tiles[t];
                    if(!tile)continue;
                    known++;
                    box.min.set(tile.x-1,-1,tile.z-1);
                    box.max.set(tile.x+tileSize+1,2,tile.z+tileSize+1);
                    if(data.frustum.intersectsBox(box))mask|=1<<t;
                }
                const show=mask!==0;
                c.tileVisibilityMask=known===4?mask:null;
                c.simple.visible=show;c.detail.visible=show;
                if(show)visible++;
            }
            data.coarseVisibleChunks=coarse;data.seamChunksRejected=coarse-visible;
            data.visibleChunks=visible;return visible;
        }
