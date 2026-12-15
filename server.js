const http=require('node:http'),fs=require('node:fs')
const model=require('./model')(__dirname+'/demo.sqlite')
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 try{
 if(req.headers.host!=='127.0.0.1:4389')throw Error('Use the local demo URL')
 if(req.url==='/'&&req.method==='GET'){
 res.setHeader('Content-Type','text/html; charset=utf-8')
 return res.end(fs.readFileSync(__dirname+'/index.html'))
 }
 res.setHeader('Content-Type','application/json')
 if(req.url==='/state'&&req.method==='GET')return res.end(JSON.stringify(model.state()))
 if(req.url==='/action'&&req.method==='POST'&&req.headers.origin==='http://127.0.0.1:4389'&&req.headers['content-type']==='application/json'){
 let body=''
 for await(const chunk of req){body+=chunk;if(body.length>1024)throw Error('Invalid request')}
 return res.end(JSON.stringify(model.act(JSON.parse(body))))
 }
 throw Error('Invalid request')
 }catch(e){res.statusCode=400;res.end(JSON.stringify({error:e.message}))}
}).listen(4389,'127.0.0.1',()=>console.log('http://127.0.0.1:4389'))

