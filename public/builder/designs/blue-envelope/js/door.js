(() => {
 'use strict';
 const portal=document.querySelector('#door');
 if(!portal)return;
 const pin=portal.querySelector('.portal-pin'),button=portal.querySelector('.portal-open');
 const invitation=document.querySelector('#invitation');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=n=>Math.max(0,Math.min(1,n));
 const phase=(p,a,b)=>clamp((p-a)/(b-a));
 const ease=n=>n*n*(3-2*n);
 let start=0,travel=1,end=0,zoom=4,near=false,frame=0,flight=0,last=-1,current=0,previousTime=0;
 portal.classList.add('portal-ready');
 function paint(p){
  if(Math.abs(p-last)<.0008)return;
  last=p;
  const swing=ease(phase(p,.08,.62)),walk=ease(phase(p,.6,.98));
  pin.style.setProperty('--door-angle',(swing*83).toFixed(3)+'deg');
  pin.style.setProperty('--door-scale',(1+walk*zoom).toFixed(4));
  pin.style.setProperty('--door-glow',phase(p,.14,.4).toFixed(3));
  pin.style.setProperty('--door-copy-opacity',(1-phase(p,.06,.28)).toFixed(3));
  pin.style.setProperty('--door-hint-opacity',(1-phase(p,.04,.2)).toFixed(3));
  pin.style.setProperty('--door-wash',ease(phase(p,.78,.98)).toFixed(3));
  portal.classList.toggle('portal-animating',!motion.matches&&p>.01&&p<.99);
  button.tabIndex=p>.7?-1:0;
 }
 function render(now){
  frame=0;
  const target=motion.matches?0:clamp((scrollY-start)/travel);
  const elapsed=Math.min(64,Math.max(8,now-(previousTime||now-16)));previousTime=now;
  if(motion.matches||!near||target===0||target===1)current=target;
  else current+=(target-current)*(1-Math.exp(-elapsed/65));
  if(Math.abs(target-current)<.0008)current=target;
  paint(current);
  if(Math.abs(target-current)>.0008)requestRender();
 }
 function requestRender(){if(!frame&&!document.hidden)frame=requestAnimationFrame(render);}
 function measure(){
  start=portal.getBoundingClientRect().top+scrollY;
  travel=Math.max(1,portal.offsetHeight-pin.offsetHeight);
  end=start+portal.offsetHeight;
  zoom=parseFloat(getComputedStyle(portal).getPropertyValue('--portal-zoom'))||4;
  last=-1;previousTime=0;requestRender();
 }
 function cancelFlight(){if(flight){cancelAnimationFrame(flight);flight=0;}}
 button.addEventListener('click',()=>{
  cancelFlight();measure();
  if(motion.matches){invitation.scrollIntoView({behavior:'instant',block:'start'});return;}
  const from=scrollY,to=end,began=performance.now();
  function fly(now){
   const t=clamp((now-began)/2200);
   window.scrollTo({top:from+(to-from)*ease(t),behavior:'instant'});
   if(t<1)flight=requestAnimationFrame(fly);
   else{flight=0;invitation.setAttribute('tabindex','-1');invitation.focus({preventScroll:true});}
  }
  flight=requestAnimationFrame(fly);
 });
 // Cache layout on resize; scroll frames only read scrollY and update transforms/opacity.
 window.addEventListener('scroll',()=>{if(near||flight)requestRender();},{passive:true});
 window.addEventListener('resize',measure,{passive:true});
 window.addEventListener('pageshow',measure);
 window.addEventListener('wheel',cancelFlight,{passive:true});
 window.addEventListener('touchstart',cancelFlight,{passive:true});
 window.addEventListener('keydown',e=>{if(['Escape','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))cancelFlight();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelFlight();cancelAnimationFrame(frame);frame=0;}else measure();});
 motion.addEventListener('change',()=>{cancelFlight();measure();});
 if('ResizeObserver' in window){const observer=new ResizeObserver(measure);observer.observe(portal);observer.observe(pin);}
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{near=entries[0].isIntersecting;measure();},{rootMargin:'200px 0px'});
  observer.observe(portal);
 }else near=true;
 document.fonts?.ready.then(measure);
 measure();
})();
