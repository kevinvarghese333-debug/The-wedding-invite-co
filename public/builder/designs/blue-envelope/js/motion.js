(() => {
 'use strict';
 const bar=document.querySelector('.reading-progress');
 if(!bar)return;
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 let distance=1,frame=0,last=-1;
 function paint(){
  frame=0;
  if(document.hidden||document.body.classList.contains('locked')||preference.matches)return;
  const progress=Math.max(0,Math.min(1,scrollY/distance));
  if(Math.abs(last-progress)<.0005)return;
  bar.style.transform=`scaleX(${progress.toFixed(4)})`;last=progress;
 }
 function requestPaint(){if(!frame&&!document.hidden)frame=requestAnimationFrame(paint);}
 function measure(){distance=Math.max(1,document.documentElement.scrollHeight-innerHeight);requestPaint();}
 window.addEventListener('scroll',requestPaint,{passive:true});
 window.addEventListener('resize',measure,{passive:true});
 window.addEventListener('pageshow',measure);
 window.addEventListener('invitation:opened',measure);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else measure();});
 preference.addEventListener('change',()=>{last=-1;requestPaint();});
 if('ResizeObserver' in window)new ResizeObserver(measure).observe(document.body);
 document.fonts?.ready.then(measure);
 measure();
})();
