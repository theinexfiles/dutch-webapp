import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {handleApi,MemoryStore} from '../game/server.js';
const store=new MemoryStore();
http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://127.0.0.1:5173');
    if(url.pathname.startsWith('/api/rooms')){
      const chunks=[];for await(const c of req)chunks.push(c);
      const request=new Request(url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})});
      const response=await handleApi(request,store);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());return;
    }
    const files={'/':['index.html','text/html'],'/index.html':['index.html','text/html'],'/style.css':['style.css','text/css'],'/app.js':['app.js','text/javascript']};
    const entry=files[url.pathname];if(!entry){res.writeHead(404);res.end('Not found');return;}
    res.setHeader('Content-Type',entry[1]+'; charset=utf-8');res.end(await readFile(new URL('../game-ui/'+entry[0],import.meta.url)));
  }catch(e){res.writeHead(500);res.end(e.message);}
}).listen(5173,'127.0.0.1',()=>console.log('Dutch local preview: http://127.0.0.1:5173'));
