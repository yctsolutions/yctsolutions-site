/* YCT Solutions · engineering tools (drive sizing, Common DC simulator, V/f game) */
(function(){
  var $=function(id){return document.getElementById(id);};
  var fmt=function(n,d){return Number(n).toLocaleString('en-US',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});};

  /* ---------- tabs ---------- */
  var tabs=[].slice.call(document.querySelectorAll('#tools [role=tab]'));
  function select(t,focus){
    tabs.forEach(function(b){
      var on=b===t;
      b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;
      $(b.getAttribute('aria-controls')).hidden=!on;
    });
    if(focus)t.focus();
    try{history.replaceState(null,'','#'+t.id.replace('t-','tool-'));}catch(e){}
  }
  tabs.forEach(function(b,i){
    b.addEventListener('click',function(){select(b);});
    b.addEventListener('keydown',function(e){
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();
        select(tabs[(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length],true);
      }
    });
  });
  var h=location.hash.replace('#tool-','t-');
  if($(h)&&tabs.indexOf($(h))>-1){select($(h));setTimeout(function(){$('tools').scrollIntoView();},50);}

  /* ================= 01 · drive sizing ================= */
  var KW=[0.25,0.37,0.55,0.75,1.1,1.5,2.2,3,4,5.5,7.5,11,15,18.5,22,30,37,45,55,75,90,110,132,160,200,250,315,355,400,450,500,
    560,630,710,800,900,1000,1100,1200,1400,1600,1800,2000,2250,2500,2800,3150,3550,4000,4500,5000,5600,6000];
  var OL={vt:{f:1.00,t:'110% · 60 s (Normal Overload)'},ct:{f:1.36,t:'150% · 60 s (High Overload)'},hd:{f:1.50,t:'150%+ · frequent starts (Heavy Duty)'}};
  function eff(p){return p<5?0.86:p<30?0.91:p<200?0.94:0.96;}
  function pf(p){return p<5?0.80:p<30?0.84:0.87;}
  function motorA(p,v){return p*1000/(Math.sqrt(3)*v*eff(p)*pf(p));}
  function radio(n){var r=document.querySelector('input[name='+n+']:checked');return r?r.value:'';}
  var calcOut='';
  function keepSpec(){try{sessionStorage.setItem('quoteSpec',calcOut);return true;}catch(e){return false;}}

  function calc(){
    var p=parseFloat($('c-kw').value)||0, ia=parseFloat($('c-a').value), v=+radio('c-v'), load=radio('c-load');
    var t=parseFloat($('c-t').value), alt=parseFloat($('c-alt').value)||0, cable=parseFloat($('c-cable').value)||0, enc=$('c-enc').value;
    if(isNaN(t))t=40;
    if(p<=0){$('r-kw').innerHTML='–<small>kW class</small>';$('r-sub').textContent='Please enter the motor power.';return;}
    var im=ia>0?ia:motorA(p,v);
    var dT=t>40?Math.max(0.7,1-0.015*(t-40)):1;
    var dA=alt>1000?Math.max(0.7,1-0.01*(alt-1000)/100):1;
    var req=im*OL[load].f/(dT*dA);
    var pick=null;
    for(var i=0;i<KW.length;i++){ if(KW[i]>=p&&motorA(KW[i],v)>=req*0.98){pick=KW[i];break;} }
    var notes=[];
    if(!pick) notes.push(['w','Above 6,000 kW. This needs a separate review with parallel drives or a medium-voltage drive.']);
    if(load==='vt') notes.push(['','Pump and fan power varies with the cube of speed. Reducing speed by 20% cuts power by about 49%.']);
    if(load==='hd') notes.push(['w','Cranes and winches regenerate energy when lowering. Consider a brake chopper with a braking resistor, or a regenerative AFE.']);
    if(load==='ct') notes.push(['','Starting torque is key for constant-torque loads. Vector control (VVC+/Flux) is recommended.']);
    if(cable>(p<7.5?50:150)) notes.push(['w','The motor cable is '+fmt(cable)+' m long. Consider a dU/dt or sine-wave filter to protect the motor insulation.']);
    if(t>50) notes.push(['w','Above 50 °C ambient is outside the standard derating range. Panel cooling (air conditioner or liquid cooling) must be designed in.']);
    if(alt>3000) notes.push(['w','Above 3,000 m, insulation coordination and PELV conditions must be checked separately.']);
    if(p>=250) notes.push(['','For high-power drives, harmonic mitigation (12-pulse, AFE, active filter) should be reviewed as well.']);
    if(p>=500&&v===400) notes.push(['','At this power, a 690 V supply may be better in terms of current and cable size.']);
    if(enc==='wall') notes.push(['','For stand-alone installation, an IP54/IP55 enclosure model is selected and wall-mounted without a panel.']);
    if(enc==='marine') notes.push(['','For marine and offshore use, check for class-approved models (KR, DNV, ABS, etc.) and the vibration and humidity specifications.']);

    $('r-kw').innerHTML=(pick?fmt(pick,pick<1?2:pick<10?1:0):'6,000+')+'<small>kW class</small>';
    $('r-sub').textContent=pick?'Rated current '+fmt(motorA(pick,v),1)+' A or higher, '+v+' V drive':'Parallel or medium-voltage solution to be reviewed';
    $('r-im').textContent=fmt(im,1)+' A'+(ia>0?' (entered)':' (estimated)');
    $('r-req').textContent=fmt(req,1)+' A';
    $('r-ol').textContent=OL[load].t;
    $('r-der').textContent=(dT*dA<1)?'× '+(dT*dA).toFixed(3)+' (temperature '+(dT<1?'−'+Math.round((1-dT)*100)+'%':'none')+', altitude '+(dA<1?'−'+Math.round((1-dA)*100)+'%':'none')+')':'none';
    $('r-notes').innerHTML=notes.map(function(n){return '<li class="'+n[0]+'">'+n[1]+'</li>';}).join('');

    var loadName={vt:'Variable torque (pumps, fans)',ct:'Constant torque (conveyors, extruders)',hd:'Heavy duty (cranes, winches)'}[load];
    var encName=$('c-enc').options[$('c-enc').selectedIndex].text;
    calcOut='[Drive specification review request]\n'+
      '- Motor: '+p+' kW / '+v+' V / '+fmt(im,1)+' A'+(ia>0?'':' (estimated)')+'\n'+
      '- Load: '+loadName+'\n'+
      '- Site: '+t+' °C, altitude '+alt+' m, cable '+cable+' m, '+encName+'\n'+
      '- Calculator estimate: '+(pick?pick+' kW class (≥ '+fmt(req,1)+' A)':'over 6,000 kW');
  }
  if($('calc')){
    $('calc').addEventListener('input',calc);
    $('calc').addEventListener('change',calc);
    calc();
    $('c-copy').addEventListener('click',function(){
      var b=this;
      function done(ok){b.textContent=ok?'Copied':'Copy failed';setTimeout(function(){b.textContent='Copy specification';},1600);}
      if(navigator.clipboard)navigator.clipboard.writeText(calcOut).then(function(){done(true);},function(){done(false);});
      else done(false);
    });
    $('c-ask').addEventListener('click',function(){
      var m=$('q-msg'),tp=$('q-topic');
      if(m){m.value=calcOut+'\n\n';if(tp)tp.value='Drive selection';$('quote').scrollIntoView({behavior:'smooth'});setTimeout(function(){m.focus();},600);}
      else if(keepSpec())location.href='/en/company/#quote';
      else location.href='mailto:yct@yctsolutions.co.kr?subject='+encodeURIComponent('[Quote request] Drive selection')+'&body='+encodeURIComponent(calcOut);
    });
  }

  /* ================= 02 · Common DC simulator ================= */
  var dc={soc:70,ang1:0,ang2:0,off:{},flows:{}};
  var BAT_KWH=300,BAT_KW=400,TIME_X=60;
  var F=['grid','afe','bat','dcdc','busL','busR','br','inu1','m1','inu2','m2'];
  function dcCompute(){
    var p1=+$('d-m1').value/100*800, p2=+$('d-m2').value/100*400, lim=+$('d-lim').value;
    var batOn=$('d-bat').checked, regen=$('d-regen').checked;
    var net=p1+p2, pb=0, pg=0, br=0, short=0;
    var maxD=batOn&&dc.soc>5?BAT_KW:0, maxC=batOn&&dc.soc<95?BAT_KW:0;
    if(net>=0){
      if(net>lim){pb=Math.min(net-lim,maxD);pg=net-pb;if(pg>lim){short=pg-lim;pg=lim;}}
      else{pg=net;if(batOn&&dc.soc<60){var c=Math.min(lim-net,150,maxC);pb=-c;pg+=c;}}
    }else{
      var sur=-net, ch=Math.min(sur,maxC);pb=-ch;
      var rem=sur-ch; if(regen)pg=-rem; else br=rem;
    }
    var reuse=(p1>0&&p2<0)?Math.min(p1,-p2):(p1<0&&p2>0)?Math.min(-p1,p2):0;
    return {p1:p1,p2:p2,lim:lim,net:net,pb:pb,pg:pg,br:br,short:short,reuse:reuse,batOn:batOn,regen:regen};
  }
  function kw(n){return (n>0.5?'+':n<-0.5?'−':'')+fmt(Math.abs(Math.round(n)))+' kW';}
  function dcRender(s){
    dc.flows={grid:s.pg,afe:s.pg,bat:s.pb,dcdc:s.pb,busL:s.pg+s.pb,busR:s.pg+s.pb-s.br,br:s.br,inu1:s.p1,m1:s.p1,inu2:s.p2,m2:s.p2};
    F.forEach(function(k){
      var el=$('f-'+k),v=dc.flows[k];
      el.style.opacity=Math.abs(v)<1?0:1;
      el.classList.toggle('rev',v<0||k==='br');
    });
    function lab(id,v){var e=$(id);e.textContent=kw(v);e.classList.toggle('rev',v<-0.5);}
    lab('v-grid',s.pg);lab('v-bat',s.pb);lab('v-m1',s.p1);lab('v-m2',s.p2);
    $('v-br').textContent=s.br>0.5?fmt(Math.round(s.br))+' kW heat':'Standby';
    $('n-br').classList.toggle('hot',s.br>0.5);
    $('n-afe').classList.toggle('hot',s.short>0.5);
    function out(id,v,txt){var e=$(id);e.textContent=txt;e.classList.toggle('rev',v<0);}
    var m1=+$('d-m1').value,m2=+$('d-m2').value;
    out('o-m1',m1,m1<0?kw(s.p1)+' regen. (braking)':kw(s.p1)+' driving');
    out('o-m2',m2,m2<0?kw(s.p2)+' regen. (lowering)':m2>0?kw(s.p2)+' driving (hoisting)':'Stopped');
    $('o-lim').textContent=fmt(s.lim)+' kW';
    $('k-grid').innerHTML=fmt(Math.round(s.pg))+'<small>kW</small>';
    $('k-grid').parentNode.className='kpi'+(s.pg<-0.5?' good':'');
    $('k-bat').innerHTML=(s.pb>0.5?'+':s.pb<-0.5?'−':'')+fmt(Math.abs(Math.round(s.pb)))+'<small>kW</small>';
    $('k-reuse').innerHTML=fmt(Math.round(s.reuse))+'<small>kW</small>';
    $('k-reuse').parentNode.className='kpi'+(s.reuse>0.5?' good':'');
    $('k-br').innerHTML=fmt(Math.round(s.br))+'<small>kW</small>';
    $('k-br').parentNode.className='kpi'+(s.br>0.5?' bad':'');
    var m=$('d-msg'),w=false,t;
    if(s.short>0.5){w=true;t='<b>Supply short by '+fmt(Math.round(s.short))+' kW.</b> Demand exceeds both the grid limit and the battery output. The drive power limit kicks in and restricts the load.';}
    else if(s.br>0.5){w=true;t='<b>'+fmt(Math.round(s.br))+' kW of regenerated power is being lost as heat in the braking resistor.</b> Turn on AFE regeneration or the battery to put this energy to use.';}
    else if(s.reuse>0.5){t='<b>The benefit of a shared DC bus:</b> '+(s.p2<0?'M2':'M1')+' regenerates '+fmt(Math.round(s.reuse))+' kW, which goes straight over the DC bus, without passing through the grid, to '+(s.p2<0?'M1':'M2')+'.';}
    else if(s.pb>0.5){t='<b>Peak shaving:</b> the battery covers the '+fmt(Math.round(s.pb))+' kW above the grid limit through the DC/DC converter.';}
    else if(s.pb<-0.5&&s.net>=0){t='<b>Charging with spare power:</b> the battery charges from the unused capacity within the grid limit.';}
    else if(s.pb<-0.5){t='<b>Regenerative charging:</b> energy returned by the motors is stored in the battery.';}
    else if(s.pg<-0.5){t='<b>Regeneration to grid:</b> the AFE sends surplus energy back to the grid, which a diode rectifier cannot do.';}
    else if(Math.abs(s.net)<1){t='All loads are stopped. Change the operating conditions with the sliders or presets.';}
    else t='The AFE supplies all load power from the grid.';
    m.className='msg'+(w?' w':'');m.innerHTML=t;
  }
  var dcState=null;
  function dcUpdate(){dcState=dcCompute();dcRender(dcState);}
  if($('dc-svg')){
    ['d-m1','d-m2','d-lim','d-bat','d-regen'].forEach(function(id){$(id).addEventListener('input',dcUpdate);$(id).addEventListener('change',dcUpdate);});
    [].forEach.call(document.querySelectorAll('.presets button'),function(b){
      b.addEventListener('click',function(){
        var p=b.dataset.p.split(',');$('d-m1').value=p[0];$('d-m2').value=p[1];
        if(p[2])dc.soc=+p[2];
        dcUpdate();
      });
    });
    dcUpdate();
  }

  /* ================= 03 · V/f tuning challenge ================= */
  var ROUNDS=[
    {n:600,T:0.6,h:'The basics',d:'Raise frequency and voltage together along the rated V/f line (blue dotted line).'},
    {n:1200,T:0.9,h:'High load',d:'The load is heavy. Too little flux means more slip and soaring current.'},
    {n:300,T:1.0,h:'High torque at low speed',d:'At low speed, the voltage drop across the stator resistance must be compensated. You need torque boost.'},
    {n:1440,T:0.5,h:'Near rated speed',d:'Close to rated speed. Overexcitation (V/f too high) saturates the core and raises no-load current.'},
    {n:1800,T:0.4,h:'Field weakening',d:'Above rated speed. Voltage tops out at 400 V, so flux has to be reduced to go faster.'}
  ];
  var g={st:'idle',r:0,t:0,n:0,score:0,hold:0,trip:0,ang:0,phi:0,I:0,stall:false,last:0};
  var best=0;try{best=+localStorage.getItem('yct-vf-best')||0;}catch(e){}
  function vfModel(f,V,T){
    var phi=0,I=0,nEq=0,stall=false;
    if(f<0.5){I=V/40;}
    else{
      phi=Math.max(0,V-10)/(8*f)/0.975;
      var Tmax=2.5*phi*phi;
      if(T>Tmax||phi<0.05){stall=true;I=Math.min(2.5,0.2+4.5*phi);nEq=0;}
      else{
        var s=0.03*T/(phi*phi);nEq=30*f*(1-s);
        var It=T/phi, Im=0.35*phi*(phi>1?Math.exp(3*(phi-1)):1);
        I=Math.sqrt(It*It+Im*Im);
      }
    }
    return {phi:phi,I:I,nEq:nEq,stall:stall};
  }
  function phiIdeal(f){return f>50?390/(8*f)/0.975:1;}
  function setMeter(id,val,max,cls){
    var m=$(id);m.querySelector('.fill').style.width=Math.min(100,Math.max(0,val/max*100))+'%';
    m.className='meter'+(cls?' '+cls:'');
  }
  function status(t,w){var m=$('vf-msg');m.className='msg'+(w?' w':'');m.innerHTML=t;}
  function vfRound(){
    var R=ROUNDS[g.r];
    g.t=0;g.hold=0;g.trip=0;g.n=0;g.st='play';
    $('vf-f').value=0;$('vf-v').value=0;
    $('vf-round').textContent=(g.r+1)+' / '+ROUNDS.length;
    $('vf-target').innerHTML=fmt(R.n)+' <small>rpm</small>';
    $('vf-load').innerHTML=Math.round(R.T*100)+' <small>%</small>';
    $('vf-h').textContent='ROUND '+(g.r+1)+' · '+R.h;
    $('vf-d').textContent=R.d;
    var tol=Math.max(8,R.n*0.015);
    $('vf-band').style.left=(R.n-tol)/2000*100+'%';$('vf-band').style.width=(2*tol)/2000*100+'%';
    status('Hold <b>'+fmt(R.n)+' rpm</b> ± '+Math.round(tol)+' rpm for <b>2 seconds</b> with current at or below 1.2 pu to clear the round.');
    btns('play');vfSync();
  }
  function btns(mode){
    $('vf-start').hidden=mode!=='idle'&&mode!=='end';
    $('vf-start').textContent=mode==='end'?'Play again':'Start game';
    $('vf-reset').hidden=mode!=='trip';
    $('vf-auto').hidden=mode!=='play';
  }
  function vfSync(){
    $('o-f').textContent=(+$('vf-f').value).toFixed(1)+' Hz';
    $('o-v').textContent=Math.round($('vf-v').value)+' V';
    var f=+$('vf-f').value,V=+$('vf-v').value;
    $('vf-pt').setAttribute('cx',36+f/80*274);$('vf-pt').setAttribute('cy',180-V/450*166);
  }
  function vfTick(ts){
    var dt=g.last?Math.min(0.25,(ts-g.last)/1000):0;g.last=ts;
    var visible=!$('p-vf').hidden&&!document.hidden;
    if(visible&&g.st!=='idle'){
      var R=ROUNDS[g.r],f=+$('vf-f').value,V=+$('vf-v').value;
      var m=g.st==='trip'?{phi:0,I:0,nEq:0,stall:false}:vfModel(f,V,R.T);
      g.phi=m.phi;g.I=m.I;
      g.n+=(m.nEq-g.n)*Math.min(1,dt/0.5);
      if(g.st==='play'){
        g.t+=dt;
        var tol=Math.max(8,R.n*0.015);
        if(m.I>1.5){g.trip+=dt;}else g.trip=Math.max(0,g.trip-dt);
        if(g.trip>0.6){
          g.st='trip';g.score=Math.max(0,g.score-150);btns('trip');
          status('<b>'+(m.stall?'Stall → overcurrent trip!':'Overcurrent trip (OC)!')+'</b> '+(m.stall?'Not enough flux to overcome the load torque. Give it more voltage (V).':'The V/f ratio was off and the current exceeded the limit.')+' −150 pts. Press [Restart] to try again.',true);
        }else if(Math.abs(g.n-R.n)<=tol&&m.I<=1.2){
          g.hold+=dt;
          if(g.hold>=2){
            var base=Math.max(200,Math.round(1000-25*g.t)),dp=Math.abs(m.phi-phiIdeal(f));
            var bonus=dp<0.05?300:dp<0.1?150:0;
            g.score+=base+bonus;g.st='clear';
            status('<b>Cleared!</b> '+g.t.toFixed(1)+' s · +'+base+' pts'+(bonus?' · flux bonus +'+bonus:'')+(g.r<ROUNDS.length-1?' — on to the next round.':''));
            setTimeout(function(){
              if(g.r<ROUNDS.length-1){g.r++;vfRound();}
              else{
                g.st='end';var nb=g.score>best;if(nb){best=g.score;try{localStorage.setItem('yct-vf-best',best);}catch(e){}}
                $('vf-best').textContent=fmt(best);
                status('<b>Final score: '+fmt(g.score)+' pts</b>'+(nb?' — new best!':' (best: '+fmt(best)+' pts)')+' A real drive calculates this V/f curve and slip compensation automatically, and even more precisely with vector control.');
                btns('end');
              }
            },1400);
          }
        }else g.hold=Math.max(0,g.hold-dt*2);
        $('vf-time').innerHTML=g.t.toFixed(1)+' <small>s</small>';
      }
      $('vf-score').textContent=fmt(g.score);
      $('vf-hold').style.width=Math.min(100,g.hold/2*100)+'%';
      var tolN=Math.max(8,R.n*0.015);
      setMeter('m-n',g.n,2000,Math.abs(g.n-R.n)<=tolN?'ok':'');
      setMeter('m-i',g.I,2,g.I>1.5?'bad':g.I<=1.2&&g.I>0.05?'ok':'');
      var pi=g.st==='trip'?1:phiIdeal(f);
      setMeter('m-p',g.phi,1.6,g.phi>0&&Math.abs(g.phi-pi)<0.1?'ok':g.phi>1.25?'bad':'');
      $('t-n').textContent=fmt(Math.round(g.n))+' rpm';
      $('t-i').textContent=g.I.toFixed(2)+' pu';
      $('t-p').textContent=g.phi.toFixed(2)+' pu';
      $('vf-rpm').textContent=fmt(Math.round(g.n));
    }
    if(visible){g.ang=(g.ang+g.n*6*dt*0.08)%360;$('vf-rot').setAttribute('transform','rotate('+g.ang.toFixed(1)+' 75 75)');}
    requestAnimationFrame(vfTick);
  }
  if($('p-vf')){
    $('vf-best').textContent=fmt(best);
    ['vf-f','vf-v'].forEach(function(id){$(id).addEventListener('input',vfSync);});
    [].forEach.call(document.querySelectorAll('.fine button'),function(b){
      b.addEventListener('click',function(){
        var s=$(b.dataset.for);s.value=Math.min(+s.max,Math.max(+s.min,+s.value+ +b.dataset.d));vfSync();
      });
    });
    $('vf-start').addEventListener('click',function(){g.r=0;g.score=0;vfRound();});
    $('vf-reset').addEventListener('click',function(){
      $('vf-f').value=0;$('vf-v').value=0;g.n=0;g.trip=0;g.hold=0;g.st='play';btns('play');vfSync();
      status('Ready to restart. Watch the V/f ratio this time.');
    });
    $('vf-auto').addEventListener('click',function(){
      var f=+$('vf-f').value;$('vf-v').value=Math.round(Math.min(400,10+390*f/50));vfSync();
      if(g.st==='play'){g.score=Math.max(0,g.score-50);$('vf-score').textContent=fmt(g.score);}
    });
    vfSync();btns('idle');
    requestAnimationFrame(vfTick);
  }

  /* ---------- shared animation loop for DC flows & motors ---------- */
  var lastT=0;
  function dcTick(ts){
    var dt=lastT?Math.min(0.25,(ts-lastT)/1000):0;lastT=ts;
    if(dcState&&!$('p-dc').hidden&&!document.hidden){
      // battery SOC (1 s = 1 min)
      if(Math.abs(dcState.pb)>0.5){
        var prev=dc.soc;
        dc.soc=Math.min(100,Math.max(0,dc.soc-dcState.pb*TIME_X*dt/3600/BAT_KWH*100));
        if((prev>5)!==(dc.soc>5)||(prev<95)!==(dc.soc<95)||(prev<60)!==(dc.soc<60))dcUpdate();
      }else if(dcState.batOn&&dc.soc<60&&dcState.net>=0&&dcState.net<dcState.lim)dcUpdate();
      $('dc-soc').textContent='SOC '+dc.soc.toFixed(0)+'%';
      $('dc-socbar').setAttribute('width',(dc.soc/100*90).toFixed(1));
      $('k-soc').innerHTML=dc.soc.toFixed(0)+'<small>%</small>';
      F.forEach(function(k){
        var v=k==='br'?dcState.br:dc.flows[k];
        var sp=Math.sign(v)*Math.min(160,20+Math.abs(v)/5);
        dc.off[k]=((dc.off[k]||0)-sp*dt)%1600;
        $('f-'+k).style.strokeDashoffset=dc.off[k];
      });
      dc.ang1=(dc.ang1+ +$('d-m1').value*4*dt)%360;
      dc.ang2=(dc.ang2+ +$('d-m2').value*4*dt)%360;
      $('m1-rot').setAttribute('transform','rotate('+dc.ang1.toFixed(1)+' 800 90)');
      $('m2-rot').setAttribute('transform','rotate('+dc.ang2.toFixed(1)+' 800 330)');
    }
    requestAnimationFrame(dcTick);
  }
  if($('dc-svg'))requestAnimationFrame(dcTick);
})();
