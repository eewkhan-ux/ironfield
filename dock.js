// Bottom dock layouts from the Crown Divide interface study. A is the default.
// All controls are HTML buttons so they keep accessible labels and 44 pt targets.
const layouts={A:'Full console',B:'Split grips',C:'Expanded ammo'}
let layout=(()=>{try{return localStorage.getItem('ironfield-layout')}catch{return null}})()
if(!layouts[layout])layout='A'
document.body.dataset.layout=layout
function setLayout(v){
 if(!layouts[v])return
 layout=v;document.body.dataset.layout=v
 try{localStorage.setItem('ironfield-layout',v)}catch{}
 renderKey='';if(frame)render()
 document.querySelectorAll('[data-layout-choice]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.layoutChoice===v))
}
function layoutPicker(parent){
 const line=el('div','',parent,'choices layouts')
 for(const [k,name] of Object.entries(layouts)){
  const b=btn(line,k+' · '+name,()=>setLayout(k))
  b.dataset.layoutChoice=k;b.setAttribute('aria-pressed',k===layout)
 }
 return line
}
const iconNames=Object.keys(frames.icons)
const shortRank=['RCT','PVT','CPL','SGT','LT','CPT','MAJ','COL','GEN','FM']
const weapons=[['shell','Shell'],['dual','Dual'],['missile','Missile'],['homing','Homing']]
// Icons and portraits are CSS sprites on the shared atlases: no extra canvases.
function icon(name,parent,cls='ico'){
 const i=el('span','',parent,cls),[x,y]=frames.icons[name]
 i.style.setProperty('--c',x/128);i.style.setProperty('--r',y/128)
 i.setAttribute('aria-hidden','true')
 return i
}
function portrait(parent,t){
 const p=el('span','',parent,'portrait'),[x,y]=frames.tanks[tankFrame(t.Team,t.Rank)]
 p.style.setProperty('--c',x/128);p.style.setProperty('--r',y/128)
 p.setAttribute('aria-hidden','true')
 return p
}
function key(parent,id,label,iconName,fn,o={}){
 const b=btn(parent,'',fn,'key'+(o.on?' on':''))
 b.dataset.k=id
 b.setAttribute('aria-label',label+(o.qty!=null?', '+o.qty+' left':''))
 if(o.pressed!=null)b.setAttribute('aria-pressed',o.pressed)
 icon(iconName,b)
 if(id==='extra')el('i','+',b,'plus')
 if(o.qty!=null)el('b',o.qty,b,'qty')
 el('span',label,b,'lbl')
 b.disabled=!!o.disabled
 return b
}
function gearCount(k){return frame.Self.Gear[k[0].toUpperCase()+k.slice(1)]}
function pick(k){gun=k==='shell'||gun===k?'shell':k;render()}
function utilityKeys(parent){
 const g=frame.Self.Gear
 key(parent,'map','Map','map',()=>openPanel('map'))
 key(parent,'radar','Radar','radar',()=>send('scan'),{on:frame.Radar>0&&!frame.Wide})
 key(parent,'extra','Radar+','radar',()=>send('extra'),{qty:g.Radar,disabled:!g.Radar,on:frame.Radar>0&&frame.Wide})
 key(parent,'mine','Mines','mine',()=>send('mine'),{qty:g.Mines,disabled:!g.Mines})
}
function weaponKeys(parent){
 for(const [k,label] of weapons){
  const qty=k==='shell'?null:gearCount(k)
  key(parent,k,label,k,()=>pick(k),{qty,disabled:qty===0,on:gun===k,pressed:gun===k})
 }
}
function radioKey(parent){key(parent,'radio','Radio','radio',()=>openPanel('radio'))}
function hpBar(parent,segments){
 const bar=el('span','',parent,'bar')
 for(let i=0;i<segments;i++)el('i','',bar)
 return bar
}
// Selected weapon expands with its round count. Shell stays explicitly selectable.
function ammoStrip(parent){
 const strip=el('div','',parent,'ammo')
 for(const [k,label] of weapons){
  const qty=k==='shell'?null:gearCount(k),on=gun===k
  const b=btn(strip,'',()=>pick(k),'seg'+(on?' on':''))
  b.setAttribute('aria-label',label+(qty!=null?', '+qty+' left':', unlimited'))
  b.setAttribute('aria-pressed',on)
  b.disabled=qty===0
  icon(k,b)
  el('span',label,b,'lbl')
  el('small',on?(qty!=null?qty+' rounds':'Unlimited'):(qty??''),b,'qty')
 }
}
function statusPlate(parent,cls){
 const s=el('div','',parent,cls)
 portrait(s,me)
 const text=el('div','',s,'who')
 const top=el('div','',text,'line')
 el('strong',me.Name,top)
 el('span',shortRank[frame.Self.Rank],top,'rank')
 const hp=el('div','',text,'line')
 el('span','',hp,'hp')
 const sh=el('span','',hp,'shield');icon('shield',sh);el('b','',sh)
 hpBar(text,20)
 return s
}
function buildDock(dock){
 dock.className='dock layout-'+layout
 const left=el('div','',dock,'keys left')
 utilityKeys(left)
 if(layout==='A'){
  statusPlate(dock,'status')
  const right=el('div','',dock,'keys right')
  weaponKeys(right);radioKey(right)
 }else if(layout==='B'){
  const mid=el('div','',dock,'mini')
  const m=btn(mid,'',()=>openPanel('map'),'minimap');m.setAttribute('aria-label','Open map overview')
  const c=el('canvas','',m);c.width=c.height=96;c.id='minimap'
  const who=el('div','',mid,'who')
  el('strong',shortRank[frame.Self.Rank]+'. '+me.Name,who)
  el('span','',who,'pts')
  radioKey(mid)
  const right=el('div','',dock,'keys right')
  weaponKeys(right)
 }else{
  ammoStrip(dock)
  const right=el('div','',dock,'keys right')
  radioKey(right)
 }
 buildTop()
}
// Top overlay: position plate, status for B and C, Log and Exit. Exit and Lock are never hidden.
function buildTop(){
 const top=$('top');top.replaceChildren()
 const left=el('div','',top,'top-left')
 if(layout!=='A')statusPlate(left,'status plate')
 const area=el('div','',left,'plate area')
 el('strong','',area);el('span','',area)
 const right=el('div','',top,'top-right')
 const log=btn(right,'Log',()=>{$('drawer').hidden=!$('drawer').hidden;log.setAttribute('aria-expanded',!$('drawer').hidden)},'plate chip')
 log.id='toggleLog';log.setAttribute('aria-expanded',!$('drawer').hidden)
 el('i','',log,'burger')
 btn(right,'Exit',()=>openPanel('exit'),'plate chip')
 buildDrawer()
}
function buildDrawer(){
 const d=$('drawer'),g=frame.Self.Gear
 d.querySelectorAll('.extra').forEach(n=>n.remove())
 const inv=el('div','',d,'extra inventory')
 const item=(name,text)=>{const s=el('span','',inv);icon(name,s);el('b',text,s)}
 item('shield',g.Shield+' auto shields');item('radar',g.Radar+' Radar+');item('mine',g.Mines+' mines')
 item('missile',g.Missile+' missile · '+g.Homing+' homing · '+g.Dual+' dual')
 el('p',frame.Promotion,d,'extra promo')
 const row=el('div','',d,'extra choices')
 btn(row,'Radio',()=>openPanel('radio'),'radio-in-log')
 btn(row,'Loadout',()=>openPanel('gear'))
 btn(row,'Exit',()=>openPanel('exit'),'gold')
 el('label','Bottom layout',d,'extra')
 layoutPicker(d).classList.add('extra')
}
function areaName(){
 if(world?.views){
  let best=world.views[0]
  for(const v of world.views)if(Math.hypot(v[1]-me.X,v[2]-me.Y)<Math.hypot(best[1]-me.X,best[2]-me.Y))best=v
  if(Math.hypot(best[1]-me.X,best[2]-me.Y)<20)return best[0]
 }
 return frame.Map||'Battlefield'
}
// Values that change every snapshot are written in place without rebuilding.
function updateDock(){
 const t=frame.Self,cap=frame.Capacity||1000,ratio=Math.max(0,Math.min(1,t.Fuel/cap))
 for(const s of document.querySelectorAll('#battle .status')){
  s.querySelector('.hp').textContent='HP '+Math.ceil(t.Fuel)
  s.querySelector('.shield b').textContent=t.Gear.Shield
  s.querySelector('.portrait').style.filter='brightness('+(.15+.85*me.Tint)+')'
  const lit=Math.ceil(ratio*20)
  s.querySelectorAll('.bar i').forEach((n,i)=>n.className=i<lit?(ratio>.35?'ok':ratio>.15?'mid':'low'):'')
 }
 const area=document.querySelector('#top .area')
 if(area){area.firstChild.textContent=areaName();area.lastChild.textContent=me.X+' · '+me.Y}
 const radar=document.querySelector('.key[data-k=radar] .lbl')
 if(radar)radar.textContent=frame.Radar>0&&!frame.Wide?'Scan '+Math.ceil(frame.Radar):'Radar'
 const pts=document.querySelector('.mini .pts');if(pts)pts.textContent=t.Score.toLocaleString()+' PT'
 const mm=$('minimap')
 if(mm&&land){
  const g=mm.getContext('2d')
  if(oldOverview!==land){mapCache=worldTexture(land);oldOverview=land}
  g.imageSmoothingEnabled=true;g.drawImage(mapCache,0,0,96,96)
  const s=96/land.length
  g.strokeStyle='#fff';g.lineWidth=1;g.strokeRect(origin.x*s,origin.y*s,19*s,9*s)
  g.fillStyle='#fff';g.fillRect(me.X*s-2,me.Y*s-2,5,5)
 }
 $('reload').style.width=Math.min(1,frame.Reload)*100+'%'
 $('lock').hidden=!frame.Lock
 const lines=(frame.Feed||[]).slice().reverse().join('\n')
 if($('log').textContent!==lines)$('log').textContent=lines
}
