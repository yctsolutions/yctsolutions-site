// Records the site's own engineering tools being used, frame-accurately (30 fps), at 1360x1080 (right-hand column of the film).
// node capture-tools.js <siteUrl> <outDir> <variableFont.woff2>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [,,url,out,font]=process.argv;
const css=`@font-face{font-family:"Pretendard Variable";font-weight:45 920;src:url(https://font.local/p.woff2)}`;
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
async function rec(b,name,tab,zoom,script){
  const dir=path.join(out,name);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
  const p=await b.newPage({viewport:{width:1360,height:1080}});
  await p.route(/cdn\.jsdelivr\.net/,r=>r.fulfill({contentType:'text/css',body:css}));
  await p.route(/font\.local/,r=>r.fulfill({contentType:'font/woff2',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(font)}));
  await p.clock.install({time:0});await p.goto(url+'/tools/');
  await p.addStyleTag({content:`header,.crumb,.shead,.tabs,.intro,#bgm,.bgm,[class*=bgm],[id*=bgm]{display:none!important}.rv{opacity:1!important;transform:none!important}
    footer,main>section:not(#tools){display:none!important}body,.tools{background:#fff!important;zoom:${zoom}}main,.tools,.wrap,.pane{padding-top:0!important;margin-top:0!important}.pane{border:0!important}
    #cur{position:fixed;z-index:999;width:30px;height:30px;left:0;top:0;pointer-events:none}`});
  await p.evaluate(t=>{document.getElementById(t).click();
    const c=document.createElement('div');c.id='cur';c.innerHTML='<svg viewBox="0 0 24 24" width="100%"><path d="M4 2l15 11.5-6.6.9L16 21l-3 1.4-3.500-7L4 20z" fill="#0d1420" stroke="#fff" stroke-width="1.400"/></svg>';document.documentElement.append(c);scrollTo(0,0)},tab);
  await p.evaluate(()=>document.fonts.ready);await p.clock.runFor(1500);
  let n=0,cx=900,cy=900;
  const frame=async()=>{await p.evaluate(([x,y])=>{document.getElementById('cur').style.transform=`translate(${x}px,${y}px)`},[cx,cy]);
    await p.clock.runFor(n%3?33:34);await p.screenshot({path:path.join(dir,`f${String(n++).padStart(4,'0')}.jpg`),type:'jpeg',quality:95})};
  const hold=async s=>{for(let i=0;i<Math.round(s*30);i++)await frame()};
  const at=async(sel,s=.6)=>{const r=await p.locator(sel).boundingBox(),x=r.x+r.width*.6,y=r.y+r.height*.55,x0=cx,y0=cy,N=Math.round(s*30);
    for(let i=1;i<=N;i++){const k=ease(i/N);cx=x0+(x-x0)*k;cy=y0+(y-y0)*k;await frame()}};
  await script({p,at,hold});console.log(name,n/30,'s');await p.close();
}
(async()=>{const b=await chromium.launch();
 await Promise.all([
  rec(b,'dc','t-dc',1.1,async({p,at,hold})=>{
    await hold(.1);for(const [q,s] of [['30,-80',1.45],['100,70',1.45],['-30,-60',1.7]]){await at(`[data-p="${q}"]`,.4);await p.evaluate(q=>document.querySelector(`[data-p="${q}"]`).click(),q);await hold(s)}}),
  rec(b,'calc','t-calc',1.1,async({p,at,hold})=>{
    await at('#c-kw',.35);
    for(const v of ['3','31','315']){await p.evaluate(v=>{const e=document.getElementById('c-kw');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v);await hold(.1)}
    await hold(.15);await at('label:has([name=c-v][value="690"])',.3);await p.evaluate(()=>document.querySelector('[name=c-v][value="690"]').click());await hold(.2);
    await at('label:has([name=c-load][value=hd])',.3);await p.evaluate(()=>document.querySelector('[name=c-load][value=hd]').click());await hold(1.4)})]);
 await b.close()})();
