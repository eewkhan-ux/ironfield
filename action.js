// Consume each event once, even when it appears in multiple snapshots.
let bursts=[],lastEvent=0,animating=false
const itemKey=p=>p.Kind+'/'+p.X+'/'+p.Y
function capture(before,f){
 const now=performance.now()
 if(!before){bursts=[];lastEvent=0;return}
 const add=(type,p,ms,more={})=>bursts.push({type,p,ms,start:now,...more})
 if(f.Scans>before.Scans){
  const old=new Set(before.Items.map(itemKey))
  add('scan',me,300,{wide:f.Wide})
  for(const p of f.Items)if(!old.has(itemKey(p)))add('find',p,520,{start:now+300})
 }
 const prev=new Map(before.Tanks.map(t=>[t.ID,t]))
 for(const t of f.Tanks){
  const p=prev.get(t.ID)
  if(p&&Math.abs(p.X-t.X)+Math.abs(p.Y-t.Y)===1)add('dust',p,330,{dx:t.X-p.X,dy:t.Y-p.Y})
 }
 for(const e of f.Effects||[]){
  if(e.Seq<=lastEvent)continue
  lastEvent=e.Seq
  if(e.Kind==='impact'){
   const flight=bursts.find(b=>b.type==='shot'&&b.p.X===e.To.X&&b.p.Y===e.To.Y&&b.start===now)
   add('hit',e.To,175,{start:now+(flight?210:0)})
  }else add('shot',e.To,['homing','pursue'].includes(e.Kind)?1150:220,{from:e.From,dual:e.Kind==='dual'})
 }
 bursts=bursts.filter(b=>now<b.start+b.ms)
 if(bursts.length&&!animating){animating=true;requestAnimationFrame(animate)}
}
function animate(){
 bursts=bursts.filter(b=>performance.now()<b.start+b.ms)
 if(frame&&!mode)tactical(frame,land,origin)
 animating=!!frame&&bursts.length>0
 if(animating)requestAnimationFrame(animate)
}
function effects(g,px,py){
 const now=performance.now()
 for(const b of bursts){
  const u=(now-b.start)/b.ms
  if(u<0||u>=1)continue
  const x=px(b.p),y=py(b.p)
  g.save()
  g.translate(x,y)
  if(b.type==='scan'){
   const r=b.wide?1190:280
   g.rotate(Math.PI*(2*u-.5))
   for(let i=0;i<10;i++){
    g.fillStyle='rgba(116,255,90,'+(.29-i*.028)+')'
    g.beginPath();g.moveTo(0,0);g.arc(0,0,r,-.11*(i+1),-.11*i);g.fill()
   }
   g.fillStyle='#dbff8a';g.fillRect(0,0,r,3)
  }else if(b.type==='find'){
   const lift=Math.sin(Math.PI*u)
   g.translate(0,-10*lift)
   brackets(g,0,0,22+9*lift)
   stamp(g,sprite(b.p.Kind==='crate'?9:10,40+14*lift),0,0)
  }else if(b.type==='dust'){
   g.rotate(Math.atan2(b.dy,b.dx))
   g.globalAlpha=.85*(1-u)
   for(let i=0;i<12;i++){
    g.fillStyle=dustColors(b.p)[i%3]
    g.fillRect(19-u*(17+i*3),(i%2?1:-1)*(10+u*(i+10)),5+i%5,6)
   }
  }else if(b.type==='shot'){
   const a=px(b.from)-x,d=py(b.from)-y
   g.translate(a*(1-u),d*(1-u));g.rotate(Math.atan2(-d,-a))
   for(const v of b.dual?[-8,8]:[0]){
    g.fillStyle='#ee4816';g.fillRect(-23,v-4,15,8)
    g.fillStyle='#fff899';g.fillRect(-17,v-2,10,4)
    g.fillStyle='#242037';g.fillRect(-11,v-6,21,12)
    g.fillStyle='#d7f3fa';g.fillRect(-9,v-4,15,7)
    g.fillStyle='#ff4629';g.fillRect(6,v-4,5,8);g.fillRect(11,v-2,4,4)
   }
  }else{
   g.globalAlpha=1-u
   for(let i=0;i<12;i++){
    g.rotate(Math.PI/6);g.fillStyle='#e44917';g.fillRect(10+u*25,0,8,6)
    g.fillStyle=i%2?'#ffb30c':'#ffffbd';g.fillRect(0,-5,22-u*12,10)
   }
  }
  g.restore()
 }
}
// Movement dust follows the climate: white spray on snow, tan dust on sand.
function dustColors(p){
 const c=climateAt(p.X,p.Y)
 if(c==='S')return ['#ffffff','#dfeef7','#b9d3e3']
 if(c==='G')return ['#6b5530','#a88d55','#8a7444']
 if(c==='D')return ['#c99a5b','#f0d49a','#dcb172']
 return ['#b06024','#ffe699','#e39341']
}
