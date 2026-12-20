const palette=['#c141ff','#127aff','#ff3037','#ff9c15']
const teams=['Violet','Cobalt','Crimson','Amber']
const rank=['Recruit','Private','Corporal','Sergeant','Lieutenant','Captain','Major','Colonel','General','Field Marshal']
const ink='#062532',gold='#ffcf68'
const ctx=document.querySelector('#field').getContext('2d')
function shade(color,f){
 const value=parseInt(color.slice(1),16)
 return 'rgb('+[16,8,0].map(i=>Math.round((value>>i&255)*f)).join(',')+')'
}
let scene
function cover(team){
 const g=document.querySelector('#cover').getContext('2d')
 if(!scene)scene=bake(['##....#..~.', '.##......~.', '.........=.', '.......#.~.', '#.....##.~.', '##....#..~.'])
 g.imageSmoothingEnabled=false
 g.drawImage(scene,0,0,250,135,0,0,500,270)
 drawTank(g,249,140,{Team:team,Tint:1,Rank:1},true,92)
 drawTank(g,68,178,{Team:(team+1)%4,Tint:1,Rank:0,Facing:{X:1,Y:0}},false,36)
 g.imageSmoothingEnabled=true
 g.drawImage(art('icons','fuel',40),138,77)
 g.drawImage(art('icons','crate',48),371,62)
 for(let i=0;i<3;i++)g.drawImage(art('icons','mine',30),76+i*34,214)
}
function tactical(f,land,origin){
 const px=p=>(p.X-origin.x)*56+28,py=p=>(p.Y-origin.y)*56+28
 drawLand(ctx,land,origin)
 for(const p of f.Route||[]){
  ctx.fillStyle='#785227';ctx.fillRect(px(p)-5,py(p)-5,10,10)
  ctx.fillStyle='#fffada';ctx.fillRect(px(p)-3,py(p)-3,6,6)
 }
 for(const p of f.Items){
  const size=p.Kind==='fuel'?40:p.Kind==='crate'?44:36
  const icon=p.Kind==='safe'?allyMine(size):art('icons',p.Kind==='fuel'?'fuel':p.Kind==='crate'?'crate':'mine',size)
  shadow(ctx,px(p),py(p)+13,17)
  ctx.imageSmoothingEnabled=true
  ctx.drawImage(icon,px(p)-size/2,py(p)-size/2)
 }
 for(const t of f.Tanks)drawTank(ctx,px(t),py(t),t,t.ID===f.ID)
 effects(ctx,px,py)
}
let mapCache,oldOverview
// The overview is one small canvas: 5 px per tile for 48 × 48 maps, 480 px for larger ones.
function worldTexture(land){
 const n=land.length,side=Math.max(240,Math.min(480,n*5)),out=surface(side,side),g=out.getContext('2d')
 const im=g.createImageData(side,side),cols={'#':0x79b978,'~':0x092850,'=':0xc8bc7b}
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const t=land[Math.floor(y*n/side)][Math.floor(x*n/side)]
  const h=Math.sin(x*.15+Math.sin(y*.18))+Math.cos(y*.114+Math.cos(x*.07))+.18*noise(x,y)
  const c=cols[t]??(h>1.43?0x5dae75:h>1?0x4b9f66:h<-.92?0x367654:0x38875b),k=(y*side+x)*4
  im.data[k]=c>>16;im.data[k+1]=c>>8&255;im.data[k+2]=c&255;im.data[k+3]=255
 }
 g.putImageData(im,0,0)
 // Streamed worlds replace the sketch with the painted overview, then drop the image.
 const base=streamed[worldName]
 if(base)fetch(base+'map.json').then(r=>r.json()).then(m=>decode(base+m.overview)).then(img=>{
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(img,0,0,side,side);img.close?.()
  if(mode==='map')render()
 }).catch(()=>{})
 return out
}
function overview(f,land,origin,focus,jump){
 if(oldOverview!==land){mapCache=worldTexture(land);oldOverview=land}
 const n=land.length,s=480/n
 strip(ctx,1064,504)
 plate(ctx,283,3,498,498)
 ctx.imageSmoothingEnabled=false
 ctx.imageSmoothingEnabled=mapCache.width>=480
 ctx.drawImage(mapCache,292,12,480,480)
 ctx.strokeStyle=palette[me.Team];ctx.lineWidth=3;ctx.strokeRect(292+s*origin.x,12+s*origin.y,19*s,9*s)
 const label=(x,y,v,c='#ffefd2',z=3)=>pixel(ctx,v,x,y,z,c)
 label(32,95,'WORLD MAP',gold,4);label(32,143,(f.Map||f.Mode)+'  '+n+'X'+n,'#96d4da',2)
 label(32,214,'TAP A CONTACT',undefined,2);label(32,241,'SLIDE TO INSPECT',undefined,2)
 label(32,309,'SELECT OPEN LAND',undefined,2);label(32,337,'TO PLAN A JUMP',undefined,2)
 if(!f.Tanks.some(t=>t.ID===focus)&&!jump){
  label(820,196,'CONTACTS',gold,3)
  label(820,239,f.Tanks.length+' TANKS',undefined,3)
 }
 for(const t of f.Tanks){
  const x=292+(t.X+.5)*s,y=12+(t.Y+.5)*s,r=Math.max(4,Math.round(s*.7))
  ctx.fillStyle=t.ID===f.ID?'white':ink;ctx.fillRect(x-r,y-r,2*r,2*r)
  ctx.fillStyle=palette[t.Team];ctx.fillRect(x-r+2,y-r+2,2*r-4,2*r-4)
  ctx.fillStyle=shade(palette[t.Team],t.Tint);ctx.fillRect(x-r+3,y-r+3,2*r-6,2*r-6)
  if(t.ID===focus){
   brackets(ctx,x,y,18)
   drawTank(ctx,918,153,t,false,114)
   label(805,260,t.Name,undefined,t.Name.length>12?2:3)
   label(805,301,rank[t.Rank],gold,2)
   t.Awards.split(' + ').forEach((a,i)=>label(805,340+i*23,a,'#a9d8d7',2))
  }
 }
 if(jump){
  brackets(ctx,292+(jump.X+.5)*s,12+(jump.Y+.5)*s,16)
  label(815,126,'JUMP',gold,4);label(815,187,jump.X+' , '+jump.Y)
  label(815,246,'COST   '+jump.cost.toFixed(1),undefined,2);label(815,280,'LEFT   '+(f.Self.Fuel-jump.cost).toFixed(1),undefined,2)
  if(!jump.ok)label(815,338,'UNAVAILABLE','#ff9784',2)
  // Magnified destination preview for finger precision on large maps.
  const k=11,side=mapCache.width/n,box=132,x0=842,y0=362
  ctx.fillStyle='#02131c';ctx.fillRect(x0-4,y0-4,box+8,box+8)
  ctx.imageSmoothingEnabled=false
  ctx.drawImage(mapCache,(jump.X-5)*side,(jump.Y-5)*side,k*side,k*side,x0,y0,box,box)
  ctx.strokeStyle=jump.ok?gold:'#ff9784';ctx.lineWidth=3;ctx.strokeRect(x0+5*box/k,y0+5*box/k,box/k,box/k)
 }
}
