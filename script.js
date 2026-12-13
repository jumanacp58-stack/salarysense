
const $=id=>document.getElementById(id),money=n=>(n<0?'−':'')+'₹'+Math.abs(Math.round(n)).toLocaleString('en-IN'),fmt=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short'}),iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),day=86400000,now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate()),shift=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n),diff=(a,b)=>Math.round((a-b)/day)
const types=['Income','Expense','Investment'],cats={Income:['Salary','Freelance','Other income'],Expense:['Housing','Food','Travel','Shopping','Bills','Health','Other'],Investment:['SIP','Stocks','Gold','Fixed deposit','Other investment']},colors=['#4cf18a','#baff81','#1e9d59','#a4ffdc','#5eae29','#2c7148','#d5ffb0'],paths=['M3 7h18v13H3z M3 7l14-4v4 M15 12h6v4h-6z','M3 12h18M12 4v16m-6-6 6 6 6-6','M4 7h16v14H4z M8 10V7a4 4 0 0 1 8 0v3','M4 20v-5m7 5V9m7 11V4']
function icon(i){return '<span class="icon" style="background:'+'#193823'+';color:'+'#73fa9f'+'"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg></span>'}
let cash,capacity,unfunded,state,begin,end,elapsed,left,balance,rate,mode='demo'
function load(m,reset=false,personal=null){
 $('scope').selectedIndex=0;$('demoBar').hidden=m!=='demo';mode=m;$('filter').selectedIndex=0
 state=personal
 if(mode==='demo'&&!reset){try{state=JSON.parse(localStorage.getItem('ss2demo'))}catch{}}
if(!state){state={pay:1,rows:[]};if(m==='demo'){
state.pay=shift(today,-12).getDate()
if(state.pay>28)state.pay=28
state.rows=[['Monthly salary',60000,0,0,0],['Rent',14500,1,0,0],['Index fund',8000,2,0,1],['Groceries',2350,1,1,3],['Metro pass',1400,1,2,5],['Headphones',3200,1,3,7],['Electricity',1650,1,4,9],['Dinner',850,1,1,11],['Cab ride',450,1,2,12]].map(([name,a,t,c,n])=>({name,a,t,c,date:iso(shift(today,n-12))}))}}
if(!state.goals)state.goals=mode==='demo'?[{name:'New phone',price:100000,saved:20000,daily:500}]:[]
save();render()}


function render(){
;[begin,end]=cycleDates(state.pay);elapsed=diff(today,begin)+1;left=diff(end,today)
$('cycle').textContent=fmt(begin)+' – '+fmt(shift(end,-1))+' · '+left+' days until payday'
let rows=state.rows.map((r,i)=>({...r,i})).filter(r=>r.date>=iso(begin)&&r.date<=iso(today)).sort((a,b)=>b.date.localeCompare(a.date)||b.i-a.i)
let sums=types.map((_,t)=>rows.reduce((s,r)=>s+(r.t===t?r.a:0),0))
state.transfers??=[]
const contributed=state.transfers.filter(t=>t.date>=iso(begin)&&t.date<=iso(today)).reduce((a,t)=>a+t.a,0)
cash=sums[0]-sums[1]-sums[2]-contributed
unfunded=Math.max(0,(state.goal||0)-contributed)
let bills=state.bills||[],reserved=unfunded
let list=bills.map((item,i)=>{
 if(dueInCycle(item)>=end)return ""
 const paid=rows.find(r=>r.bill===item.id)
 const due=dueInCycle(item)
 const days=diff(due,today)
 if(!paid)reserved+=item.a
 const status=paid?'Paid':days<0?'Overdue':days===0?'Due today':'Due in '+days+' days'
 return '<div class="entry line"><div class="details"><b>'+escapeText(item.name)+'</b><small>'+status+' · '+fmt(due)+' · '+types[item.t]+'</small></div>'+money(paid?paid.a:item.a)+'<button onclick="payBill('+i+')">'+(paid?'Undo paid':'Mark paid')+'</button></div>'
})
balance=cash-reserved
capacity=Math.max(0,balance+unfunded)
rate=rows.filter(r=>r.t===1&&!r.bill).reduce((a,r)=>a+r.a,0)/elapsed
$('plan').innerHTML='<div class="row"><div><h2>Monthly plan</h2><small>Unpaid commitments '+money(reserved-unfunded)+' · Savings target '+money(state.goal||0)+' · Still reserved for savings '+money(unfunded)+'</small></div><button onclick="settings()">'+(state.bills?'Edit plan':'Set up salary & bills')+'</button></div>'+list.join('')+'<small>Use Mark paid for planned payments. Record other spending under Add transaction.</small>' 
$('metrics').innerHTML=[cash,balance,...sums,contributed].map((v,i)=>'<div class="card metric"><div class="line">'+icon([0,0,1,2,3,3][i])+['Remaining balance','Safe to spend','Total income','Expenses','Invested','Saved this cycle'][i]+'</div><strong>'+money(v)+'</strong></div>').join('')
let projected=balance-rate*left,risk=projected<0,cap=Math.max(0,Math.floor(balance/left)),top=Math.max(balance,1),bottom=Math.min(0,projected,balance)
let pos=v=>12+96*(top-v)/(top-bottom),zero=pos(0),line=Array.from({length:left+1},(_,i)=>[6+528*i/left,pos(balance-rate*i)]),stroke=risk?'#baff81':'#62ffa0'
$('forecast').innerHTML=`<div class="row"><h2>Payday forecast</h2><span class="pill ${risk?'warn':''}">${!rows.length?'No data':risk?'At risk':'On track'}</span></div>
<div style="margin-top:18px" class="row"><div><small>Daily spending limit</small><div class="big">${money(cap)}</div></div><div style="text-align:right"><small>Next payday</small><h2>${fmt(end)}</h2></div></div>
<svg class="chart" viewBox="0 0 540 140" role="img" aria-label="Projected balance from today to payday"><defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="${stroke}" stop-opacity=".32"/><stop offset="1" stop-color="${stroke}" stop-opacity=".02"/></linearGradient></defs>
${[12,44,76,108].map(v=>'<path d="M6 '+v+'h528" stroke="#ffffff23" stroke-dasharray="3 5"/>').join('')}
<polygon points="${line.join(' ')} 534,${zero} 6,${zero}" fill="url(#fill)"/><path d="M6 ${pos(balance)} L534 ${zero}" stroke="#e9eeee" stroke-width="2" stroke-dasharray="6 6"/><polyline points="${line.join(' ')}" stroke="${stroke}" stroke-width="3" fill="none"/>
${[0,left].map(i=>'<circle cx="'+line[i][0]+'" cy="'+line[i][1]+'" r="5" fill="'+stroke+'"/>').join('')}
<g fill="#bfe2c9" font-size="16"><text x="2" y="135">Today</text><text x="538" y="135" text-anchor="end">${fmt(end)}</text></g></svg>
<div class="line legend"><span><b class="key" style="background:${stroke}"></b>Average spent: ${money(rate)}/day</span><span>┄┄ Limit: ${money(cap)}/day</span></div>
<p style="margin-top:14px">${!rows.length?'Add your salary to get started.':balance<0?'Already over budget by '+money(-balance)+'.':'At '+money(rate)+'/day, expect a '+money(Math.abs(projected))+(risk?' shortfall':' balance')+' by payday.'}</p><small>Limit = safe to spend ÷ ${left} days. Average = unplanned spending ÷ ${elapsed} elapsed days.</small>`
let parts=cats.Expense.map((name,i)=>({name,i,a:rows.reduce((s,r)=>s+(r.t===1&&r.c===i?r.a:0),0)})).filter(r=>r.a).sort((a,b)=>b.a-a.a),p=0
let stops=parts.map(r=>colors[r.i]+' '+p+'% '+(p+=100*r.a/sums[1])+'%')
$('breakdown').innerHTML='<div class="ring" style="background:conic-gradient('+(stops.join(',')||'#25382c,#25382c')+')"><div><small>Total spent</small><b>'+money(sums[1])+'</b></div></div>'+ (parts.map(r=>'<div class="row category"><span><b class="key" style="background:'+colors[r.i]+'"></b>'+r.name+'</span><b>'+money(r.a)+'</b></div>').join('')||'No expenses yet.')
drawGoals()
let ledger=$('scope').selectedIndex?state.rows.map((r,i)=>({...r,i})).sort((a,b)=>b.date.localeCompare(a.date)):rows
$('entries').innerHTML=ledger.filter(r=>!$('filter').selectedIndex||r.t===$('filter').selectedIndex-1).map(r=>'<div class="line entry">'+icon(r.t+1)+'<div class="details"><b>'+r.name.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</b><small>'+cats[types[r.t]][r.c]+' · '+longDate(parseDate(r.date))+'</small></div><b style="color:'+(r.t?'inherit':'#6af79c')+'">'+(r.t?'−':'+')+money(r.a)+'</b>'+(r.bill?'':'<button onclick="edit('+r.i+')">Edit</button>')+'<button class="danger" onclick="dropRow('+r.i+')">'+(r.bill?'Undo paid':'Delete')+'</button></div>').join('')||'No matching transactions.'
}


function show(title,html,action){
$('form').innerHTML='<h2>'+title+'</h2>'+html+'<div class="row" style="margin-top:18px"><button type="button" onclick="document.getElementById(\'modal\').close()">Cancel</button><button class="primary">'+(action?'Save':'Done')+'</button></div>'
$('form').onsubmit=e=>{e.preventDefault();if(action){action();save();render()}$('modal').close()};$('modal').showModal()}
const amount='<label>Amount (₹)<input id="amt" type="number" min="1" max="999999999" required></label>',options=list=>list.map(n=>'<option>'+n+'</option>').join('')


function edit(i,date=iso(today)){
let r=state.rows[i]
if(r?.bill){payBill(state.bills.findIndex(b=>b.id===r.bill));return}
show(r?'Edit transaction':'Add transaction','<label>Type<select id="kind">'+options(types)+'</select></label><label>Category<select id="cat"></select></label><label>Description<input maxlength="45" id="desc" placeholder="Optional"></label>'+amount+'<label>Date<input type="date" id="when" required max="'+iso(today)+'"></label>'+(r?'<button class="danger" type="button" id="remove">Delete transaction</button>':''),()=>{
let t=$('kind').selectedIndex,c=$('cat').selectedIndex
state.rows[i??state.rows.length]={t,c,name:$('desc').value.trim()||$('cat').value,a:+$('amt').value,date:$('when').value};$('filter').selectedIndex=0})
$('kind').onchange=()=>{$('cat').innerHTML=options(cats[$('kind').value])}
$('kind').selectedIndex=r?.t??(state.rows.length?1:0);$('kind').onchange();$('cat').selectedIndex=r?.c??0;$('desc').value=r?.name||'';$('amt').value=r?.a||'';$('when').value=r?.date||date
if(r)$('remove').onclick=()=>dropRow(i)}
function dropRow(i){
 const r=state.rows[i]
 show(r.bill?'Undo payment?':'Delete transaction?', '<p>'+escapeText(r.name)+' · '+money(r.a)+' · '+longDate(parseDate(r.date))+'</p><small>'+(r.bill?'The bill will return to unpaid.':'The totals will update immediately.')+'</small>',()=>state.rows.splice(i,1))
 $('form').querySelector('.primary').textContent=r.bill?'Undo payment':'Delete transaction'
}
function escapeText(str){return str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')}
function payBill(i){
 const b=state.bills[i]
 const j=state.rows.findIndex(r=>r.bill===b.id&&r.date>=iso(begin)&&r.date<=iso(today))
 if(j>=0)return dropRow(j)
 else state.rows.push({name:b.name,t:b.t,c:b.t===2?4:/rent/i.test(b.name)?0:4,a:b.a,date:iso(today),bill:b.id})
 save();render()
}
function addBill(b={}){
 const el=document.createElement('div')
 el.className='bill'
 el.dataset.id=b.id||Date.now()+'-'+Math.random()
 el.innerHTML=`<div class="pair"><label>Payment name<input required maxlength="40" placeholder="Rent, electricity, SIP" value="${escapeText(b.name||'')}"></label><label>Type<select><option>Expense</option><option>Investment</option></select></label></div>
 <div class="pair"><label>Amount (₹)<input required type="number" min="1" max="999999999" value="${b.a||''}"></label><label>First due date<input class="dueDay" required type="date" value="${b.first||(b.d?iso(billDate(begin,b.d)):'')}"></label></div>
 <p class="preview"></p><button type="button" onclick="this.parentNode.remove()">Remove</button>`
 el.querySelector('select').selectedIndex=b.t===2?1:0
 $('bills').append(el);previewDates()
}
function settings(){
 const salary=state.rows.find(r=>r.t===0&&r.c===0&&r.date>=iso(begin)&&r.date<=iso(today))
 show(mode==='mine'?'Set up my plan':'Edit demo plan',`
 <small>${mode==='demo'?'You are editing sample data. Log out and create a personal profile to save your plan.':'Saved only in this browser. Log out when finished.'}</small>
 <div class="pair"><label>Last payday<input id="pay" type="date" max="${iso(today)}" value="${iso(begin)}" required></label>
 <label>Next payday<input id="nextPay" type="date" min="${iso(shift(today,1))}" value="${iso(end)}" required></label></div><div class="pair">
 <label>Salary received (₹)<input id="salary" type="number" required min="0" max="999999999" value="${salary?.a??''}" placeholder="50000"></label></div>
 <p id="period" class="preview"></p><small>This records your current salary once on the most recent payday. Enter 0 if unpaid. Confirm salary each new cycle.</small>
 <label>Monthly savings target (₹)<input type="number" min="0" max="999999999" id="goal" required value="${state.goal||0}"></label>
 <h3>Monthly bills & investments</h3>
 <small>Pick the first due date. Payments repeat monthly. For shorter months, the last day is used. Reserve rent, bills and investments each cycle. For bills already paid, use Mark paid after saving. Don’t enter them twice.</small>
 <div class="line shortcuts"><button type="button" onclick="addBill({name:'Rent'})">＋ Rent</button><button type="button" onclick="addBill({name:'Electricity'})">＋ Electricity</button><button type="button" onclick="addBill({name:'SIP',t:2})">＋ SIP</button></div>
 <div id="bills"></div><button type="button" style="margin:10px 0" onclick="addBill()">＋ Add monthly payment</button>`,()=>{
 state.start=$('pay').value;state.end=$('nextPay').value;state.pay=parseDate(state.end).getDate()
 state.goal=+$('goal').value
 const date=state.start
 const existing=state.rows.find(r=>r.t===0&&r.c===0&&r.date>=date&&r.date<=iso(today))||salary
 const a=+$('salary').value
 if(existing&&!a)state.rows.splice(state.rows.indexOf(existing),1)
 if(a){
 const record={t:0,c:0,date,name:'Monthly salary',a}
 if(existing)Object.assign(existing,record)
 else state.rows.push(record)
 }
 state.bills=Array.from($('bills').children,el=>{
 const [name,amt,due]=el.querySelectorAll('input')
 return {id:el.dataset.id,name:name.value.trim()||'Payment',a:+amt.value,first:due.value,d:parseDate(due.value).getDate(),t:el.querySelector('select').selectedIndex+1}
 })
 for(const r of state.rows)if(r.bill&&!state.bills.some(b=>b.id===r.bill))delete r.bill
 })
 $('nextPay').oninput=previewDates;$('pay').oninput=()=>{if($('pay').validity.valid){let d=parseDate($('pay').value);$('nextPay').value=iso(monthAt(d,1,d.getDate()))}previewDates()};$('bills').oninput=previewDates;previewDates()
 ;(state.bills||[]).forEach(addBill)
 $('form').querySelector('.primary').textContent='Save plan'
}
const parseDate=v=>new Date(v+'T00:00:00')
function monthAt(d,n,k){
 const y=d.getFullYear(),m=d.getMonth()+n
 return new Date(y,m,Math.min(k,new Date(y,m+1,0).getDate()))
}
function cycleDates(pay){
 if(state.start&&state.start<=iso(today)&&state.end>iso(today))return [parseDate(state.start),parseDate(state.end)]
 const n=monthAt(today,0,pay)>today?-1:0
 return [monthAt(today,n,pay),monthAt(today,n+1,pay)]
}
function dueInCycle(b){
 if(b.first&&b.first>=iso(begin))return parseDate(b.first)
 return billDate(begin,b.d)
}
function billDate(start,d){
 const y=start.getFullYear(),m=start.getMonth()+Number(monthAt(start,0,d)<start)
 return new Date(y,m,Math.min(d,new Date(y,m+1,0).getDate()))
}
const longDate=d=>fmt(d)+' '+d.getFullYear()
function previewDates(){
 if(!$('pay').validity.valid||!$('nextPay').validity.valid){$('period').textContent='Choose dates spanning today.';return}
 const start=parseDate($('pay').value),next=parseDate($('nextPay').value)
 $('period').textContent='Current cycle: '+longDate(start)+' – '+longDate(shift(next,-1))
 for(const el of $('bills').children){
  const v=el.querySelector('.dueDay').value
  if(!v)continue
  const due=v>=iso(start)?parseDate(v):billDate(start,parseDate(v).getDate())
  el.querySelector('.preview').textContent=(due>=next?'Upcoming: ':'Due this cycle: ')+longDate(due)
 }
}
function resetDemo(){
 if(mode==='demo'&&confirm('Restore sample transactions and remove your demo edits? My data stays unchanged.'))load('demo',true)
}
function daysNeeded(g){return Math.max(0,Math.ceil((g.price-g.saved)/g.daily-1e-8))}
function finishDate(n){return n>300000?'Over 800 years':longDate(shift(today,n))}

function schedule(goals,limit){
 const steps=goals.map(g=>({gap:Math.max(0,g.price-g.saved),pace:g.daily,days:0}))
 let elapsedDays=0
 for(let round=0;round<steps.length;round++){
  let spare=limit, span=Infinity
  for(const s of steps){
   s.rate=s.gap>0?Math.min(spare,s.pace):0
   spare=Math.max(0,spare-s.rate)
   if(s.rate>0)span=Math.min(span,s.gap/s.rate)
  }
  if(!Number.isFinite(span))break
  elapsedDays+=span
  for(const s of steps)if(s.rate>0){
   s.gap-=span*s.rate
   if(s.gap<1e-6){s.gap=0;s.days=Math.ceil(elapsedDays-1e-8)}
  }
 }
 return steps.map(s=>s.days)
}
function priority(i){
 state.goals.unshift(state.goals.splice(i,1)[0])
 save();render()
}
function budgetForm(){
 show('Shared daily savings limit','<p>How much can you save across all goals each day?</p>'+amount+'<small>This changes estimates only. Use Add savings when you actually set money aside.</small>',()=>state.limit=+$('amt').value)
 $('amt').value=Math.ceil(dailyLimit())
}
function dailyLimit(){
 return state.limit||Math.max(1,...state.goals.filter(g=>g.price>g.saved).map(g=>g.daily))
}
function drawGoals(){
 const limit=dailyLimit(),dates=schedule(state.goals,limit)
 const demand=state.goals.reduce((a,g)=>a+Math.min(g.price-g.saved,g.daily),0)
 const planned=Math.min(state.goals.reduce((n,g)=>n+g.price-g.saved,0),limit*left)
 const warning=planned>capacity?'Your remaining savings capacity is '+money(capacity)+'. The full daily limit may exceed this before payday.':''
 $('goals').innerHTML=`<div class="row"><h2>My goals</h2><button onclick="goalForm()">＋ New goal</button></div>
 <p class="muted">Creating a goal costs nothing. Add savings to move money out of your remaining balance.</p>
 ${state.goals.length?`<div class="allocation"><div class="row"><b>Shared limit · ${money(limit)}/day</b><button onclick="budgetForm()">Change limit</button></div>
 <small>${state.limit?'Your chosen limit.':'Defaults to the highest active daily rate.'} Goals share this amount in the order below. Dates assume you can continue saving at this rate.</small>
 ${demand>limit?'<p>Goals request '+money(demand)+'/day together. Lower priorities may finish later.</p>':''}
 ${warning?'<p>'+warning+'</p>':''}</div>`:''}`+
 (state.goals.map((g,i)=>{
 const solo=daysNeeded(g),days=dates[i],delay=Math.max(0,days-solo),pct=Math.min(100,Math.floor(100*g.saved/g.price))
 return `<article class="goal"><div class="row"><h3>${i+1}. ${escapeText(g.name)}</h3><b>${money(g.saved)} of ${money(g.price)} · ${pct}%</b></div><progress max="100" value="${pct}"></progress>
 ${days?`<p>${money(g.daily)}/day · ${solo} days alone · <b>${days} days with this plan</b> · ${finishDate(days)}</p>
 ${delay?'<p class="delay">'+delay+' extra days under the shared limit and current priority order.</p>':''}
 ${g.target?'<small>Target '+longDate(parseDate(g.target))+'</small>':''}`:'<p>Goal reached</p>'}
 <div class="line actions">${days?'<button onclick="addSavings('+i+')">Add savings</button>':''}${days&&i?'<button onclick="priority('+i+')">Prioritise</button>':''}<button onclick="goalForm(${i})">Edit goal</button><button onclick="deleteGoal(${i})">Delete goal</button></div></article>`
 }).join('')||'<p>Choose a price and a date to see how much to save.</p>')+
 (state.transfers.length?'<details><summary>Savings history ('+state.transfers.length+')</summary>'+state.transfers.map((r,i)=>'<div class="row entry"><span>'+escapeText(r.name)+' · '+longDate(parseDate(r.date))+'</span><b>'+money(r.a)+'</b><button onclick="undoSavings('+i+')">Undo</button></div>').reverse().join('')+'</details>':'')
}
function deleteGoal(i){
 show('Delete goal?',escapeText(state.goals[i].name)+' will be removed. Recorded savings stay in Savings history. Use Undo there if you want to reverse a contribution.',()=>state.goals.splice(i,1))
 $('form').querySelector('.primary').textContent='Delete goal'
}
function undoSavings(i){
 const t=state.transfers[i]
 show('Undo contribution?',money(t.a)+' · '+escapeText(t.name)+' · '+longDate(parseDate(t.date))+'<p>This reverses the contribution in its original pay cycle.</p>',()=>{
 const g=state.goals.find(g=>g.id===t.id)
 if(g)g.saved-=t.a
 state.transfers.splice(i,1)
 })
}
function deposit(g,a){
 if(!Number.isSafeInteger(a)||a<1||a>capacity||a>g.price-g.saved)return false
 g.id??=Date.now()+'-'+Math.random()
 state.transfers.push({id:g.id,a,date:iso(today),name:g.name})
 g.saved+=a
 return true
}
function addSavings(i){
 const g=state.goals[i],max=Math.min(capacity,g.price-g.saved)
 if(max<1){show('No funds available','Your remaining money is already committed. Review upcoming bills or record income before adding savings.');return}
 show('Add savings','<p>'+escapeText(g.name)+' · '+money(g.price-g.saved)+' left</p><small>Maximum today '+money(max)+' after protecting unpaid commitments.</small>'+amount+'<p id="effect" aria-live="polite"></p>',()=>deposit(g,+$('amt').value))
 $('amt').max=max
 $('amt').value=Math.min(max,Math.ceil(g.daily))
 $('amt').oninput=()=>{
 const a=+$('amt').value
 $('effect').textContent=$('amt').validity.valid?'Remaining balance after saving: '+money(cash-a)+'. Safe to spend: '+money(balance-Math.max(0,a-unfunded))+'.':'Enter ₹1 to '+money(max)+'.'
 }
 $('amt').oninput()
}
function openGoal(){
 if(!$('amt').reportValidity())return
 goalForm(undefined,{price:+$('amt').value,name:$('purchase').value})
}
function goalForm(i,seed={}){
 const g=state.goals[i]||seed
 show(i===undefined?'Start saving':'Edit goal',`
 <label>Goal name<input id="goalName" required maxlength="50" placeholder="New phone" value="${escapeText(g.name||'')}"></label>
 <div class="pair"><label>Target (₹)<input id="price" type="number" min="1" max="999999999" required value="${g.price||''}"></label><label>Prior savings (₹)<input ${i===undefined?'':'readonly'} id="saved" type="number" min="0" value="${g.saved||0}" required></label></div>
 <small>Existing savings are already outside this budget. Use Add savings for new contributions.</small><label>Plan by<select id="method"><option>How much I can save</option><option>When I want to buy</option></select></label>
 <div id="paceFields" class="pair"><label>Amount (₹)<input type="number" id="pace" min="1" max="999999999" required value="${g.daily||500}"></label><label>Per<select id="unit"><option>Day</option><option>Month</option><option>Year</option></select></label></div>
 <label id="targetLabel">Target date<input id="target" type="date" min="${iso(shift(today,1))}" value="${g.target||iso(shift(today,100))}" required></label>
 <div id="goalResult" aria-live="polite"></div><small>Estimate excludes interest. Monthly and yearly rates use 30 and 365 days.</small>`,()=>{
 const plan=recalc()
 state.goals[i??state.goals.length]={id:g.id,name:$('goalName').value.trim()||'Savings goal',price:+$('price').value,saved:+$('saved').value,daily:plan.daily,target:plan.target}
 setTimeout(()=>$('goals').scrollIntoView(),0)
 })
 function recalc(){
 const deadline=$('method').selectedIndex===1
 $('targetLabel').hidden=!deadline;$('target').disabled=!deadline;$('paceFields').hidden=deadline;$('pace').disabled=deadline
 $('saved').max=$('price').value||999999999
 const gap=+$('price').value-Number($('saved').value)
 const days=deadline?diff(parseDate($('target').value),today):0
 const daily=deadline?Math.max(1,Math.ceil(gap/days)):+$('pace').value/[1,30,365][$('unit').selectedIndex]
 const count=Math.ceil(gap/daily)
 $('goalResult').textContent=!$('price').value||gap<0||!isFinite(count)||daily<=0?'Check the target and savings amounts.':gap===0?'Goal reached':money(gap)+' left · '+money(Math.ceil(daily))+'/day · '+count+' days alone · '+finishDate(count)
 return {daily,target:deadline?$('target').value:null}
 }
 $('method').selectedIndex=g.target&&g.target>iso(today)?1:0
 if(g.daily&&!Number.isInteger(g.daily)){
 const monthly=Math.abs(g.daily*30-Math.round(g.daily*30))<0.000001
 $('unit').selectedIndex=monthly?1:2;$('pace').value=Math.round(g.daily*(monthly?30:365))
 }
 $('form').oninput=recalc
 $('modal').addEventListener('close',()=>{$('form').oninput=null},{once:true})
 recalc()
}
function showDelay(cost){
 const panel=$('delay')
 panel.innerHTML='<h3>Goal delay calculator</h3>'
 if(!state.goals.length){panel.innerHTML+='<small>Create a savings goal to compare dates.</small>';return}
 panel.innerHTML+='<label>Which goal would fund this?<select id="fund">'+options(state.goals.map(g=>escapeText(g.name)))+'</select></label><p id="impact"></p><small>Assumes the same savings pace. Paying from separate spending money leaves the goal unchanged.</small>'
 function update(){
 const g=state.goals[$('fund').selectedIndex],before=daysNeeded(g),after=Math.ceil((g.price-g.saved+cost)/g.daily)
 $('impact').textContent=cost>g.saved?'Only '+money(g.saved)+' saved. This goal cannot cover the whole purchase.':'Using '+money(cost)+' from this goal adds '+(after-before)+' days. '+finishDate(before)+' becomes '+finishDate(after)+'.'
 }
 $('fund').onchange=update;update()
}
function trial(){
 show('Try a purchase','<label>Purchase name<input id="purchase" maxlength="50" placeholder="iPhone"></label>'+amount+'<button class="primary" id="check">Check affordability</button><div id="result" aria-live="polite"></div><small>This preview does not record an expense.</small>')
 $('form').lastElementChild.remove()
 $('form').insertAdjacentHTML('beforeend','<div style="margin-top:12px"><button type="button" onclick="document.getElementById(\'modal\').close()">Close preview</button></div>')
 $('form').lastElementChild.className='row'
 $('form').lastElementChild.insertAdjacentHTML('beforeend','<button type="button" class="primary" onclick="openGoal()">Start saving</button>')
 $('amt').placeholder='100000'
 $('amt').oninput=()=>{$('result').innerHTML=''}
 $('form').onsubmit=e=>{
 e.preventDefault()
 if(!$('amt').reportValidity())return
 const cost=+$('amt').value,remaining=balance-cost,after=remaining-rate*left
 const daily=n=>money(Math.max(0,Math.floor(n/left)))
 const label=remaining<0?'Over budget':after<0?'Risk of a shortfall':'Within budget'
 $('result').innerHTML=`<h2>${label}</h2><div class="row">Safe to spend now <b>${money(balance)}</b></div>
 <div class="row">Purchase price <b>−${money(cost)}</b></div><div class="row">After purchase <b>${money(remaining)}</b></div>
 <div class="row">Daily budget before <b>${daily(balance)}</b></div><div class="row">New daily budget <b>${daily(remaining)}</b></div>
 <p>${remaining<0?'You need '+money(-remaining)+' more to keep your commitments covered.':'At your current spending pace, expect a '+money(Math.abs(after))+(after<0?' shortfall':' surplus')+' by payday.'}</p>`
 $('result').insertAdjacentHTML('beforeend','<section id="delay"></section>')
 showDelay(cost)
 $('result').scrollIntoView({block:'nearest'})
 }
}
$('filter').onchange=render

// Browser-local profiles. Only the encrypted payload, salt and IV are persisted.
const enc=new TextEncoder(),dec=new TextDecoder()
const bytes=n=>crypto.getRandomValues(new Uint8Array(n))
const pack=b=>btoa(Array.from(new Uint8Array(b),x=>String.fromCharCode(x)).join(''))
const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
async function unlockKey(password,salt){
 const material=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function seal(key,salt,json){
 const iv=bytes(12)
 const payload=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(json))
 return JSON.stringify({salt:pack(salt),iv:pack(iv),data:pack(payload)})
}
async function unseal(key,box){
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(box.iv)},key,unpack(box.data))
 return JSON.parse(dec.decode(raw))
}
let account=null,writing=Promise.resolve(),creating=false,dirty=false
function save(){
 if(mode==='demo'){
  try{localStorage.setItem('ss2demo',JSON.stringify(state))}catch{$('notice').textContent='Demo changes will last only for this session.'}
  return
 }
 const {key,salt,id}=account,json=JSON.stringify(state)
 dirty=true
 writing=writing.then(async()=>{
  const box=await seal(key,salt,json)
  localStorage.setItem(id,box)
  if(JSON.stringify(state)===json){dirty=false;$('notice').textContent=''}
 }).catch(()=>{$('notice').textContent='Unable to save. Check browser storage before leaving.'})
}
function gate(create){
 creating=create
 $('nameBox').hidden=!create
 $('username').required=create
 $('greeting').textContent=create?'Create your profile':'Welcome back'
 $('password').autocomplete=create?'new-password':'current-password'
 $('enter').textContent=create?'Create profile':'Log in'
 $('toggle').textContent=create?'Already registered? Log in':'Create a profile'
 $('error').textContent=''
}
function openDashboard(personal){
 $('welcome').hidden=true;$('app').hidden=false
 $('who').textContent=personal?personal.username:'Guest'
 $('exit').textContent=personal?'Log out':'Exit demo'
 $('access').reset()
 load(personal?'mine':'demo',false,personal)
 if(personal&&!state.bills)settings()
}
$('toggle').onclick=()=>gate(!creating)
$('demo').onclick=()=>openDashboard(null)
$('access').onsubmit=async e=>{
 e.preventDefault()
 const name=$('username').value.trim(),email=$('email').value.trim().toLowerCase(),password=$('password').value
 if(creating&&!name){$('error').textContent='Choose a username.';return}
 const buttons=[...$('welcome').querySelectorAll('button')]
 buttons.forEach(b=>b.disabled=true)
 $('error').textContent=''
 try{
  if(!globalThis.crypto?.subtle)throw Error('Use HTTPS or localhost for encrypted profiles.')
  const id='ss3.'+pack(await crypto.subtle.digest('SHA-256',enc.encode(email)))
  const existing=localStorage.getItem(id)
  if(creating&&existing)throw Error('This profile exists in this browser. Choose Log in.')
  if(!creating&&!existing)throw Error('No profile here. Create one or use the browser where you registered.')
  const box=existing?JSON.parse(existing):null
  const salt=box?unpack(box.salt):bytes(16)
  const key=await unlockKey(password,salt)
  let profile
  if(box){
   try{profile=await unseal(key,box)}catch{throw Error('Could not unlock this profile. Check your password.')}
  }else{
   profile={username:name,pay:1,rows:[],goals:[]}
   localStorage.setItem(id,await seal(key,salt,JSON.stringify(profile)))
  }
  account={id,key,salt}
  openDashboard(profile)
 }catch(err){$('error').textContent=err.message}
 finally{buttons.forEach(b=>b.disabled=false)}
}
$('exit').onclick=async()=>{
 await writing
 if(dirty)return
 $('app').hidden=true
 location.reload()
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
