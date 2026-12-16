(() => {
'use strict';
const $ = s => document.querySelector(s);
const gate=$('#gate'), music=$('#music'), musicButton=$('#musicButton');
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=motionPreference.matches;
motionPreference.addEventListener('change',event=>{reduced=event.matches;if(reduced)document.querySelectorAll('main .reveal').forEach(el=>el.classList.add('visible'));});
let opening=false;
document.body.classList.add('locked');document.documentElement.classList.add('invite-locked');
const pageParts=[document.querySelector('.site-nav'),document.querySelector('main'),document.querySelector('footer')];pageParts.forEach(el=>el.inert=true);
function musicState(){const playing=!music.paused;musicButton.setAttribute('aria-pressed',String(playing));musicButton.setAttribute('aria-label',playing?'Pause background music':'Play background music');$('#musicLabel').textContent=playing?'Sound on':'Sound off';}
music.volume=.4;music.addEventListener('play',musicState);music.addEventListener('pause',musicState);music.addEventListener('error',()=>{$('#musicLabel').textContent='Music unavailable';musicButton.setAttribute('aria-label','Retry background music');});
function startMusic(){music.play().catch(()=>{musicState();});}
// Stage meaningful content independently so long sections reveal as they are read.
function startScrollReveals(){
 const splitGroups=['.invite-content','.closing-content','.countdown > div'];
 splitGroups.forEach(selector=>document.querySelectorAll(selector).forEach(group=>{
  group.classList.remove('reveal','visible');
  [...group.children].forEach(child=>child.classList.add('reveal'));
 }));
 document.querySelectorAll('.hero-heading > *, .hero-photo-wrap, .hero-foot > *, .story-photo, .event-calendar').forEach(el=>el.classList.add('reveal'));
 const targets=[...document.querySelectorAll('main .reveal')];
 const phone=matchMedia('(max-width:760px)');
 function setStaggers(){
  const stagger=(selector,columns,delay)=>document.querySelectorAll(selector).forEach((el,index)=>el.style.setProperty('--reveal-delay',((index%columns)*delay)+'ms'));
  stagger('.hero-heading > *',4,90);
  stagger('.hero-foot > *',4,70);
  stagger('.story-copy > .reveal',4,65);
  stagger('.portrait-pair > .reveal',phone.matches?1:2,150);
  stagger('.event-scenes > .reveal',phone.matches?1:2,150);
  stagger('.gallery > .reveal',phone.matches?2:3,100);
 }
 setStaggers();phone.addEventListener('change',setStaggers);
 document.body.classList.add('motion-ready');
 if(reduced||!('IntersectionObserver' in window)){
  targets.forEach(el=>el.classList.add('visible'));
  return;
 }
 const observer=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{
   if(!entry.isIntersecting)return;
   entry.target.classList.add('visible');
   observer.unobserve(entry.target);
  });
 },{threshold:.08,rootMargin:'0px 0px -6% 0px'});
 requestAnimationFrame(()=>targets.forEach(el=>observer.observe(el)));
}
function open(withMusic){
 if(opening)return;
 opening=true;$('#openInvite').disabled=true;$('#quietOpen').disabled=true;
 if(withMusic&&music.getAttribute('src'))startMusic();
 gate.classList.add('opening');
 setTimeout(()=>gate.classList.add('departing'),reduced?0:2600);
 setTimeout(()=>{
  gate.hidden=true;pageParts.forEach(el=>el.inert=false);document.body.classList.remove('locked');document.documentElement.classList.remove('invite-locked');musicButton.hidden=!music.getAttribute('src');
  $('#home').setAttribute('tabindex','-1');$('#home').focus({preventScroll:true});
  startScrollReveals();
  window.dispatchEvent(new Event("invitation:opened"));
 },reduced?60:3400);
}
$('#openInvite').addEventListener('click',()=>open(true));$('#quietOpen').addEventListener('click',()=>open(false));musicButton.addEventListener('click',()=>{if(music.paused)startMusic();else music.pause();});
const target=window.INVITE_AT||Date.now();
function countdown(){const total=Math.max(0,Math.floor((target-Date.now())/1000));const parts={days:Math.floor(total/86400),hours:Math.floor(total/3600)%24,minutes:Math.floor(total/60)%60,seconds:total%60};Object.entries(parts).forEach(([id,n])=>$('#'+id).textContent=String(n).padStart(2,'0'));if(!total){const done=(window.INVITE.countdown||{}).done;if(done){$('#countdownCaption').textContent=done;$('#countdownCaption').hidden=false;}}}
countdown();let countdownTimer=setInterval(countdown,1000);document.addEventListener('visibilitychange',()=>{clearInterval(countdownTimer);if(!document.hidden){countdown();countdownTimer=setInterval(countdown,1000);}});
// Touch screens keep native scrolling; parallax only runs for visible desktop photos.
const desktopMotion=matchMedia('(min-width:761px) and (hover:hover) and (pointer:fine)');
const heroSection=$('.hero'),storySection=$('.story-photo');
const heroImage=$('.hero-photo img'),storyImage=$('.story-photo img');
const visiblePhotos=new Set();let parallaxFrame=0;
function scheduleParallax(){
 if(reduced||!desktopMotion.matches||document.hidden||parallaxFrame||!visiblePhotos.size)return;
 parallaxFrame=requestAnimationFrame(()=>{
  parallaxFrame=0;
  if(reduced||!desktopMotion.matches)return;
  if(visiblePhotos.has(heroSection))heroImage.style.transform=`translate3d(0,${-Math.min(scrollY,heroSection.offsetHeight)*.1}px,0)`;
  if(visiblePhotos.has(storySection)){const top=storySection.getBoundingClientRect().top;storyImage.style.transform=`translate3d(0,${Math.max(-70,Math.min(0,-(innerHeight-top)*.05))}px,0)`;}
 });
}
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting)visiblePhotos.add(e.target);else visiblePhotos.delete(e.target);});scheduleParallax();});observer.observe(heroSection);observer.observe(storySection);}
window.addEventListener('scroll',scheduleParallax,{passive:true});
desktopMotion.addEventListener('change',()=>{heroImage.style.transform='';storyImage.style.transform='';scheduleParallax();});
const photos=[...document.querySelectorAll('.gallery-item')],box=$('#lightbox');let photoIndex=0,photoTrigger=null;
let photoRequest=0,outgoingPhoto=null;
const fullPhoto=$('#fullPhoto'),media=$('.lightbox-media');
function stopPhotoTransition(){
 fullPhoto.getAnimations().forEach(animation=>animation.cancel());
 outgoingPhoto?.remove();outgoingPhoto=null;
}
function commitPhoto(photo,index,animate){
 stopPhotoTransition();
 const previous=animate&&fullPhoto.complete&&fullPhoto.getAttribute('src')?fullPhoto.cloneNode(false):null;
 if(previous){previous.removeAttribute('id');previous.className='lightbox-previous';previous.alt='';previous.setAttribute('aria-hidden','true');media.append(previous);outgoingPhoto=previous;}
 fullPhoto.src=photo.dataset.photo;fullPhoto.alt=photo.querySelector('img').alt;
 $('#photoCaption').textContent=photo.dataset.caption;$('#photoCount').textContent=`${index+1} / ${photos.length}`;
 box.setAttribute('aria-busy','false');
 if(previous){
  fullPhoto.animate([{opacity:0,transform:'translate3d(0,8px,0) scale(.99)'},{opacity:1,transform:'translate3d(0,0,0) scale(1)'}],{duration:340,easing:'cubic-bezier(.16,1,.3,1)'});
  const fade=previous.animate([{opacity:1},{opacity:0}],{duration:240,easing:'ease-out',fill:'forwards'});
  fade.finished.then(()=>{previous.remove();if(outgoingPhoto===previous)outgoingPhoto=null;}).catch(()=>{});
 }
 queueMicrotask(()=>{if(box.open){const next=new Image();next.decoding='async';next.src=photos[(index+1)%photos.length].dataset.photo;}});
}
async function showPhoto(index){
 const request=++photoRequest;photoIndex=(index+photos.length)%photos.length;
 const nextIndex=photoIndex,photo=photos[nextIndex];
 if(!box.open||reduced||!fullPhoto.animate){commitPhoto(photo,nextIndex,false);return;}
 box.setAttribute('aria-busy','true');
 const next=new Image();next.decoding='async';next.src=photo.dataset.photo;
 try{await next.decode();}catch{}
 if(request!==photoRequest||!box.open)return;
 commitPhoto(photo,nextIndex,!reduced);
}
motionPreference.addEventListener('change',()=>{if(reduced)stopPhotoTransition();});
photos.forEach((photo,index)=>photo.addEventListener('click',()=>{photoTrigger=photo;showPhoto(index);box.showModal();document.body.classList.add('photo-open');}));
// A horizontal swipe changes photographs while vertical pan and pinch zoom stay native.
let swipe=null;
$('#fullPhoto').addEventListener('pointerdown',event=>{if(event.pointerType==='mouse'||!event.isPrimary)return;swipe={x:event.clientX,y:event.clientY,id:event.pointerId};});
$('#fullPhoto').addEventListener('pointerup',event=>{if(!swipe||swipe.id!==event.pointerId)return;const dx=event.clientX-swipe.x,dy=event.clientY-swipe.y;swipe=null;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5)showPhoto(photoIndex+(dx<0?1:-1));});
$('#fullPhoto').addEventListener('pointercancel',()=>{swipe=null;});
function closePhoto(){box.close();}
$('#closePhoto').addEventListener('click',closePhoto);$('#nextPhoto').addEventListener('click',()=>showPhoto(photoIndex+1));$('#previousPhoto').addEventListener('click',()=>showPhoto(photoIndex-1));box.addEventListener('click',e=>{if(e.target===box)closePhoto();});box.addEventListener('close',()=>{photoRequest++;stopPhotoTransition();box.setAttribute('aria-busy','false');document.body.classList.remove('photo-open');photoTrigger?.focus({preventScroll:true});});box.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();showPhoto(photoIndex+1);}if(e.key==='ArrowLeft'){e.preventDefault();showPhoto(photoIndex-1);}});
})();
