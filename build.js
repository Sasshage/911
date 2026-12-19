import fs from 'node:fs'
const root='public/'
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',json:'application/json',woff2:'font/woff2',webp:'image/webp',svg:'image/svg+xml',txt:'text/plain; charset=utf-8'}
const assets={}
for(const f of fs.readdirSync(root)){
 assets['/'+f]=[types[f.split('.').pop()],fs.readFileSync(root+f).toString('base64')]
}
const worker=fs.readFileSync('market.js','utf8').replaceAll('export ','')+
'\nconst assets='+JSON.stringify(assets)+';\n'+
`const bytes=path=>Uint8Array.from(atob(assets[path][1]),c=>c.charCodeAt(0))
const json=path=>JSON.parse(new TextDecoder().decode(bytes(path)))
const names=json('/names.json'), seed=json('/history.json')
export default {async fetch(request){
 const path=new URL(request.url).pathname
 if(path==='/api/market')return market(request,names,seed)
 const file=path==='/'?'/index.html':path
 if(!Object.hasOwn(assets,file))return new Response('404',{status:404})
 return new Response(bytes(file),{headers:{'Content-Type':assets[file][0],'Cache-Control':/\\.(woff2|webp)$/.test(file)?'public, max-age=86400':'no-cache'}})
}}`
fs.mkdirSync('dist/server',{recursive:true})
fs.writeFileSync('dist/server/index.js',worker)
