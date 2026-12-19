import {createServer} from 'node:http'
import app from './dist/server/index.js'
const port=Number(process.env.PORT||process.argv[process.argv.indexOf('--port')+1])||3000
createServer(async(req,res)=>{
 try{
  const response=await app.fetch(new Request('http://localhost'+req.url))
  res.writeHead(response.status,Object.fromEntries(response.headers))
  res.end(Buffer.from(await response.arrayBuffer()))
 }catch(e){console.error(e.message);res.writeHead(500);res.end()}
}).listen(port,'0.0.0.0',()=>console.log('Exile Rates on port '+port))
