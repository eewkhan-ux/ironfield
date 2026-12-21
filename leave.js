// Leaving a battle and the screen shown while a destroyed tank waits.
let leaving=false
// Q or Exit. Solo leaves at once. Online, the server holds a tank for a few
// seconds after combat, so count down and go as soon as it allows it.
function quit(){
 if(!frame)return
 if(practice){hangar();return}
 leaving=!leaving
 followLeave()
}
function followLeave(){
 $('leaving').hidden=!leaving||frame.ExitWait<=0
 if(!leaving)return
 if(frame.ExitWait<=0)send('leave')
 else $('leavingText').textContent='In combat · lobby in '+Math.ceil(frame.ExitWait)+'s'
}
let shownDeath=null
function showDeath(before){
 const box=$('death'),down=frame.Respawn>0
 box.hidden=!down
 $('dock').inert=$('top').inert=down
 if(!down){shownDeath=null;return}
 if(shownDeath!==frame.Self.Deaths){
  shownDeath=frame.Self.Deaths
  buildDeath(box,before)
  $('drawer').hidden=true
 }
 $('deathCount').textContent=Math.ceil(frame.Respawn)
 $('deathBar').style.transform='scaleX('+Math.min(1,frame.Respawn/10)+')'
}
function buildDeath(box,before){
 box.replaceChildren()
 const k=frame.Killer,card=el('div','',box,'death-card')
 const who=el('div','',card,'death-who')
 if(k)portrait(who,k)
 const text=el('div','',who)
 text.setAttribute('role','status')
 el('p',k?'Destroyed by':'Destroyed',text)
 const name=el('h2',k?k.Name:frame.Cause==='fuel'?'You ran out of fuel':'Your tank is gone',text)
 if(k){
  name.style.color=palette[k.Team]
  el('p',[rank[k.Rank],teams[k.Team],causeText(frame.Cause)].filter(Boolean).join(' · '),text)
 }
 const lost=before&&before.Self.Rank>frame.Self.Rank?'You are now '+rank[frame.Self.Rank]+'. ':''
 el('p',lost+'Half of your equipment was lost.',card,'death-loss')
 const count=el('div','',card,'death-count')
 el('span','Back in',count);el('strong','',count).id='deathCount';el('span','seconds',count)
 el('div','',el('div','',card,'death-track')).id='deathBar'
 btn(card,'Lobby (Q)',quit)
}
