        const nativeSiegeTowerCollisions=[
          nativeSiegeAabb(25.9,3.8,-62,.42,7.6,8),
          nativeSiegeAabb(30.1,3.8,-62,.42,7.6,8)
        ];
        const nativeSiegeTowerRamps=[
          {minX:26.25,maxX:29.75,minZ:-54.5,maxZ:-46.4,
            startY:0,endY:8.05,dir:'S'},
          {minX:26.25,maxX:29.75,minZ:-46.4,maxZ:-37.6,
            startY:8.05,endY:8.05,dir:'S'},
          {minX:26.25,maxX:29.75,minZ:-37.6,maxZ:-28.5,
            startY:8.05,endY:0,dir:'S'}
        ];
        // The existing FFA/Meadow/G5.4 sources retain their own original castle geometry.
