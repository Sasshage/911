export const EX='CurrencyAddModToRare', DIV='CurrencyModValues', DAY=86400000
export function parse(s){
 const t=s.replace(/\s/g,'').replace(',','.')
 if(!/^\d*\.?\d*$/.test(t)||!Number.isFinite(+t))return NaN
 return t&&t!=='.'?+t:null
}
export function fmt(n,group=true){
 if(!Number.isFinite(n))return '—'
 return n.toLocaleString('ru-RU',{maximumFractionDigits:n===0?0:Math.max(2,Math.min(16,4-Math.floor(Math.log10(Math.abs(n))))),useGrouping:group})
}
export function rate(prices,a,b){
 return prices[a]>0&&prices[b]>0?prices[a]/prices[b]:null
}
export function series(values,a,b){
 const end=values.at(-1)[0]
 return values.filter(([t])=>end-t<=7*DAY).map(([t,p])=>[t,rate(p,a,b)]).filter(([,n])=>n!==null)
}
export function change(points){
 if(points.length<2)return null
 const [end,now]=points.at(-1),target=end-DAY
 const near=points.reduce((a,b)=>Math.abs(a[0]-target)<Math.abs(b[0]-target)?a:b)
 return Math.abs(near[0]-target)<=6*3600000?(now/near[1]-1)*100:null
}
export function record(list,current){
 const {p,time}=current
 if(time<list.at(-1)[0])return list
 const trimmed=list.filter(([t])=>t!==time&&time-t<8*DAY)
 if(trimmed.length>1&&time-trimmed.at(-2)[0]<1800000)trimmed.pop()
 return [...trimmed,[time,p]]
}
