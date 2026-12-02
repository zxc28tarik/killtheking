
/* Kill the King - balanced 8-squad command battle; browser and Node compatible.
 * Both armies field 10 musketeers, 25 pikemen, 15 archers and 20 swordsmen.
 * Player can command either team; seven other commanders use varied AI.
 */
(function(root,factory){
 const api=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.ArenaArmyBattle=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
