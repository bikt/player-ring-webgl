const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {createImageSettingsStore}=require('./image-settings-store.cjs');
const {createStandSettingsStore}=require('./stand-settings-store.cjs');
const root=path.resolve(__dirname,'..');
const imageSettings=createImageSettingsStore({
  files:[path.join(root,'index.html')],
  backupDir:path.join(root,'backups/image-settings')
});
const standSettings=createStandSettingsStore({files:[path.join(root,'index.html')],backupDir:path.join(root,'backups/stand-settings')});
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(data));}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.mp3':'audio/mpeg','.json':'application/json'};
http.createServer((req,res)=>{
  let name;try{name=decodeURIComponent(new URL(req.url,'http://127.0.0.1:8767').pathname).replace(/^\/+/, '')||'index.html';}catch{res.writeHead(400).end();return;}
  if(name==='__stand/image-defaults'||name==='__stand/defaults'){
    if(req.method!=='POST'){json(res,405,{ok:false,error:'Нужен запрос сохранения.'});return;}
    const host=req.headers.host;
    if(!['127.0.0.1:8767','localhost:8767'].includes(host)||req.headers.origin!=='http://'+host){json(res,403,{ok:false,error:'Сохранение доступно только из локального стенда.'});return;}
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')){json(res,415,{ok:false,error:'Неверный формат настроек.'});return;}
    let body='',bytes=0,tooLarge=false;
    req.on('data',chunk=>{
      bytes+=chunk.length;
      if(bytes>16384){if(!tooLarge)json(res,413,{ok:false,error:'Слишком большой набор настроек.'});tooLarge=true;return;}
      body+=chunk.toString('utf8');
    });
    req.on('end',()=>{
      if(tooLarge)return;
      let payload;try{payload=JSON.parse(body);}catch{json(res,400,{ok:false,error:'Не удалось прочитать настройки.'});return;}
      try{json(res,200,{ok:true,defaults:(name==='__stand/defaults'?standSettings:imageSettings).save(payload?.settings)});}
      catch(error){console.error('Stand settings:',error.message);json(res,400,{ok:false,error:error.message});}
    });
    req.on('error',()=>{if(!res.headersSent)json(res,400,{ok:false,error:'Запрос сохранения прерван.'});});
    return;
  }
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return;}
  const file=path.resolve(root,name);
  if(!file.toLowerCase().startsWith(root.toLowerCase()+path.sep)||name.split(/[\\/]/).some(part=>part.startsWith('.')||part==='backups'||part==='tools')){res.writeHead(403).end();return;}
  fs.stat(file,(error,stat)=>{
    if(error||!stat.isFile()){res.writeHead(404).end();return;}
    const headers={'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','Accept-Ranges':'bytes'};
    let start=0,end=stat.size-1,status=200;
    if(req.headers.range){const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);if(match){start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]));if(start>end){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`}).end();return;}status=206;headers['Content-Range']=`bytes ${start}-${end}/${stat.size}`;}}
    headers['Content-Length']=end-start+1;res.writeHead(status,headers);
    if(req.method==='HEAD'){res.end();return;}
    const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());stream.pipe(res);
  });
}).listen(8767,'127.0.0.1',()=>console.log('Local player: http://127.0.0.1:8767/'));
