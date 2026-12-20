const $=id=>document.getElementById(id)
const practice=!!window.practiceLoader
const calls=['Regroup here','Need fuel','Under fire','Area clear','Cover me','On my way']
const origin={x:0,y:0}
let ws,frame,land,me,team=0,mapPick='training',mode='',focusId=0,jump=null,gun='shell',held=0,scan=false,renderKey='',interval,slotToErase,errored=false
function el(tag,value,parent,cls){
 const n=document.createElement(tag);n.textContent=value;if(cls)n.className=cls;parent.append(n);return n
}
function btn(parent,label,fn,cls){
 const b=el('button',label,parent,cls);b.type='button';b.onclick=fn;return b
}
function choose(n){
 team=n;cover(n);$('teams').replaceChildren()
 teams.forEach((s,i)=>{
  const b=btn($('teams'),s,()=>choose(i))
  b.style.color=team===i?ink:palette[i]
  if(team===i)b.style.background=palette[i]
 })
}
function send(Action,data={}){
 const raw=JSON.stringify({Action,...data})
 if(practice){
  if(!window.practiceFrame)return
  const response=window.practiceFrame(raw)
  if(response)receive(JSON.parse(response))
 }else if(ws?.readyState===1)ws.send(raw)
}
function hangar(s){
 clearInterval(interval);release()
 frame=null;mode='';gun='shell';origin.x=0;origin.y=0;renderKey=''
 document.body.classList.remove('play');$('battle').hidden=true;$('lobby').hidden=false
 // Free streamed map chunks while in the hangar.
 selectWorld('');land=null;$('drawer').hidden=true
 if(!s)return
 $('slots').replaceChildren();$('ranks').replaceChildren()
 $('status').textContent=s.Error||('Online   /   '+s.Slots.length+' of 4 slots')
 $('create').hidden=s.Slots.length>=4
 for(const v of s.Slots){
  const card=el('div','',$('slots'),'slot')
  el('strong',v.Name,card).style.color=palette[v.Team]
  const c=v.Competitive
  el('p',rank[c.Rank]+' · '+c.Score+' pts · '+c.Kills+' kills · '+c.Deaths+' deaths',card)
  const actions=el('div','',card,'choices')
  const play=Mode=>send('play',{ID:v.ID,Mode})
  btn(actions,'Competitive',()=>play('competitive'),'gold')
  btn(actions,'Crown Divide',()=>play('crown'),'gold')
  btn(actions,'Train · '+rank[v.Training.Rank],()=>play('training'))
  btn(actions,'Delete',()=>{slotToErase=v;$('prompt').textContent='Permanently delete '+v.Name+' and all saved progress in both maps?';$('confirm').showModal()})
 }
 const leaders=el('details','',$('ranks'));el('summary','Competitive leaders',leaders)
 s.Leaders.forEach((v,i)=>el('p',(i+1)+'. '+v.Name+' · '+v.Score+' pts · '+v.Kills+' kills',leaders))
}
$('no').onclick=()=>$('confirm').close()
$('yes').onclick=()=>{send('delete',{ID:slotToErase.ID,Confirm:slotToErase.Name});$('confirm').close()}
$('create').onsubmit=e=>{
 e.preventDefault()
 const Name=$('name').value.trim()
 if(!/^[a-zA-Z0-9][A-Za-z0-9_-]{1,13}$/.test(Name)||/^bot-/i.test(Name)){$('status').textContent='Use 2–14 letters, numbers, _ or - without BOT-';return}
 if(practice){
  send('start',{Name,Team:team,Mode:mapPick});interval=setInterval(()=>send('tick'),100)
 }else send('create',{Name,Team:team})
}
function receive(s){
 if(s.Token){
  try{localStorage.setItem('ironfield-pilot',s.Token)}catch{}
  $('make').disabled=false
 }
 if(s.Slots){hangar(s);return}
 if(!s.Field){
  if(s.Error){errored=!s.Error.includes('already connected');$('status').textContent=s.Error}
  return
 }
 if(s.Ground){land=s.Ground;gun='shell';mode='';focusId=0;jump=null;selectWorld(s.Field.Map);oldOverview=null;renderKey=''}
 if(frame&&s.Field.Self.Deaths!==frame.Self.Deaths){mode='';release()}
 const before=frame
 frame=s.Field
 me=frame.Tanks.find(t=>t.ID===frame.ID)
 if(!me||!land)return
 capture(before,frame)
 if(gun!=="shell"&&!frame.Self.Gear[gun[0].toUpperCase()+gun.slice(1)])gun="shell"
 if(frame.Lock)release()
 origin.x=frame.Camera.X;origin.y=frame.Camera.Y
 $('battle').hidden=false;$('lobby').hidden=true;document.body.classList.add('play')
 $('notice').textContent=s.Error||frame.Notice||frame.Radio||''
 render()
}
function render(){
 if(!frame)return
 if(mode==='map'){
  if(jump)jump.ok=jump.cost<frame.Self.Fuel&&!['~','#'].includes(land[jump.Y][jump.X])&&!frame.Tanks.some(t=>t.X===jump.X&&t.Y===jump.Y)
  overview(frame,land,origin,focusId,jump)
 }else tactical(frame,land,origin)
 const t=frame.Self,g=t.Gear
 const key=[mode,layout,frame.Map,mode==='gear'?t.Score:0,gun,!!jump?.ok,frame.Lock,t.Rank,t.Deaths,frame.ExitWait>0,frame.Radar>0&&frame.Wide,JSON.stringify(g)].join('/')
 if(key!==renderKey){
  renderKey=key
  const dock=$('dock'),sheet=$('sheet')
  dock.replaceChildren();sheet.replaceChildren()
  sheet.hidden=!mode||mode==='map'
  dock.className=''
  if(mode)$('drawer').hidden=true
  $('top').hidden=!!mode
  if(mode==='map'){
   dock.className='console'
   const c=el('canvas','',dock);c.width=1064;c.height=100;c.id='hud'
   mapControls(dock)
  }else if(!mode)buildDock(dock)
  else {
   btn(dock,'Back',()=>openPanel(''),'gold')
   const meter=el('div','',dock);meter.id='meter'
   el('span','',meter).id='fuel'
   const bar=el('meter','',meter);bar.max=frame.Capacity||1000;bar.low=bar.max/4;bar.high=bar.max/2;bar.optimum=bar.max
  }
  if(mode==='gear'){
   el('h2',me.Name+'  /  '+rank[t.Rank],sheet)
   el('p',t.Score+' points · '+t.Kills+' kills · '+t.Deaths+' deaths · '+me.Awards,sheet)
   el('p',g.Shield+' auto shields · '+g.Radar+' extended scans · '+g.Mines+' mines',sheet)
   const line=el('div','',sheet,'choices')
   for(const k of ['Shell','Dual','Missile','Homing']){
    btn(line,k+'  '+(g[k]??'∞'),()=>{gun=k.toLowerCase();openPanel('')},gun===k.toLowerCase()?'gold':'').disabled=g[k]===0
   }
   el('p',frame.Promotion,sheet)
   el('p','Hold an enemy to fire. Use Lock after a teleport to launch one more homing missile.',sheet)
  }else if(mode==='radio'){
   el('h2','Team radio',sheet)
   const line=el('div','',sheet,'choices')
   calls.forEach((v,Choice)=>btn(line,v,()=>{send('call',{Choice});openPanel('')}))
  }else if(mode==='exit'){
   el('h2',practice?'End practice?':'Return to hangar?',sheet)
   el('p',practice?'This solo session resets on exit.':"Server progress saves automatically. Exit after 10 seconds out of combat.",sheet)
   if(practice||frame.ExitWait<=0)btn(sheet,'Leave map',()=>practice?hangar():send('leave'),'gold')
   else el('p','',sheet).id='wait'
  }
 }
 if(mode==='map'){
  mapDock($('hud').getContext('2d'),frame,me,gun)
  $('hud').setAttribute('aria-label',Math.ceil(t.Fuel)+' fuel, '+t.Score+' points, '+g.Mines+' mines, '+gun)
  return
 }
 if(!mode){updateDock();return}
 $('fuel').textContent=Math.ceil(t.Fuel)+' fuel · '+t.Score+' pts'

 $('wait')&&($('wait').textContent='In combat · '+Math.ceil(frame.ExitWait)+'s')
 document.querySelector('meter').value=t.Fuel
}
function openPanel(next){release();mode=next;focusId=0;jump=null;render()}
function locationOnField(e){
 const r=$('field').getBoundingClientRect()
 return [(e.clientX-r.left)*1064/r.width,(e.clientY-r.top)*504/r.height]
}
function inspect(e,drag=false){
 const [x,y]=locationOnField(e)
 const n=land.length,s=480/n
 const X=Math.floor((x-292)/s),Y=Math.floor((y-12-(drag&&e.pointerType==='touch'?44:0))/s)
 if(X<0||Y<0||X>=land[0].length||Y>=n)return
 const dist=t=>Math.hypot(t.X-X,t.Y-Y)
 const t=[...frame.Tanks].sort((a,b)=>dist(a)-dist(b))[0]
 if(dist(t)<=(drag?20:10)/s){
  focusId=t.ID;jump=null
 }else if(!drag){
  focusId=0;const full=.95*(frame.Capacity||1000)
  jump={X,Y,cost:Math.min(full,full*Math.hypot(me.X-X,me.Y-Y)/(Math.max(n,land[0].length)-1))}
 }
 render()
}
function release(){clearInterval(held);held=0;scan=false}
$('lock').onclick=()=>send('pursue')
$('field').onpointerdown=e=>{
 if(!frame||!e.isPrimary)return
 e.currentTarget.setPointerCapture(e.pointerId)
 release()
 if(mode==='map'){scan=true;inspect(e);return}
 const [x,y]=locationOnField(e),X=origin.x+Math.floor(x/56),Y=origin.y+Math.floor(y/56)
 const t=frame.Tanks.find(v=>v.X===X&&v.Y===Y)
 if(!t)send('walk',{X,Y})
 else if(t.Team===me.Team)send('stop')
 else{
  const fire=()=>send('fire',{ID:t.ID,Weapon:gun})
  fire()
  if(!frame.Lock)held=setInterval(fire,1050)
 }
}
$('field').onpointermove=e=>{if(mode==='map'&&(scan||e.pointerType==='mouse'&&!jump))inspect(e,true)}
for(const event of ['pointerup','pointercancel','blur','pagehide'])window.addEventListener(event,release)
window.addEventListener('keydown',e=>{
 if(!frame||e.repeat)return
 if(e.key==='Escape')openPanel('')
 if(e.key==='m')openPanel(mode==='map'?'':'map')
 if(e.key==='r')send('scan')
})
function connect(){
 ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/stream')
 ws.onopen=()=>{let Token='';try{Token=localStorage.getItem('ironfield-pilot')||''}catch{}send('join',{Token})}
 ws.onmessage=e=>receive(JSON.parse(e.data))
 ws.onclose=()=>{
  $('make').disabled=true;hangar()
  if(!errored){$('status').textContent='Reconnecting…';setTimeout(connect,1600)}
 }
}
layoutPicker($('layoutChoice'))
// Solo practice picks a map. The single-file board build omits the streamed Crown Divide art.
function chooseMap(k){
 mapPick=k;$('mapChoice').replaceChildren()
 const maps=[['training','Dust Range'],...(window.ironfieldNoCrown?[]:[['crown','Crown Divide']])]
 for(const [key,name] of maps){
  const b=btn($('mapChoice'),name,()=>chooseMap(key))
  b.setAttribute('aria-pressed',key===mapPick)
  if(key===mapPick)b.className='gold'
 }
 $('heading').textContent=k==='crown'?'Crown Divide':'Dust Range'
 $('intro').textContent=k==='crown'?'Solo practice on the 96 × 96 Crown Divide map against 12 bots. Full ranks. Progress resets when you leave.':'Solo practice against 12 bots. Try landscape mode. Progress resets when you leave.'
}
artReady.then(()=>{
 choose(0)
 if(practice){
  $('maps').hidden=false
  chooseMap(new URLSearchParams(location.search).get('map')==='crown'?'crown':'training')
  $('status').textContent='Loading simulation…'
  $('name').value='Rook'
  $('make').textContent='Start practice →'
  window.practiceLoader().then(()=>{
   $('status').textContent='Ready  /  Solo practice'
   $('make').disabled=false
  }).catch(()=>{$('status').textContent='Practice could not load. Try a current browser with WebAssembly.'})
 }else connect()

}).catch(()=>{$('status').textContent='Sprite loading failed. Please reload.'})
// Never resume a held weapon after an interruption.
document.addEventListener('visibilitychange',()=>{
 release()
 if(!practice&&!document.hidden&&ws?.readyState===1)send('ping')
})
