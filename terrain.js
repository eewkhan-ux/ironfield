// Bake the whole island at half-resolution once so terrain never slides on camera pans.
function noise(x,y){
 let v=Math.imul(x,374761393)+Math.imul(y,668265263)
 v=Math.imul(v^(v>>>13),1274126177)
 return ((v^(v>>>16))>>>0)/4294967296
}
const sand=['#db8637','#e8903a','#f49d41','#ffab43','#ffb94e','#ffc457','#ffd371','#ffdc83']
const surf=['#86533f','#af6d43','#dc9950','#a5684a','#603939','#fffcbf','#89e9df','#38c7c2','#14aeb5','#0a989f','#04838e','#087882']
function shore(map,x,y){
 const u=x/28,v=y/28,tx=Math.floor(u),ty=Math.floor(v)
 const wet=(a,b)=>['~','='].includes(map[b]?.[a])
 const water=wet(tx,ty)
 let depth=1
 for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){
  if(i<0||j<0||i>=map[0].length||j>=map.length||wet(i,j)===water)continue
  const a=Math.max(i-u,u-i-1,0),b=Math.max(j-v,v-j-1,0)
  depth=Math.min(depth,a*a+b*b)
 }
 const edge=(water?1:-1)*Math.sqrt(depth)*28+Math.sin(y*.21+x*.14)*1.5+noise(x,y)*1.7
 if(edge< -5)return -1
 if(edge< -1)return Math.floor(noise(x>>1,y>>1)*4)
 if(edge<2)return 4
 if(edge<6)return Math.floor(edge+3)
 return Math.min(11,Math.floor(8+edge/9+noise(x>>1,y>>1)*1.5))
}
function paintGround(g,map){
 const w=g.canvas.width,h=g.canvas.height,im=g.createImageData(w,h)
 const rgb=arr=>arr.map(c=>parseInt(c.slice(1),16))
 const base=rgb(sand),water=rgb(surf)
 const near=map.map((row,j)=>[...row].map((_,i)=>map.slice(Math.max(0,j-1),j+2).some(r=>/[~=]/.test(r.slice(Math.max(0,i-1),i+2)))))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const streak=y+.37*x+3*Math.sin(x*.048+y*.069)
  const dune=Math.sin(streak*.44)+.52*Math.sin(streak*.86+x*.045)+.55*Math.cos(x*.09-y*.13)
  const grain=noise(x,y)+noise(x>>1,y)-1
  const value=Math.floor(4.3+dune*.89+grain*1.94+.65*(noise(x>>3,y>>3)-.5))
  const e=near[Math.floor(y/28)][Math.floor(x/28)]?shore(map,x,y):-1
  const c=e>=0?water[e]:base[Math.min(7,Math.max(0,value))]
  const k=(y*w+x)*4
  im.data[k]=c>>16;im.data[k+1]=(c>>8)&255;im.data[k+2]=c&255;im.data[k+3]=255
 }
 g.putImageData(im,0,0)
}
function bridge(g,x,y,left,right){
 const block=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+b,w,h)}
 block(0,6,56,51,'#103642aa')
 block(0,4,56,46,'#301e23')
 for(let i=0;i<56;i+=8){
  block(i,6,7,42,i%16?'#b36335':'#cf8140')
  block(i,6,2,42,'#f7b359');block(i+4,13+i%9,1,19,'#935030')
 }
 for(const k of [4,45]){
  block(0,k-1,56,6,'#3c2026');block(0,k,56,3,'#995032');block(0,k,56,1,'#ffe286')
  for(const i of [left?5:25,right?43:25]){
   block(i-2,k-6,12,15,'#352030');block(i,k-4,8,12,'#9a4e33')
   block(i+1,k-4,5,12,'#ce7836');block(i,k-4,8,4,'#ffd67c')
  }
 }
}
function bake(map){
 const c=surface(map[0].length*28,map.length*28),g=c.getContext('2d')
 paintGround(g,map)
 g.scale(.5,.5)
 const rock=(x,y)=>map[y]?.[x]==='#'
 for(let j=0;j<map.length;j++)for(let i=0;i<map[j].length;i++){
  const k=map[j][i],x=i*56+28,y=j*56+28
  const n=noise(i+63,j+22),m=noise(j,i+17)
  const prop=(id,w,xx,yy)=>stamp(g,sprite(id,w,true),xx,yy)
  if(k==='=')bridge(g,x-28,y-28,map[j][i-1]!=='=',map[j][i+1]!=='=')
  if(k==='.'&&map[j][i+1]==='~'&&m<.64)prop(6,38,x+23,y+8)
  if(k==='.'&&map[j][i-1]==='~'&&m>.26)prop(6,34,x-22,y-9)
  if(k==='.'){
   if(n<.13)prop(6,18+m*22,x-7,y+10)
   else if(n<.18)prop(5,23,x+8,y+7)
   else if(n<.21)prop(8,22,x-10,y-9)
   else if(n<.247)prop(3,32,x+9,y-11)
   else if(n<.254)prop(7,30,x,y)
  }
  if(k!=='#')continue
  if(rock(i-1,j))prop(0,58,x-28,y-2)
  if(rock(i,j-1))prop(0,67,x,y-29)
  if(rock(i-1,j-1))prop(0,56,x-29,y-27)
  if(rock(i+1,j-1))prop(0,54,x+25,y-29)
  const type=n<.21?2:n<.53?1:0
  prop(type,type===1?66:81,x+Math.floor(m*9-5),y-5)
  if(m<.36)prop(4,43,x+15,y+6)
  if(n>.51)prop(6,26,x-24,y+21)
 }
 return c
}
// Large worlds stream pre-painted WebP chunks instead of baking the whole map.
// Only chunks near the camera stay decoded, which keeps iPhone memory low.
const streamed={'Crown Divide':'world/crown/'}
let world=null,worldName=''
const chunkCache=new Map(),CHUNK_LIMIT=8
function selectWorld(name){
 if(name===worldName)return
 worldName=name;world=null
 for(const c of chunkCache.values())c.img?.close?.()
 chunkCache.clear()
 const base=streamed[name]
 if(!base)return
 fetch(base+'map.json').then(r=>r.json()).then(m=>{if(worldName===name)world={...m,base}}).catch(()=>{})
}
async function decode(url){
 const blob=await (await fetch(url)).blob()
 if(window.createImageBitmap)return createImageBitmap(blob)
 const img=new Image();img.src=URL.createObjectURL(blob);await img.decode();URL.revokeObjectURL(img.src);return img
}
function chunk(file,keep){
 let c=chunkCache.get(file)
 if(!c){
  c={img:null,used:0};chunkCache.set(file,c)
  const name=worldName
  decode(world.base+file).then(img=>{if(name===worldName&&chunkCache.get(file)===c)c.img=img;else img.close?.()}).catch(()=>chunkCache.delete(file))
 }
 c.used=performance.now()+(keep?1e9:0)
 return c.img
}
function trimChunks(){
 if(chunkCache.size<=CHUNK_LIMIT)return
 const old=[...chunkCache.entries()].sort((a,b)=>a[1].used-b[1].used)
 for(const [file,c] of old.slice(0,chunkCache.size-CHUNK_LIMIT)){c.img?.close?.();chunkCache.delete(file)}
}
// Draw the chunks that intersect the 19 × 9 view, then warm the next edge.
function drawChunks(g,map,o){
 const n=world.tilesPerChunk,scale=56/world.tileSize
 const hit=(x0,y0,x1,y1)=>world.chunks.filter(c=>c.x<x1&&c.x+n>x0&&c.y<y1&&c.y+n>y0)
 g.fillStyle='#24452f';g.fillRect(0,0,1064,504)
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 const visible=hit(o.x,o.y,o.x+19,o.y+9)
 for(const c of visible){
  const img=chunk(c.file,true)
  if(img)g.drawImage(img,(c.x-o.x)*56,(c.y-o.y)*56,n*world.tileSize*scale,n*world.tileSize*scale)
  else sketch(g,map,o,c)
 }
 for(const c of visible)chunkCache.get(c.file).used=performance.now()
 // The camera pans by about half a view, so prefetch that far ahead.
 for(const c of hit(o.x-9,o.y-4,o.x+28,o.y+13))if(!visible.includes(c))chunk(c.file)
 trimChunks()
}
// Simple tile colors while a chunk is still downloading.
function sketch(g,map,o,c,n=world.tilesPerChunk){
 for(let j=Math.max(c.y,o.y);j<Math.min(c.y+n,o.y+9);j++)for(let i=Math.max(c.x,o.x);i<Math.min(c.x+n,o.x+19);i++){
  g.fillStyle=({'#':'#6f7b72','~':'#1b7f96','=':'#9a6a3f'})[map[j][i]]||'#4f8f4c'
  g.fillRect((i-o.x)*56,(j-o.y)*56,56,56)
 }
}
const climateAt=(x,y)=>world?.climate?.[y]?.[x]||''
let oldMap,baked
function drawLand(g,map,o){
 if(world&&streamed[worldName])drawChunks(g,map,o)
 else if(streamed[worldName])sketch(g,map,o,{x:o.x,y:o.y},19)
 else{
  if(map!==oldMap){baked=bake(map);oldMap=map}
  g.imageSmoothingEnabled=false
  g.drawImage(baked,o.x*28,o.y*28,532,252,0,0,1064,504)
 }
 // Sun glints move independently of the static shoreline.
 const tick=Math.floor(performance.now()/200)
 for(let j=0;j<9;j++)for(let i=0;i<19;i++){
  if(map[o.y+j]?.[o.x+i]!=='~')continue
  for(let k=0;k<4;k++){
   g.fillStyle=k===0?'#a6f5e4':'#62d6c8'
   g.fillRect(i*56+14+((k*17+j*7+tick)%24),j*56+10+(i*11+k*19)%34,3+k*2,2)
  }
 }
}
