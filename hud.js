// Bitmap type keeps the dock legible and consistent with the sprite art.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_,.:%/+'
const glyphs=[
 '0e11111f111111','1e11111e11111e','0f10101010100f','1e11111111111e','1f10101e10101f','1f10101e101010','0f10101711110e','1111111f111111','0e04040404040e','0702020212120c','11121418141211','1010101010101f','111b1515111111','11191513111111','0e11111111110e','1e11111e101010','0e11111115120d','1e11111e141211','0f10100e01011e','1f040404040404','1111111111110e','11111111110a04','11111115151b11','11110a040a1111','11110a04040404','1f01020408101f',
 '0e11131519110e','040c040404040e','0e11010204081f','1e01010e01011e','02060a121f0202','1f10101e01011e','0e10101e11110e','1f010204080808','0e11110e11110e','0e11110f01010e','0000001f000000','0000000000001f','00000000000408','00000000000c0c','00040000000400','19190204081313','01010204081010','0004041f040400'
].map(s=>s.match(/../g).map(v=>parseInt(v,16)))
function pixel(g,s,x,y,z=3,color='#fff2cc',center=false){
 s=String(s).toUpperCase()
 if(center)x-=Math.floor((s.length*6-1)*z/2)
 for(const [offset,c] of [[2,'#00161b'],[0,color]]){
  g.fillStyle=c
  for(let i=0;i<s.length;i++){
   const rows=glyphs[alphabet.indexOf(s[i])]
   if(!rows)continue
   rows.forEach((row,j)=>{for(let bit=0;bit<5;bit++)if(row&(16>>bit))g.fillRect(x+(i*6+bit)*z+offset,y+j*z+offset,z+1,z)})
  }
 }
}
function plate(g,x,y,w,h,on=false){
 const layer=(n,c)=>{
  g.fillStyle=c
  g.fillRect(x+n,y+n+6,w-2*n,h-2*n-12)
  g.fillRect(x+n+3,y+n+3,w-2*n-6,h-2*n-6)
  g.fillRect(x+n+6,y+n,w-2*n-12,h-2*n)
 }
 layer(0,'#001117');layer(2,on?'#ffbd31':'#4d8392');layer(5,'#08202b')
 layer(7,on?'#6c3c1b':'#03202c')
 g.fillStyle=on?'#fff489':'#afe3e9'
 g.fillRect(x+8,y+2,w-16,2);g.fillRect(x+2,y+8,2,h-16)
 g.fillRect(x+5,y+5,5,3)
 g.fillStyle='#0b3b48';g.fillRect(x+9,y+h-10,w-18,2)
}
function strip(g,w,h){
 const gradient=g.createLinearGradient(0,0,0,h)
 gradient.addColorStop(0,'#135264');gradient.addColorStop(.38,'#04394a');gradient.addColorStop(1,'#001b27')
 g.fillStyle=gradient;g.fillRect(0,0,w,h)
 for(const y of [0,h-6]){
  g.fillStyle='#5a9fac';g.fillRect(0,y,w,2)
  g.fillStyle='#00111b';g.fillRect(0,y+2,w,3)
 }
 for(const x of [5,w-13])for(const y of [9,h-19]){
  g.fillStyle='#02131e';g.fillRect(x,y,8,9)
  g.fillStyle='#7eb0bb';g.fillRect(x+1,y+1,6,5)
  g.fillStyle='white';g.fillRect(x+1,y+1,3,2)
 }
}
function mapControls(dock){
 const back=btn(dock,'Back',()=>openPanel(''))
 back.style.left='1%'
 back.style.width='20%'
 if(!jump?.ok)return
 const go=btn(dock,'Jump',()=>{
  if(!jump?.ok)return
  send('jump',{X:jump.X,Y:jump.Y})
  openPanel('')
 })
 go.style.left='79%'
 go.style.width='20%'
}
function mapDock(g,f,player){
 strip(g,1064,100)
 plate(g,20,13,198,74)
 pixel(g,'BACK',93,35,4)
 g.fillStyle='#ffedbd';g.fillRect(50,45,30,9)
 for(let i=0;i<6;i++)g.fillRect(43+i*3,46-i*3,4,7+i*6)
 const t=f.Tanks.find(t=>t.ID===focusId)||player
 plate(g,261,9,89,81)
 g.imageSmoothingEnabled=true;g.drawImage(chassis(t,72),269,13)
 pixel(g,t.Name,370,22,3)
 pixel(g,rank[t.Rank],370,57,2,gold)
 if(jump){
  pixel(g,'COST',656,23,2,'#b4dae2')
  pixel(g,Math.ceil(jump.cost),656,49,3)
  plate(g,846,13,198,74,jump.ok)
  pixel(g,jump.ok?'JUMP':'BLOCKED',945,36,4,jump.ok?gold:'#ff947b',true)
 }else{
  pixel(g,'POSITION',656,23,2,'#b4dae2')
  pixel(g,t.X+','+t.Y,656,49,3)
  pixel(g,'FUEL',889,23,2,'#b4dae2')
  pixel(g,Math.ceil(f.Self.Fuel),889,49,3)
 }
}
