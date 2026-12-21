// Leaderboards. The server or the solo simulation ranks, this file only shows.
const board={open:false,period:'week',teams:[0,1,2,3],rank:'',search:'',page:1,data:null}
const periods=[['week','Weekly'],['month','Monthly'],['overall','Overall']]
let boardTimer
function askBoard(change={}){
 Object.assign(board,{page:1},change)
 send('board',{Period:board.period,Search:board.search,Page:board.page,
  Teams:board.teams.length===teams.length?[]:board.teams,Ranks:board.rank===''?[]:[+board.rank]})
}
function openBoard(){
 board.open=true;$('board').hidden=false;$('lobby').hidden=true
 buildFilters();askBoard();scrollTo(0,0)
}
function closeBoard(){
 board.open=false;$('board').hidden=true;$('lobby').hidden=false;$('openBoard').focus()
}
function buildFilters(){
 const f=$('boardTeams');f.replaceChildren()
 teams.forEach((name,i)=>{
  const b=btn(f,name,()=>{
   // The last color stays on, an empty board helps nobody.
   const next=board.teams.includes(i)?board.teams.filter(t=>t!==i):[...board.teams,i].sort()
   if(!next.length)return
   askBoard({teams:next});buildFilters()
  },'team')
  b.style.setProperty('--team',palette[i])
  b.setAttribute('aria-pressed',board.teams.includes(i))
 })
 const r=$('boardRank')
 if(!r.options.length){
  r.add(new Option('All ranks',''))
  for(let i=rank.length-1;i>=0;i--)r.add(new Option(rank[i],i))
 }
 r.value=board.rank;$('boardSearch').value=board.search
}
function showBoard(p){
 board.data=p;board.page=p.Page
 const tabs=$('boardPeriods');tabs.replaceChildren()
 for(const [key,label] of [...periods,...p.Years.map(y=>[y,y])]){
  btn(tabs,label,()=>askBoard({period:key})).setAttribute('aria-pressed',key===p.Period)
 }
 const body=$('boardRows');body.replaceChildren()
 for(const v of p.Rows)body.append(boardRow(v))
 $('boardEmpty').hidden=p.Rows.length>0
 $('boardEmpty').textContent=board.search||board.rank!==''||board.teams.length<teams.length
  ?'No tanks match these filters.':'No results yet for this period. Hit a rival to get on the board.'
 $('boardTable').hidden=!p.Rows.length
 $('boardPage').textContent='Page '+p.Page+' of '+p.Pages
 $('boardPrev').disabled=p.Page<=1;$('boardNext').disabled=p.Page>=p.Pages
}
const mine=v=>!practice&&roster.some(s=>s.ID===v.ID)
function boardRow(v){
 const tr=document.createElement('tr')
 if(mine(v))tr.className='mine'
 el('td',v.Place,tr,'num')
 const name=el('td','',tr)
 const b=btn(name,'',()=>showTank(v),'tank-name')
 portrait(b,v);el('span',v.Name,b).style.color=tint(v.Team)
 el('td',rank[v.Rank],tr)
 const awards=el('td','',tr,'awards')
 for(const a of awardList(v))el('span',a,awards)
 for(const n of [v.Score,v.Kills,v.Deaths])el('td',n.toLocaleString(),tr,'num')
 return tr
}
const awardList=v=>v.Awards==='No awards'?[]:v.Awards.split(' + ')
// Faction colors, lightened so small names stay readable on the dark table.
const tint=team=>'color-mix(in srgb,'+palette[team]+' 62%,white)'
function showTank(v){
 const d=$('tankCard');d.replaceChildren()
 const top=el('div','',d,'death-who');portrait(top,v)
 const text=el('div','',top)
 el('h2',v.Name,text).style.color=tint(v.Team)
 el('p',rank[v.Rank]+' · '+teams[v.Team],text)
 const list=el('dl','',d)
 const add=(k,n)=>{el('dt',k,list);el('dd',n,list)}
 add('Place','#'+v.Place)
 add('Points',v.Score.toLocaleString())
 add('Kills / deaths',v.Kills+' / '+v.Deaths)
 add('Hits',v.Hits.toLocaleString())
 add('Best rank',rank[v.Best])
 add('Awards',awardList(v).join(', ')||'None yet')
 btn(d,'Close',()=>d.close(),'gold')
 d.showModal()
}
$('openBoard').onclick=openBoard
$('boardBack').onclick=closeBoard
$('boardPrev').onclick=()=>askBoard({page:board.page-1})
$('boardNext').onclick=()=>askBoard({page:board.page+1})
$('boardRank').onchange=e=>askBoard({rank:e.target.value})
$('boardSearch').oninput=e=>{clearTimeout(boardTimer);const search=e.target.value;boardTimer=setTimeout(()=>askBoard({search}),200)}
