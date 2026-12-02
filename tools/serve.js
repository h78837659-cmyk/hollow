// tiny static server with Range support (video seeking): node serve.js <dir> <port>
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||'.'),port=+(process.argv[3]||5173);
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4','.svg':'image/svg+xml'};
const outDir=process.argv[4];
http.createServer((req,res)=>{
 if(req.method==='POST'&&outDir&&req.url.startsWith('/save/')){const f=path.join(outDir,path.basename(req.url));const ch=[];req.on('data',c=>ch.push(c));req.on('end',()=>{fs.writeFileSync(f,Buffer.concat(ch));res.end('saved '+f);});return;}
 let p=path.join(root,decodeURIComponent(req.url.split('?')[0]));
 if(!p.startsWith(root))return res.writeHead(403).end();
 if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');
 if(!fs.existsSync(p))return res.writeHead(404).end('nf');
 const size=fs.statSync(p).size,type=types[path.extname(p)]||'application/octet-stream',m=/bytes=(\d*)-(\d*)/.exec(req.headers.range||'');
 if(m){const s=+m[1]||0,e=m[2]?+m[2]:size-1;res.writeHead(206,{'Content-Type':type,'Content-Range':`bytes ${s}-${e}/${size}`,'Accept-Ranges':'bytes','Content-Length':e-s+1});return fs.createReadStream(p,{start:s,end:e}).pipe(res);}
 res.writeHead(200,{'Content-Type':type,'Accept-Ranges':'bytes','Content-Length':size});fs.createReadStream(p).pipe(res);
}).listen(port,()=>console.log('serving',root,'on',port));
