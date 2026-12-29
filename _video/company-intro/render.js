// node render.js <outDir> [t1,t2,...]  -> all frames, or only stills at the given seconds
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const [,,out,list]=process.argv,FPS=30,N=Math.round(62.6*FPS),W=4;fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});
 const todo=list?list.split(',').map(t=>[+t,`t${(+t).toFixed(2).padStart(5,'0')}`]):[...Array(N)].map((_,i)=>[i/FPS,`f${String(i).padStart(5,'0')}`]);
 await Promise.all([...Array(W)].map(async(_,w)=>{const p=await b.newPage({viewport:{width:1920,height:1080}});
  p.on('requestfailed',r=>{console.error('MISSING',r.url());process.exit(1)});
  await p.goto('file://'+path.join(__dirname,'index.html'));
  await p.evaluate(async()=>{await Promise.all(['500','700','800'].map(w=>document.fonts.load(w+' 40px P','가')));await Promise.all([...document.images].filter(i=>i.getAttribute('src')).map(i=>i.decode()))});
  for(let i=w;i<todo.length;i+=W){await p.evaluate(t=>seek(t),todo[i][0]);await p.screenshot({path:path.join(out,todo[i][1]+'.jpg'),type:'jpeg',quality:96})}}));
 await b.close()})();
