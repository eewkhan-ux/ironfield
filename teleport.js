// World map input. Hover or slide inspects, a click or tap teleports at once.
const SLIDE=10
let press=null
function mapTile(e,lift=0){
 const [x,y]=locationOnField(e),s=480/land.length
 const X=Math.floor((x-292)/s),Y=Math.floor((y-12-lift)/s)
 return X<0||Y<0||X>=land[0].length||Y>=land.length?null:{X,Y}
}
// The server decides. This preview uses the same cost formula.
function plan({X,Y}){
 const full=.95*(frame.Capacity||1000),side=Math.max(land.length,land[0].length)-1
 const cost=Math.min(full,full*Math.hypot(me.X-X,me.Y-Y)/side)
 return {X,Y,cost,ok:cost<frame.Self.Fuel}
}
function inspect(e){
 // Lift the point above the finger while sliding.
 const p=mapTile(e,e.pointerType==='touch'?44:0)
 if(!p)return
 const reach=20*land.length/480,far=t=>Math.hypot(t.X-p.X,t.Y-p.Y)
 const near=[...frame.Tanks].sort((a,b)=>far(a)-far(b))[0]
 focusId=near&&far(near)<=reach?near.ID:0
 aim=p;render()
}
function teleport(e){
 const p=mapTile(e)
 if(!p)return
 if(!plan(p).ok){aim=p;focusId=0;say('Not enough fuel to teleport there');render();return}
 send('jump',p)
 openPanel('')
}
function mapDown(e){press={x:e.clientX,y:e.clientY,slid:false}}
function mapMove(e){
 if(press&&e.pointerType!=='mouse'&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>SLIDE)press.slid=true
 if(e.pointerType==='mouse'||press?.slid)inspect(e)
}
function mapUp(e){
 const tap=press&&!press.slid
 press=null
 if(tap)teleport(e)
}
