/* YCT Solutions · shared behaviour for every page */
(function(){
  var hd=document.getElementById('hd');
  function s(){hd.classList.toggle('solid',window.scrollY>30);}
  window.addEventListener('scroll',s,{passive:true});s();
  var b=document.getElementById('burger'),m=document.getElementById('menu');
  b.onclick=function(){m.classList.toggle('open');};
  m.addEventListener('click',function(e){if(e.target.tagName==='A')m.classList.remove('open');});
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});
  },{threshold:.1,rootMargin:'0px 0px -40px 0px'});
  document.querySelectorAll('.rv').forEach(function(el,i){el.style.transitionDelay=(i%3*80)+'ms';io.observe(el);});
  document.getElementById('yr').textContent=new Date().getFullYear();

  // background music: off until the visitor turns it on
  var ba=document.getElementById('bgm-a'),bb=document.getElementById('bgm'),bt=document.getElementById('bgm-t');
  function bs(){bb.classList.toggle('on',!ba.paused);bt.textContent=ba.paused?'Music on':'Music off';}
  bb.onclick=function(){if(ba.paused){var pr=ba.play();if(pr)pr.catch(bs);}else ba.pause();};
  ba.addEventListener('play',bs);ba.addEventListener('pause',bs);
  document.addEventListener('visibilitychange',function(){if(document.hidden)ba.pause();});
  // clicking a YouTube player moves focus into its iframe: stop the music so sounds don't overlap
  window.addEventListener('blur',function(){setTimeout(function(){
    var a=document.activeElement;if(a&&a.tagName==='IFRAME')ba.pause();},0);});

  // keep playing across pages (browsers that block it simply leave the button off)
  try{
    var bk=sessionStorage.getItem('bgm');sessionStorage.removeItem('bgm');
    if(bk!==null){ba.currentTime=+bk||0;var rp=ba.play();if(rp)rp.catch(bs);}
    window.addEventListener('pagehide',function(){if(!ba.paused)sessionStorage.setItem('bgm',ba.currentTime);});
  }catch(e){}

  // lightbox for work photos
  var lb=document.getElementById('lb');
  if(lb){
  var li=document.getElementById('lb-img'),lc=document.getElementById('lb-cap');
  var pics=[].slice.call(document.querySelectorAll('.case figure img')),cur=0,opener=null;
  function show(i){cur=(i+pics.length)%pics.length;li.src=pics[cur].src;li.alt=pics[cur].alt;
    lc.textContent=pics[cur].alt+'  ·  '+(cur+1)+' / '+pics.length;}
  function close(){lb.hidden=true;document.body.style.overflow='';if(opener)opener.focus();}
  pics.forEach(function(p,i){
    var f=p.parentNode;f.tabIndex=0;f.setAttribute('role','button');f.setAttribute('aria-label',p.alt+' (enlarge)');
    function open(){opener=f;show(i);lb.hidden=false;document.body.style.overflow='hidden';document.getElementById('lb-x').focus();}
    f.addEventListener('click',open);
    f.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});
  });
  document.getElementById('lb-x').onclick=close;
  document.getElementById('lb-p').onclick=function(){show(cur-1);};
  document.getElementById('lb-n').onclick=function(){show(cur+1);};
  lb.addEventListener('click',function(e){if(e.target===lb)close();});
  document.addEventListener('keydown',function(e){
    if(lb.hidden)return;
    if(e.key==='Escape')close();else if(e.key==='ArrowLeft')show(cur-1);else if(e.key==='ArrowRight')show(cur+1);
  });
  }

  // quote form → opens the visitor's mail app (static site, no server)
  var qf=document.getElementById('qform');
  if(!qf)return;
  // spec handed over from the drive calculator on /tools/
  try{
    var spec=sessionStorage.getItem('quoteSpec');
    if(spec){sessionStorage.removeItem('quoteSpec');document.getElementById('q-msg').value=spec+'\n\n';document.getElementById('q-topic').value='Drive selection';}
  }catch(e){}
  qf.addEventListener('submit',function(e){
    e.preventDefault();
    var v=function(id){return document.getElementById(id).value.trim();};
    var err=document.getElementById('q-err');
    if(!v('q-name')||!v('q-msg')){err.textContent='Please enter your name and message.';(v('q-name')?document.getElementById('q-msg'):document.getElementById('q-name')).focus();return;}
    err.textContent='';
    var subj='[Quote request] '+v('q-topic')+' - '+(v('q-co')||v('q-name'));
    var body='Name: '+v('q-name')+'\nCompany: '+(v('q-co')||'-')+'\nPhone: '+(v('q-tel')||'-')+'\nTopic: '+v('q-topic')+'\n\n'+v('q-msg');
    location.href='mailto:yct@yctsolutions.co.kr?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(body);
  });
})();
