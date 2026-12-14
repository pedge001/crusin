const http=require('node:http'),fs=require('node:fs')
const types={html:'text/html',js:'text/javascript',css:'text/css',woff2:'font/woff2',webp:'image/webp',txt:'text/plain'}
http.createServer((req,res)=>{
 const path=req.url.split('?')[0]
 const name=path==='/'?'index.html':path.slice(1)
 if(!/^[\w-]+\.\w+$/.test(name))return res.writeHead(404).end()
 fs.readFile(__dirname+'/'+name,(err,data)=>{
  if(err)return res.writeHead(404).end()
  res.setHeader('Content-Type',types[name.split('.')[1]]||'application/octet-stream')
  res.end(data)
 })
}).listen(process.env.PORT||3000,'0.0.0.0')
