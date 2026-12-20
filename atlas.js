// Keep the transparent sprite sheets separate from the game logic.
// Rectangles refer to pixels in the original artist sheets.
const spriteBounds=[
 [69,40,215,253],[364,40,222,253],[667,40,218,253],[973,40,220,253],
 [42,333,268,270],[340,327,269,276],[640,333,270,270],[948,333,266,270],
 [67,655,199,237],[349,679,240,209],[668,697,222,168],[966,697,224,168],
 [36,971,270,228],[341,950,265,265],[644,953,266,252],[958,971,254,235]
]
const propBounds=[
 [29,113,388,263],[463,68,324,313],[842,80,396,302],
 [119,471,223,319],[478,483,297,288],[914,568,267,202],
 [120,961,208,155],[461,926,315,212],[921,938,215,190]
]
function surface(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c
}
const assets=new Map()
const sheets={}
async function loadSheet(key){
 const img=new Image()
 img.src=window.ironfieldArt?.[key]||'./'+key+'.webp'
 await img.decode()
 sheets[key]=img
}
// Crown Divide production atlases: regular 128 × 128 cells. The tank rows are
// Scout, Assault and Siege, the columns follow team order and every hull faces north.
const frames={"tanks":{"scout-violet":[0,0,128,128],"scout-cobalt":[128,0,128,128],"scout-crimson":[256,0,128,128],"scout-amber":[384,0,128,128],"assault-violet":[0,128,128,128],"assault-cobalt":[128,128,128,128],"assault-crimson":[256,128,128,128],"assault-amber":[384,128,128,128],"siege-violet":[0,256,128,128],"siege-cobalt":[128,256,128,128],"siege-crimson":[256,256,128,128],"siege-amber":[384,256,128,128]},"icons":{"map":[0,0,128,128],"radar":[128,0,128,128],"mine":[256,0,128,128],"shield":[384,0,128,128],"shell":[0,128,128,128],"dual":[128,128,128,128],"missile":[256,128,128,128],"homing":[384,128,128,128],"fuel":[0,256,128,128],"crate":[128,256,128,128],"radio":[256,256,128,128],"rank":[384,256,128,128]}}
const teamNames=['violet','cobalt','crimson','amber']
const hullFor=rank=>rank<=2?'scout':rank<=6?'assault':'siege'
const tankFrame=(team,rank)=>hullFor(rank)+'-'+teamNames[team]
async function loadAtlas(key){
 const img=new Image()
 img.src=window.ironfieldArt?.[key]||'./art/'+key+'.webp'
 await img.decode()
 sheets[key]=img
 // The dock uses the same atlases as CSS sprites.
 document.documentElement.style.setProperty('--'+key,'url("'+img.src+'")')
}
const artReady=Promise.all([...['vehicles','scenery'].map(loadSheet),...['tanks','icons'].map(loadAtlas)])
// Sprite caches are small canvases. Drop them all if a long session collects too many sizes.
function remember(key,make){
 if(!assets.has(key)){
  if(assets.size>320)assets.clear()
  assets.set(key,make())
 }
 return assets.get(key)
}
// High quality downsampling from the 128 px masters to the drawn size.
function art(sheet,name,size){
 return remember([sheet,name,size].join('/'),()=>{
  const c=surface(size,size),g=c.getContext('2d')
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(sheets[sheet],...frames[sheet][name],0,0,size,size)
  return c
 })
}
// Friendly mines reuse the mine icon with a green tint and an ally badge.
function allyMine(size){
 return remember('ally/'+size,()=>{
  const c=surface(size,size),g=c.getContext('2d')
  g.drawImage(art('icons','mine',size),0,0)
  g.globalCompositeOperation='source-atop'
  g.fillStyle='rgba(54,214,104,.62)';g.fillRect(0,0,size,size)
  g.globalCompositeOperation='source-over'
  const r=size*.2,x=size-r-1,y=r+1
  g.fillStyle='#0b2a17';g.beginPath();g.arc(x,y,r+1.5,0,Math.PI*2);g.fill()
  g.fillStyle='#bff5a0';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  g.strokeStyle='#0b2a17';g.lineWidth=Math.max(1.5,size/18)
  g.beginPath();g.moveTo(x-r*.5,y);g.lineTo(x-r*.1,y+r*.45);g.lineTo(x+r*.55,y-r*.45);g.stroke()
  return c
 })
}
function sprite(index,width,prop=false){
 const key=[index,width,prop].join('/')
 if(!assets.has(key)){
  const bounds=(prop?propBounds:spriteBounds)[index]
  // One source pixel represents two logical pixels on the battlefield.
  const w=Math.round(width/2),h=Math.round(w*bounds[3]/bounds[2])
  const c=surface(w,h),g=c.getContext('2d')
  g.imageSmoothingQuality='high'
  g.drawImage(sheets[prop?'scenery':'vehicles'],...bounds,0,0,w,h)
  assets.set(key,c)
 }
 return assets.get(key)
}
function stamp(g,image,x,y){
 g.imageSmoothingEnabled=false
 g.drawImage(image,Math.round(x)-image.width,Math.round(y)-image.height,image.width*2,image.height*2)
}
function chassis(t,w){
 const name=tankFrame(t.Team,t.Rank),base=art('tanks',name,w),step=Math.round((t.Tint??1)*16)
 if(step>=16)return base
 // Fuel is health: darken toward black at 10% using the snapshot Tint.
 return remember('t'+[name,w,step].join('-'),()=>{
  const c=surface(w,w),g=c.getContext('2d')
  g.drawImage(base,0,0)
  g.globalCompositeOperation='source-atop'
  g.fillStyle='rgba(0,0,0,'+(1-step/16)+')'
  g.fillRect(0,0,w,w)
  return c
 })
}
function shadow(g,x,y,r){
 g.fillStyle='#68360d59'
 g.beginPath();g.ellipse(x+3,y,r,r*.34,0,0,Math.PI*2);g.fill()
}
function brackets(g,x,y,r){
 for(const dx of [-1,1])for(const dy of [-1,1]){
  g.save();g.translate(x,y);g.scale(dx,dy)
  for(const [n,c] of [[0,'#291b27'],[2,'#fffdf1']]){
   const len=Math.round(r*.55)
   g.fillStyle=c
   g.fillRect(r-len+n,r-6+n,len-2*n,7-2*n)
   g.fillRect(r-6+n,r-len+n,7-2*n,len-2*n)
  }
  g.restore()
 }
}
function drawTank(g,x,y,t,own=false,w=43){
 const v=t.Facing
 const theta=v&&(v.X||v.Y)?Math.round(Math.atan2(v.X,-v.Y)*4/Math.PI)*Math.PI/4:0
 // Siege and Assault hulls read slightly larger than Scouts.
 const size=Math.round(w*[1.18,1.3,1.36][t.Rank<=2?0:t.Rank<=6?1:2])
 shadow(g,x,y+w*.39,w*.48)
 g.save()
 g.translate(x,y)
 g.rotate(theta)
 g.imageSmoothingEnabled=true
 g.drawImage(chassis(t,size),-size/2,-size/2)
 g.restore()
 // A visible team pip remains at low fuel.
 if((t.Tint??1)<.33){
  g.fillStyle=palette[t.Team];g.fillRect(x-8,y+19,16,4)
 }
 if(own)brackets(g,x,y,Math.round(w*.71))
}
