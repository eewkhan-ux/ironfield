// Everything that grows with new content lives here as plain lists.
// See docs/Extending.md before adding a map, weapon, pickup or shortcut.

// Factions, in the server's team order.
const palette=['#c141ff','#127aff','#ff3037','#ff9c15']
const teams=['Violet','Cobalt','Crimson','Amber']
// Ranks, lowest first. Must match Ranks in battle/.
const rank=['Recruit','Private','Corporal','Sergeant','Lieutenant','Captain','Major','Colonel','General','Field Marshal']

// Solo maps. Key is the play mode that the simulation expects.
const soloMaps=[
 {key:'training',name:'Dust Range',about:'Solo practice against 12 bots. Try landscape mode. Your tank resets when you leave, your results stay on the leaderboard.'},
 {key:'crown',name:'Crown Divide',about:'Solo practice on the 96 × 96 Crown Divide map against 12 bots. Full ranks. Your tank resets when you leave, your results stay on the leaderboard.',streamed:true}
]
// Ranked and training buttons for a tank in the multiplayer hangar.
const onlineMaps=[
 {key:'competitive',name:'Competitive',cls:'gold'},
 {key:'crown',name:'Crown Divide',cls:'gold'},
 {key:'training',name:'Train',training:true}
]
// Worlds with painted map chunks, by map name.
const streamed={'Crown Divide':'world/crown/'}
// The key matches the server's weapon key and the icon name in the atlas.
// by completes the sentence "Destroyed by Vega ...".
const weapons=[
 {key:'shell',label:'Shell',by:'with a shell'},
 {key:'dual',label:'Dual',gear:'Dual',by:'with dual shells'},
 {key:'missile',label:'Missile',gear:'Missile',by:'with a missile'},
 {key:'homing',label:'Homing',gear:'Homing',by:'with a homing missile'}
]
const defaultWeapon=weapons[0].key
const otherCauses={mine:'with a mine',fuel:''}
const causeText=c=>weapons.find(w=>w.key===c)?.by??otherCauses[c]??''
// How pickups and mines look on the battlefield.
const pickupArt={
 fuel:{icon:'fuel',size:40},
 crate:{icon:'crate',size:44},
 mine:{icon:'mine',size:36},
 safe:{icon:'mine',size:36,ally:true}
}
// Rounds left for a weapon, or null when unlimited.
const roundsLeft=(gear,key)=>{const w=weapons.find(w=>w.key===key);return w?.gear?gear[w.gear]:null}
