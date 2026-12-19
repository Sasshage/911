import {EX,DIV,DAY,parse,fmt,rate,series,change,record} from './core.js'
const $=id=>document.getElementById(id)
const paths={
 swap:'M3 8h18l-5-5M21 16H3l5 5',
 star:'M12 2l3 6.4 7 1-5.1 5 .9 7L12 18l-6 3.4 1-7-5-5 7-1z',
 shield:'M12 2l8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5z M12 6v11',
 settings:'M9 4l1-2h4l1 2 2 1 2.4-.2 2 3.5L20 10v4l1.4 1.7-2 3.5L17 19l-2 1-1 2h-4l-1-2-2-1-2.4.2-2-3.5L4 14v-4L2.6 8.3l2-3.5L7 5z M15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0',
 down:'M6 9l6 6 6-6',close:'M5 5l14 14M19 5L5 19',
 refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-6v6h6m-5 5a8 8 0 0 0 14 4l3-3m0 6v-6h-6',
 copy:'M9 9h11v12H9z M15 6V3H3v12h3',
 graph:'M3 4v16h18M6 14l5-5 4 3 6-7',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
 sort:'M8 20V4L4 8m12-4v16l4-4',check:'M4 12l5 5L20 6',
 rise:'M2 17l8-8 5 5 7-8m-6 0h6v6',fall:'M2 7l8 8 5-5 7 8m-6 0h6v-6'
}
const ico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=ico(el.dataset.icon))
const [names,icons,seed]=await Promise.all(['names','icons','history'].map(x=>fetch('./'+x+'.json').then(r=>r.json())))
const ru=['Божественная сфера','Сфера возвышения','Сфера хаоса','Сфера ваал','Сфера отмены','Зеркало Каландры','Сфера алхимии','Сфера царей','Сфера удачи','Совершенная сфера возвышения','Большая сфера возвышения','Совершенная сфера хаоса','Древний усилитель','Сфера архитектора','Сфера мастера','Осколок мастера','Сфера усиления','Сфера стеклодува','Осколок удачи','Дестабилизатор ядра','Кристаллизованная порча','Резец чародея','Сфера раскола','Большая сфера царей','Сфера жертвоприношения Копека','Малая сфера златокузнеца','Совершенная сфера златокузнеца','Совершенная сфера царей','Доспешный лом','Усилитель чародея ваал','Усилитель бронника ваал','Усилитель кузнеца ваал','Сфера культивации ваал','Локон Хинекоры','Призма камнереза','Большая сфера хаоса','Большая сфера златокузнеца','Большая сфера усиления','Большая сфера превращения','Сфера жертвоприношения Камасы','Совершенная сфера усиления','Совершенная сфера превращения','Осколок царей','Осколок превращения','Сфера превращения','Катализатор ваал','Точильный камень','Свиток мудрости','Сфера жертвоприношения Яомака','Сфера жертвоприношения Югула','Пылающий поток','Ледяной поток','Искрящийся поток','Совершенный поток','Поток пустоты','Сфера извлечения']
const keys=Object.keys(names)
const translations=Object.fromEntries(keys.map((k,i)=>[k,ru[i]||'']))
const alias=['див дивайн бож div','экз экзальт экс выха ex','хаос хаоска chaos','ваал','аннул анул','миррор зеркало']
const includes=(k,q)=>(names[k]+' '+translations[k]+' '+(alias[keys.indexOf(k)]||'')).toLowerCase().includes(q.trim().toLowerCase())
const img=k=>'<img alt="" src="'+icons[k]+'">'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=(t,day=true)=>new Date(t).toLocaleString('ru-RU',{...(day?{day:'2-digit',month:'2-digit'}:{}),hour:'2-digit',minute:'2-digit'})
function read(key,fallback){try{return JSON.parse(localStorage.getItem('er-'+key))??fallback}catch{return fallback}}
function save(key,x){try{localStorage.setItem('er-'+key,JSON.stringify(x))}catch{}}
let leagues=read('leagues',Object.keys(seed))
let {league=leagues[0],from=DIV,to=EX,base=EX,interval=60}=read('prefs',{})
let fav=new Set(read('fav',[])), onlyFav=false, sort='',dir=1,editing='amount', active, values,prices
let timer,request,toastTimer,lastCheck=0,unavailable=false
function prefs(){save('prefs',{league,from,to,base,interval})}
function available(k){return k&&names[k]&&prices[k]>0}
function reset(lg){
 const old=read('data-'+lg,null)
 const initial=seed[lg]
 if(!initial&&!old)return false
 if(old&&(!initial||old.current.time>=initial.at(-1)[0])){
  active=old.current;values=old.values
 }else{
  values=initial
  const [time,p]=values.at(-1)
  active={time,p,source:'Craft Assistant'}
 }
 league=lg
 lastCheck=0;unavailable=false
 render()
 return true
}
function render(){
 prices=active.p
 if(!available(from))from=DIV
 if(!available(to)||from===to)to=from===EX?DIV:EX
 if(!available(base))base=EX
 $('lg').textContent=league
 $('league').title='Лига · '+league
 $('source').textContent='Источник · '+active.source
 setStatus()
 pair()
 table()
}
function setStatus(){
 const stale=Date.now()-active.time>12*3600000
 $('auto').classList.toggle('idle',!interval||unavailable||stale)
 $('auto').querySelector('span').textContent=interval?'Автообновление · '+(interval===60?'60 с':interval/60+' мин'):'Автообновление выкл.'
 const today=new Date().toDateString()===new Date(active.time).toDateString()
 $('stamp').textContent=(unavailable||stale?'Архив · ':active.retrieved?'Получено в ':active.source==='Craft Assistant'?'Сводка на ':'Данные на ')+date(active.time,!today)
 $('stamp').title=active.source+' · '+date(active.time)+(lastCheck?' · Проверено в '+date(lastCheck,false):'')
}
function notice(s){
 clearTimeout(toastTimer);$('toast').textContent=s;$('toast').classList.add('show')
 toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3000)
}
function schedule(){clearTimeout(timer);if(interval)timer=setTimeout(()=>refresh(),interval*1000)}
async function refresh(manual=false,target=league){
 if(request?.target===target)return
 const job={target};request=job
 clearTimeout(timer)
 $('refresh').classList.add('busy')
 try{
  const r=await fetch('./api/market?league='+encodeURIComponent(target),{cache:'no-store',signal:AbortSignal.timeout(24000)})
  const {current,leagues:lg,fallback}=await r.json()
  if(job!==request)return
  if(lg?.length){leagues=lg;save('leagues',lg)}
  if(!current?.p?.[EX]||!current.p[DIV]||!current.time)throw Error('offline')
  if(league!==target){
   if(!reset(target)){league=target;values=[[current.time,current.p]];active=current}
  }
  const changed=current.time>active.time
  if(current.time>=active.time){
   if(fallback?.time>active.time&&fallback.time<current.time)values=record(values,fallback)
   values=record(values,current)
   active=current
   save('data-'+league,{current,values})
  }
  unavailable=false;lastCheck=Date.now()
  render()
  if(manual)notice(changed?'Курсы обновлены':'Проверено. Новых цен пока нет')
 }catch{
  if(job!==request)return
  if(league===target){unavailable=true;setStatus()}
  if(manual||league!==target)notice('Источник недоступен. Сохранены последние цены')
 }finally{
  if(request===job){request=null;$('refresh').classList.remove('busy');schedule()}
 }
}
function option(k){return img(k)+'<span>'+names[k]+'</span>'+ico('down')}
function pair(){
 for(const [id,k,title] of [['from',from,'Отдаёте'],['to',to,'Получаете'],['base',base,'Цены в таблице']]){
  $(id).innerHTML=option(k)
  $(id).title=title+' · '+names[k]
 }
 $('ratio').innerHTML='1 '+names[from]+' &nbsp;≈&nbsp; <strong>'+fmt(rate(prices,from,to))+' '+names[to]+'</strong>'
 calculate();prefs()
}
function calculate(){
 const n=parse($(editing).value),forward=editing==='amount'
 const dest=forward?'output':'amount'
 $(dest).value=n===null||!isFinite(n)?'':fmt(n*(forward?rate(prices,from,to):rate(prices,to,from)))
 for(const id of ['amount','output']){
  const input=$(id),len=input.value.length
  input.style.fontSize=''
  if(len>5)input.style.fontSize=Math.min(parseFloat(getComputedStyle(input).fontSize),Math.max(14,input.clientWidth/len*1.55))+'px'
 }
}
for(const id of ['amount','output']){
 const el=$(id)
 el.oninput=()=>{
  if(Number.isNaN(parse(el.value)))el.value=el.dataset.previous||''
  el.dataset.previous=el.value;editing=id;calculate()
 }
 el.onfocus=()=>{el.dataset.previous=el.value;el.select()}
}
window.addEventListener('resize',calculate)
function swap(){[from,to]=[to,from];pair()}
$('swap').onclick=swap
$('copy').onclick=async()=>{
 const text=$('ratio').textContent.replace(/\s+/g,' ')
 try{await navigator.clipboard.writeText(text);notice('Курс скопирован')}
 catch{const range=document.createRange();range.selectNodeContents($('ratio'));getSelection().removeAllRanges();getSelection().addRange(range);notice('Курс выделен для копирования')}
}
function spark(points,full=false){
 if(points.length<2)return '—'
 const ys=points.map(x=>x[1]),min=Math.min(...ys),max=Math.max(...ys)
 const x0=points[0][0],span=points.at(-1)[0]-x0||1,w=full?420:154,h=full?150:48
 const line=points.map(([t,n],i)=>(i?'L':'M')+((t-x0)/span*w).toFixed(1)+' '+(max===min?h/2:h-5-(n-min)/(max-min)*(h-10)).toFixed(1)).join(' ')
 const id='fill'+(++seq)
 return '<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".19"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="'+line+'V'+h+'H0Z" stroke="none" fill="url(#'+id+')"/><path d="'+line+'" vector-effect="non-scaling-stroke"/></svg>'
}
let seq=0
function percent(x){return x===null?'—':(x>0?'+':'')+x.toLocaleString('ru-RU',{maximumFractionDigits:2})+'%'}
function table(){
 const data=keys.filter(k=>available(k)&&k!==base&&(!onlyFav||fav.has(k))&&includes(k,$('query').value)).map(k=>{
  const points=series(values,k,base)
  return {k,name:names[k],price:rate(prices,k,base),points,day:change(points)}
 })
 if(sort)data.sort((a,b)=>a[sort]===null?1:b[sort]===null?-1:dir*(sort==='name'?a.name.localeCompare(b.name):a[sort]-b[sort]))
 document.querySelectorAll('[data-sort]').forEach(b=>{
  const on=b.dataset.sort===sort
  b.classList.toggle('sorted',on)
  b.innerHTML=b.textContent+ico(on?'down':'sort')
  if(on&&dir===1)b.firstElementChild.style.transform='rotate(180deg)'
 })
 $('rows').innerHTML=data.map(({name,k,price,points,day})=>{
  const color=day===null||Math.abs(day)<.005?'':day>0?'up':'down'
  const trend=points.at(-1)[1]-points[0][1]
  return '<div class="row data" data-id="'+k+'"><div class="currency"><button class="star '+(fav.has(k)?'chosen':'')+'" aria-label="'+(fav.has(k)?'Убрать из избранного':'В избранное')+' · '+name+'" aria-pressed="'+fav.has(k)+'">'+ico('star')+'</button><button title="В конвертер">'+img(k)+'<span>'+name+'<small>'+translations[k]+'</small></span></button></div><button class="price" title="В конвертер">'+fmt(price)+img(base)+'</button><div class="change '+color+'">'+(color?ico(day>0?'rise':'fall'):'')+percent(day)+'</div><button class="spark '+(trend===0?'':trend>0?'up':'down')+'" aria-label="История · '+name+'">'+spark(points)+'</button></div>'
 }).join('')||'<div class="empty">'+(onlyFav&&!fav.size?'Нажмите на звезду рядом с валютой, чтобы добавить её в избранное.':onlyFav&&fav.size===1&&fav.has(base)?'Выберите другую валюту для отображения цен.':'Валюты не найдены')+'</div>'
}
$('rows').onclick=e=>{
 const k=e.target.closest('[data-id]')?.dataset.id
 if(!k)return
 if(e.target.closest('.star')){
  fav.has(k)?fav.delete(k):fav.add(k);save('fav',[...fav]);table();return
 }
 if(e.target.closest('.spark'))return chart(k,base)
 from=k;to=base;editing='amount';pair();window.scrollTo({top:0,behavior:'smooth'})
}
for(const b of document.querySelectorAll('[data-sort]'))b.onclick=()=>{
 dir=sort===b.dataset.sort?-dir:b.dataset.sort==='name'?1:-1
 sort=b.dataset.sort;table()
}
$('query').oninput=table
function tab(f){
 onlyFav=f
 $('converter').classList.toggle('active',!f)
 $('favorites').classList.toggle('active',f)
 document.querySelector('.tools h2').textContent=f?'Избранное':'Курсы валют'
 $('query').value='';table()
 if(f)$('market').scrollIntoView({behavior:'smooth'})
 else window.scrollTo({top:0,behavior:'smooth'})
}
$('converter').onclick=()=>tab(false)
$('favorites').onclick=()=>tab(true)
const modal=document.querySelector('dialog')
$('close').onclick=()=>modal.close()
modal.onclick=e=>{
 const r=modal.getBoundingClientRect()
 if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close()
}
function dialog(title,html){
 modal.querySelector('h2').textContent=title
 $('content').innerHTML=html
 modal.showModal()
}
function choose(type){
 const curr={from,to,base}[type]
 dialog(type==='base'?'Показывать цены в':'Выберите валюту','<label class="search">'+ico('search')+'<input id="lookup" placeholder="Название валюты" type="search" aria-label="Название валюты"></label><div class="options" id="options"></div>')
 function draw(){
  $('options').innerHTML=keys.filter(k=>available(k)&&includes(k,$('lookup').value)).map(k=>'<button data-key="'+k+'" class="option '+(curr===k?'selected':'')+'">'+img(k)+names[k]+(curr===k?ico('check'):'')+'</button>').join('')||'<div class="empty">Валюты не найдены</div>'
 }
 draw();$('lookup').oninput=draw;$('lookup').focus()
 $('lookup').onkeydown=e=>{if(e.key==='Enter')$('options').querySelector('button')?.click()}
 $('options').onclick=e=>{
  const k=e.target.closest('[data-key]')?.dataset.key
  if(!k||!available(k))return
  if(type==='base'){base=k;table()}
  else if(type==='from'&&k===to||type==='to'&&k===from)swap()
  else if(type==='from')from=k
  else to=k
  modal.close();pair()
 }
}
for(const type of ['from','to','base'])$(type).onclick=()=>choose(type)
$('league').onclick=()=>{
 dialog('Торговая лига',leagues.map((l,i)=>'<button class="option '+(l===league?'selected':'')+'" data-lg="'+i+'">'+esc(l)+(l===league?ico('check'):'')+'</button>').join(''))
 document.querySelectorAll('[data-lg]').forEach(b=>b.onclick=()=>{
  const l=leagues[+b.dataset.lg];modal.close()
  if(l!==league){reset(l);refresh(false,l)}
 })
}
function chart(a,b){
 const points=series(values,a,b),n=points.at(-1)[1]
 dialog('График курса','<p>1 '+names[a]+' ≈ <b>'+fmt(n)+' '+names[b]+'</b></p>'+(points.length<2?'<p>Пока доступна только одна котировка.</p>':'<div class="chart '+(n>=points[0][1]?'up':'down')+'">'+spark(points,true)+'</div><div class="extremes"><span>'+date(points[0][0])+'</span><span>'+date(points.at(-1)[0])+'</span></div>')+'<p>История за 7 дней · '+names[b]+'</p><div class="points">'+points.reverse().map(([t,v])=>'<div><span>'+date(t)+'</span><b>'+fmt(v)+'</b></div>').join('')+'</div>')
}
$('graph').onclick=()=>chart(from,to)
$('settings').onclick=$('auto').onclick=()=>{
 dialog('Настройки','<label class="setting">Автообновление<select id="frequency">'+[60,300,900,0].map(t=>'<option value="'+t+'" '+(t===interval?'selected':'')+'>'+(t?t/60+' мин':'Выкл.')+'</option>').join('')+'</select></label><p>Проверка выполняется, пока страница открыта. Биржа публикует цены с задержкой. Частота проверки не влияет на время публикации.</p><p>Настройки и избранное сохраняются в этом браузере.</p>')
 $('frequency').onchange=()=>{interval=+$('frequency').value;schedule();setStatus();prefs()}
}
$('stamp').onclick=$('help').onclick=$('source').onclick=()=>{
 dialog('О котировках','<p><b>'+active.source+' · '+esc(league)+'</b><br>'+(active.retrieved?'Получено ':'Данные на ')+date(active.time)+' по местному времени.'+(lastCheck?'<br>Последняя проверка в '+date(lastCheck,false)+'.':'')+'</p><p>'+(unavailable?'Нет связи с рынком. Показаны сохранённые цены. ':'')+'Проверяем сводку poe.ninja через Exiled Exchange 2 и почасовые данные биржи PoE 2. Резервная сводка Craft Assistant обновляется раз в несколько часов.</p><p>Сумма умножается на цену первой валюты в Exalted Orb и делится на цену второй. Итог ориентировочный. Цена конкретной сделки может отличаться.</p><p>Изменение за сутки рассчитано по ближайшей котировке к отметке 24 часа назад (±6 часов). График строится по сохранённым ценам за неделю.</p><p>Иконки валют © Grinding Gear Games. Независимый проект.</p>')
}
$('refresh').onclick=()=>refresh(true)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&interval&&Date.now()-lastCheck>=interval*1000)refresh()})
if(!reset(league))reset(Object.keys(seed)[0])
refresh()
