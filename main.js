const $=id=>document.getElementById(id)
const practice=!!window.practiceLoader
const calls=['Regroup here','Need fuel','Under fire','Area clear','Cover me','On my way']
const origin={x:0,y:0}
let ws,frame,land,me,team=0,mapPick='training',mode='',focusId=0,aim=null,gun=defaultWeapon,held=0,renderKey='',roster=[],note=null,interval,slotToErase,errored=false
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
 frame=null;mode='';leaving=false;$('leaving').hidden=$('death').hidden=true;gun=defaultWeapon;origin.x=0;origin.y=0;renderKey=''
 document.body.classList.remove('play');$('battle').hidden=true;$('lobby').hidden=board.open
 // Free streamed map chunks while in the hangar.
 selectWorld('');land=null;$('drawer').hidden=true
 if(!s)return
 roster=s.Slots;$('openBoard').disabled=false
 $('slots').replaceChildren()
 $('status').textContent=s.Error||('Online   /   '+s.Slots.length+' of 4 slots')
 $('create').hidden=s.Slots.length>=4
 for(const v of s.Slots){
  const card=el('div','',$('slots'),'slot')
  el('strong',v.Name,card).style.color=palette[v.Team]
  const c=v.Competitive
  el('p',rank[c.Rank]+' · '+c.Score+' pts · '+c.Kills+' kills · '+c.Deaths+' deaths',card)
  const actions=el('div','',card,'choices')
  const play=Mode=>send('play',{ID:v.ID,Mode})
  for(const m of onlineMaps)btn(actions,m.name+(m.training?' · '+rank[v.Training.Rank]:''),()=>play(m.key),m.cls)
  btn(actions,'Delete',()=>{slotToErase=v;$('prompt').textContent='Permanently delete '+v.Name+' and all saved progress in both maps?';$('confirm').showModal()})
 }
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
 if(s.Records)try{localStorage.setItem('ironfield-records',JSON.stringify(s.Records))}catch{}
 if(s.Board&&board.open)showBoard(s.Board)
 if(s.Slots){hangar(s);return}
 if(!s.Field){
  if(s.Error){errored=!s.Error.includes('already connected');$('status').textContent=s.Error}
  return
 }
 if(s.Ground){land=s.Ground;gun=defaultWeapon;mode='';focusId=0;aim=null;selectWorld(s.Field.Map);oldOverview=null;renderKey=''}
 if(frame&&s.Field.Self.Deaths!==frame.Self.Deaths){mode='';release()}
 const before=frame
 frame=s.Field
 me=frame.Tanks.find(t=>t.ID===frame.ID)
 if(!me||!land)return
 capture(before,frame)
 if(roundsLeft(frame.Self.Gear,gun)===0)gun=defaultWeapon
 if(frame.Lock)release()
 origin.x=frame.Camera.X;origin.y=frame.Camera.Y
 $('battle').hidden=false;$('lobby').hidden=true;document.body.classList.add('play')
 if(note?.until<performance.now())note=null
 $('notice').textContent=s.Error||note?.text||frame.Notice||frame.Radio||''
 render()
 showDeath(before)
 followLeave()
}
function render(){
 if(!frame)return
 if(mode==='map'){
  if(aim)aim=plan(aim)
  overview(frame,land,origin,focusId,aim)
 }else tactical(frame,land,origin)
 const t=frame.Self,g=t.Gear
 const key=[mode,layout,frame.Map,mode==='gear'?t.Score:0,gun,frame.Lock,t.Rank,t.Deaths,frame.Radar>0&&frame.Wide,JSON.stringify(g)].join('/')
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
   for(const w of weapons){
    const left=roundsLeft(g,w.key)
    btn(line,w.label+'  '+(left??'∞'),()=>{gun=w.key;openPanel('')},gun===w.key?'gold':'').disabled=left===0
   }
   el('p',frame.Promotion,sheet)
   el('p','Hold an enemy to fire. Use Lock after a teleport to launch one more homing missile.',sheet)
  }else if(mode==='radio'){
   el('h2','Team radio',sheet)
   const line=el('div','',sheet,'choices')
   calls.forEach((v,Choice)=>btn(line,v,()=>{send('call',{Choice});openPanel('')}))
  }
 }
 if(mode==='map'){
  mapDock($('hud').getContext('2d'),frame,me,aim)
  $('hud').setAttribute('aria-label',Math.ceil(t.Fuel)+' fuel, '+t.Score+' points, '+g.Mines+' mines, '+gun)
  return
 }
 if(!mode){updateDock();return}
 $('fuel').textContent=Math.ceil(t.Fuel)+' fuel · '+t.Score+' pts'
 document.querySelector('meter').value=t.Fuel
}
function openPanel(next){
 if(frame.Respawn>0)next=''
 release();mode=next;focusId=0;aim=null;press=null;render()
}
// A short message from this client, shown above the server's own notices.
function say(text){note={text,until:performance.now()+2200};$('notice').textContent=text}
function locationOnField(e){
 const r=$('field').getBoundingClientRect()
 return [(e.clientX-r.left)*1064/r.width,(e.clientY-r.top)*504/r.height]
}
function release(){clearInterval(held);held=0}
$('lock').onclick=()=>send('pursue')
$('field').onpointerdown=e=>{
 if(!frame||!e.isPrimary)return
 e.currentTarget.setPointerCapture(e.pointerId)
 release()
 if(mode==='map'){mapDown(e);return}
 if(frame.Respawn>0)return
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
$('field').onpointermove=e=>{if(frame&&mode==='map')mapMove(e)}
$('field').onpointerup=e=>{if(frame&&mode==='map')mapUp(e)}
$('stay').onclick=quit
for(const event of ['pointerup','pointercancel','blur','pagehide'])window.addEventListener(event,release)
// Battle shortcuts. Browser shortcuts such as Cmd+R stay untouched.
const shortcuts={
 Escape:()=>openPanel(''),
 m:()=>openPanel(mode==='map'?'':'map'),
 r:()=>send('scan'),
 q:quit
}
window.addEventListener('keydown',e=>{
 if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
 if(!frame){if(e.key==='Escape'&&board.open&&!$('tankCard').open)closeBoard();return}
 shortcuts[e.key.length===1?e.key.toLowerCase():e.key]?.()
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
 const maps=soloMaps.filter(m=>!(m.streamed&&window.ironfieldNoCrown))
 const pick=maps.find(m=>m.key===k)||maps[0]
 mapPick=pick.key;$('mapChoice').replaceChildren()
 for(const m of maps)btn($('mapChoice'),m.name,()=>chooseMap(m.key),m===pick?'gold':'').setAttribute('aria-pressed',m===pick)
 $('heading').textContent=pick.name
 $('intro').textContent=pick.about
}
$('boardAbout').textContent=practice
 ?'Your solo results on this device. Weeks start on Monday, UTC.'
 :'Points from competitive battles. Training does not count. Weeks start on Monday, UTC.'
artReady.then(()=>{
 choose(0)
 if(practice){
  $('maps').hidden=false
  chooseMap(new URLSearchParams(location.search).get('map'))
  $('status').textContent='Loading simulation…'
  $('name').value='Rook'
  $('make').textContent='Start practice →'
  window.practiceLoader().then(()=>{
   $('status').textContent='Ready  /  Solo practice'
   $('make').disabled=$('openBoard').disabled=false
   try{window.practiceRecords?.(localStorage.getItem('ironfield-records')||'{}')}catch{}
  }).catch(()=>{$('status').textContent='Practice could not load. Try a current browser with WebAssembly.'})
 }else connect()

}).catch(()=>{$('status').textContent='Sprite loading failed. Please reload.'})
// Never resume a held weapon after an interruption.
document.addEventListener('visibilitychange',()=>{
 release()
 if(!practice&&!document.hidden&&ws?.readyState===1)send('ping')
})
