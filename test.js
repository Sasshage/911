import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {EX,DIV,DAY,parse,rate,fmt,change,series,record} from './public/core.js'
import {overview,digest,priceSet} from './market.js'
const history=JSON.parse(readFileSync('public/history.json'))
const names=JSON.parse(readFileSync('public/names.json'))
test('League history and conversions',()=>{
 for(const points of Object.values(history)){
  for(const [t,p] of points){
   assert(t>0&&p[EX]===1&&p[DIV]>0)
   for(const a in p){
    assert(names[a]&&p[a]>0)
    for(const b in p)assert(Math.abs(rate(p,a,b)*rate(p,b,a)-1)<1e-10)
   }
  }
  const s=series(points,DIV,EX)
  assert(s.length>1)
  assert(s.at(-1)[0]-s[0][0]<=DAY*7)
 }
})
test('Decimal separator, zero, rare currency prices',()=>{
 assert.equal(parse('1 000,50'),1000.5)
 assert.equal(parse('.25'),.25)
 assert.equal(parse('0'),0)
 assert.equal(parse(''),null)
 assert(Number.isNaN(parse('-2')))
 assert(Number.isNaN(parse('NaN')))
 assert(parse(fmt(1/12000000))>0)
 assert.equal(rate({a:1},'a','b'),null)
})
test('Comparison requires a price near 24h ago',()=>{
 assert.equal(change([[0,1],[DAY,2]]),100)
 assert.equal(change([[0,1],[DAY/3,2]]),null)
 assert.equal(change([[0,1],[DAY*2,2]]),null)
})
test('Storage never rolls back, coalesces close prices',()=>{
 const v=[[1,{}],[DAY,{}]]
 assert.equal(record(v,{time:2,p:{}}),v)
 assert.equal(record(v,{time:DAY,p:{}}).length,2)
})
test('Market volumes and cross rate through Divine, separate leagues',()=>{
 const m=(a,b,x,y,league='A')=>({league,market_pair:[a,b],volume_traded:{[a]:x,[b]:y}})
 const markets=[m(EX,DIV,100,2),m(EX,'x',40,2),m('z',DIV,5,1),m('y',EX,3,3),m(EX,DIV,1,2,'B'),m('a',EX,0,1)]
 const d=digest({markets},{[EX]:1,[DIV]:1,x:1,z:1,y:1,a:1})
 assert.deepEqual(d.get('A'),{[EX]:1,[DIV]:50,x:20,z:10,y:1})
 assert(!d.has('B'))
})
test('EE2 prices and missing data',()=>{
 const p=overview({core:{rates:{exalted:200,chaos:10}},itemOverviews:[{type:'Currency',lines:[{name:'Vaal Orb',primaryValue:.1},{name:'Regal Orb',primaryValue:.25}]}]},names)
 assert.equal(p.CurrencyCorrupt,20)
 assert.equal(p.CurrencyRerollRare,20)
 assert.equal(overview({},names),null)
 assert.equal(priceSet(undefined,names),null)
})
