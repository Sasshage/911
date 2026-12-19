const EX='CurrencyAddModToRare', DIV='CurrencyModValues', CHAOS='CurrencyRerollRare'
const HOUR=3600000
const good=x=>Number.isFinite(x)&&x>0
const memo=new Map()
function cached(id,ms,fn){
 for(const [key,v] of memo)if(v.until<Date.now())memo.delete(key)
 const prev=memo.get(id)
 if(prev?.until>Date.now())return prev.data
 const data=fn().catch(()=>null)
 memo.set(id,{until:Date.now()+ms,data})
 data.then(x=>{if(!x&&memo.get(id)?.data===data)memo.get(id).until=Date.now()+55000})
 return data
}
async function load(url,timeout=6500){
 const res=await fetch(url,{headers:{'User-Agent':'ExileRates/1.0 (PoE 2 currency converter)','Accept':'application/json, */*'},signal:AbortSignal.timeout(timeout)})
 if(!res.ok)throw Error('HTTP '+res.status)
 return res
}
// Exiled Exchange 2 quotes in Divine Orbs. Normalize every price to Exalted.
export function overview(data,names){
 const rate=data.core?.rates?.exalted
 if(!good(rate))return null
 const keys=new Map(Object.entries(names).map(([k,n])=>[n,k]))
 const prices={[EX]:1,[DIV]:rate}
 for(const section of data.itemOverviews||[]){
  if(section.type!=='Currency')continue
  for(const item of section.lines||[]){
   const k=keys.get(item.name)
   if(k && k!==DIV && k!==EX && good(item.primaryValue))prices[k]=item.primaryValue*rate
  }
 }
 if(good(data.core.rates.chaos))prices[CHAOS]=rate/data.core.rates.chaos
 return Object.keys(prices).length>=5?prices:null
}
async function exchange(league,names){
 const id=['Standard','Hardcore'].includes(league)?league.toLowerCase():league
 const r=await load('https://api.exiledexchange2.dev/proxy/'+encodeURIComponent(id)+'/overviewData.json')
 const data=await r.json(),p=overview(data,names)
 if(!p)return null
 const ts=Date.parse(r.headers.get('Last-Modified')||data.updatedAt||'')
 const time=ts>0 && ts<=Date.now()+60000?ts:Date.now()-Math.max(0,Number(r.headers.get('age'))||0)*1000
 return {p,time,source:'poe.ninja · EE2',retrieved:!(ts>0)}
}
// Official hourly trade volume. Direct exchange with Exalted has priority.
export function digest(data,names){
 const leagues=new Map()
 for(const m of data.markets||[]){
  if(!m.market_pair||!m.volume_traded)continue
  const [a,b]=m.market_pair, v=m.volume_traded
  if(!good(v[a])||!good(v[b]))continue
  const x=a.split('/').pop(), y=b.split('/').pop()
  if(!Object.hasOwn(names,x)||!Object.hasOwn(names,y))continue
  if(!leagues.has(m.league))leagues.set(m.league,{[EX]:{},[DIV]:{},[CHAOS]:{}})
  const pairs=leagues.get(m.league)
  if(pairs[x])pairs[x][y]=v[a]/v[b]
  if(pairs[y])pairs[y][x]=v[b]/v[a]
 }
 const result=new Map()
 for(const [league,pairs] of leagues){
  const p={[EX]:1,...pairs[EX]}
  if(!good(p[DIV]))continue
  for(const via of [DIV,CHAOS])if(good(p[via]))for(const [id,r] of Object.entries(pairs[via]))p[id]??=p[via]*r
  if(Object.keys(p).length>=5)result.set(league,p)
 }
 return result
}
async function hourly(names){
 const time=Math.floor(Date.now()/HOUR)*HOUR
 const data=await (await load('https://web.poecdn.com/api/currency-exchange/poe2/'+(time-HOUR)/1000)).json()
 return {time,markets:digest(data,names)}
}
export async function unpack(res){
 const bytes=new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 const dec=new TextDecoder()
 for(let i=0;i+512<=bytes.length;){
  const size=parseInt(dec.decode(bytes.subarray(i+124,i+136)),8)
  if(!Number.isSafeInteger(size)||size<0||size>5000000)break
  if(dec.decode(bytes.subarray(i,i+100)).split('\0')[0]==='package/prices.json')
   return JSON.parse(dec.decode(bytes.subarray(i+512,i+512+size)))
  i+=512+Math.ceil(size/512)*512
 }
 throw Error('No price document')
}
async function snapshot(){
 const registry='https://registry.npmjs.org/poe2-craft-assistant-prices'
 const {version}=await (await load(registry+'/latest')).json()
 if(!/^\d+\.\d+\.\d+$/.test(version))throw Error('Bad version')
 return cached('v'+version,HOUR,()=>unpackFrom(registry+'/-/poe2-craft-assistant-prices-'+version+'.tgz'))
}
async function unpackFrom(url){return unpack(await load(url))}
export function priceSet(doc,names){
 const p={[EX]:1}
 for(const k in names)if(good(doc?.items[k]?.[2]))p[k]=doc.items[k][2]
 if(!p[DIV]||!Date.parse(doc.updatedAt))return null
 return {p,time:Date.parse(doc.updatedAt),source:'Craft Assistant'}
}
export async function market(request,names,seed){
 const league=new URL(request.url).searchParams.get('league')
 const docs=await cached('docs',300000,snapshot)
 const leagues=docs?.meta?.leagues?.map(v=>v.name).filter(s=>typeof s==='string'&&s.length<85).slice(0,12)||Object.keys(seed)
 if(!leagues.includes(league)&&!Object.hasOwn(seed,league))return Response.json({leagues},{status:404})
 const fallback=priceSet(Object.entries(docs?.leagues||{}).find(([slug,d])=>d.league===league&&!slug.startsWith('official-'))?.[1],names)
 const fast=await cached('ee'+league,55000,()=>exchange(league,names))
 let current=fast
 if(!fast||Date.now()-fast.time>HOUR){
  const row=await cached('hour'+Math.floor(Date.now()/HOUR),HOUR,()=>hourly(names))
  const p=row?.markets.get(league)
  if(p&&(!current||row.time>current.time))current={p,time:row.time,source:'Биржа PoE 2'}
 }
 if(fallback&&(!current||fallback.time>current.time+HOUR))current=fallback
 return Response.json({leagues,current,fallback},{headers:{'Cache-Control':'no-store'}})
}
