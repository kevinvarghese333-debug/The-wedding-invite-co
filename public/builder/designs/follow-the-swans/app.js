'use strict';
const $ = (s, scope = document) => scope.querySelector(s);
const $$ = (s, scope = document) => [...scope.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const C = window.SWAN_CONFIG;
const D = window.SWAN_DATA;
const photos = D.photos;
let wishes = [], wishIndex=0, photoIndex=0, toastTimer, introTimer;
const toast=message=>{clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').classList.add('visible');toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3500);};

if('IntersectionObserver' in window){
  document.documentElement.classList.add('js-ready');
  const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target);}}),{threshold:.08,rootMargin:'0px 0px -25px 0px'});
  $$('.reveal').forEach(el=>revealObserver.observe(el));
}
const chapters=$$('[data-chapter]').filter(el=>!el.hidden);
const river=$('.story-river'), riverSvg=$('.river-line'), riverPath=$('#river-path'), riverTrace=$('#river-trace'), riverGuide=$('#river-guide');
let progressScheduled=false, riverRoute=null;
function layoutRiver(){
  if(!river || river.closest('[hidden]')){riverRoute=null;return;}
  const bounds=river.getBoundingClientRect();
  const stops=$$('.story-stop',river).map(el=>{const r=el.getBoundingClientRect();return {x:r.left-bounds.left+r.width/2,y:r.top-bounds.top+r.height/2};});
  if(!stops.length || !bounds.width){riverRoute=null;return;}
  const start={x:stops[0].x,y:Math.max(12,stops[0].y-100)},end={x:stops.at(-1).x,y:Math.min(bounds.height-12,stops.at(-1).y+100)};
  const points=[start,...stops,end],bend=innerWidth>700?30:12;
  let d=`M ${start.x} ${start.y}`;
  for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dy=b.y-a.y,direction=i%2?1:-1;d+=` C ${a.x+bend*direction} ${a.y+dy*.38} ${b.x-bend*direction} ${b.y-dy*.38} ${b.x} ${b.y}`;}
  riverSvg.setAttribute('viewBox',`0 0 ${bounds.width} ${bounds.height}`);
  riverPath.setAttribute('d',d);riverTrace.setAttribute('d',d);
  riverRoute={length:riverPath.getTotalLength(),startY:start.y,endY:end.y,stops};
  riverTrace.style.strokeDasharray=String(riverRoute.length);
  updateProgress();
}
function updateProgress(){
  const extent=document.documentElement.scrollHeight-innerHeight;
  $('#page-progress').style.width=`${extent>0?Math.min(100,scrollY/extent*100):0}%`;
  let chapter=chapters[0];for(const section of chapters){if(section.getBoundingClientRect().top<=innerHeight*.5)chapter=section;}
  if(chapter)$('#chapter-label').textContent=chapter.dataset.chapter;
  if(riverRoute){
    const bounds=river.getBoundingClientRect();
    const t=Math.max(0,Math.min(1,(innerHeight*.52-bounds.top-riverRoute.startY)/(riverRoute.endY-riverRoute.startY)));
    const point=riverPath.getPointAtLength(riverRoute.length*t);
    riverGuide.style.transform=`translate3d(${point.x}px,${point.y}px,0) translate(-50%,-50%)`;
    riverGuide.classList.toggle('is-travelling',!reduceMotion.matches&&bounds.top+riverRoute.startY<innerHeight*.72&&bounds.top+riverRoute.endY>innerHeight*.28);
    riverTrace.style.strokeDashoffset=String(riverRoute.length*(reduceMotion.matches?1:1-t));
    let nearest=0;riverRoute.stops.forEach((stop,i)=>{if(Math.abs(stop.y-point.y)<Math.abs(riverRoute.stops[nearest].y-point.y))nearest=i;});
    $$('.story-moment',river).forEach((row,i)=>row.classList.toggle('is-current',i===nearest));
  }
  progressScheduled=false;
}
function scheduleProgress(){if(!progressScheduled){progressScheduled=true;requestAnimationFrame(updateProgress);}}
addEventListener('scroll',scheduleProgress,{passive:true});
addEventListener('resize',layoutRiver);
reduceMotion.addEventListener('change',scheduleProgress);
if('ResizeObserver' in window)new ResizeObserver(layoutRiver).observe(river);
if(document.fonts)document.fonts.ready.then(layoutRiver);
layoutRiver();

const weddingTime=Number.isFinite(D.weddingTime)?D.weddingTime:Date.now();
function updateCountdown(){const remaining=Math.max(0,Math.floor((weddingTime-Date.now())/1000));const values=[Math.floor(remaining/86400),Math.floor(remaining%86400/3600),Math.floor(remaining%3600/60),remaining%60];['days','hours','minutes','seconds'].forEach((id,i)=>$('#count-'+id).textContent=String(values[i]).padStart(2,'0'));if(remaining===0)$('.countdown-wrap>.eyebrow').textContent='Our forever has begun';}
updateCountdown();setInterval(updateCountdown,1000);

const audio=$('#background-music');audio.volume=.28;
function syncMusic(){const playing=!audio.paused;$('#sound-toggle').setAttribute('aria-pressed',String(playing));$('#sound-toggle').setAttribute('aria-label',playing?'Pause background music':'Play background music');$('#sound-label').textContent=playing?'Music on':'Music off';}
async function playMusic(){if(!audio.getAttribute('src'))return;try{await audio.play();}catch{toast('Tap the music button to start the soundtrack.');}syncMusic();}
$('#sound-toggle').addEventListener('click',()=>{if(audio.paused)playMusic();else{audio.pause();syncMusic();}});
audio.addEventListener('play',syncMusic);audio.addEventListener('pause',syncMusic);audio.addEventListener('error',()=>{syncMusic();toast('The soundtrack could not load. Please try again.');});

const intro=$('#intro-dialog');
function finishIntro(){clearTimeout(introTimer);if(intro.open)intro.close();const welcome=$('#welcome');welcome.setAttribute('tabindex','-1');welcome.focus({preventScroll:true});welcome.scrollIntoView({behavior:reduceMotion.matches?'instant':'smooth'});}
$$('.open-invite').forEach(button=>button.addEventListener('click',()=>{if(audio.paused)playMusic();if(reduceMotion.matches){finishIntro();return;}intro.showModal();introTimer=setTimeout(finishIntro,5200);}));
$('#intro-skip').addEventListener('click',finishIntro);intro.addEventListener('cancel',event=>{event.preventDefault();finishIntro();});intro.addEventListener('close',()=>clearTimeout(introTimer));
$$('[data-close]').forEach(button=>button.addEventListener('click',()=>$('#'+button.dataset.close).close()));
$$('dialog:not(#intro-dialog)').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(dialog.id==='lightbox'||event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}}));

const gallery=$('#gallery-track');
function galleryGo(direction){if(gallery.children.length<2)return;const target=gallery.children[1].offsetLeft-gallery.children[0].offsetLeft;gallery.scrollBy({left:direction*target,behavior:reduceMotion.matches?'instant':'smooth'});}
$('#gallery-prev').addEventListener('click',()=>galleryGo(-1));$('#gallery-next').addEventListener('click',()=>galleryGo(1));
function syncGallery(){const cards=[...gallery.children],left=gallery.scrollLeft,right=left+gallery.clientWidth;if(!cards.length){$('#gallery-count').textContent='0 photos';$('#gallery-prev').disabled=true;$('#gallery-next').disabled=true;return;}const origin=cards[0].offsetLeft;const visible=cards.map((card,i)=>({i,left:card.offsetLeft-origin,right:card.offsetLeft-origin+card.offsetWidth})).filter(card=>Math.min(card.right,right)-Math.max(card.left,left)>Math.min(50,(card.right-card.left)*.3));const first=(visible[0]?.i??0)+1,last=(visible.at(-1)?.i??0)+1;$('#gallery-count').textContent=first===last?`${first} of ${cards.length}`:`${first}–${last} of ${cards.length}`;$('#gallery-prev').disabled=left<5;$('#gallery-next').disabled=right>=gallery.scrollWidth-5;}

gallery.addEventListener('scroll',syncGallery,{passive:true});addEventListener('resize',syncGallery);addEventListener('load',syncGallery);syncGallery();
function showPhoto(index){if(!photos.length)return;photoIndex=(index+photos.length)%photos.length;const photo=photos[photoIndex];$('#lightbox-image').src=photo.src;$('#lightbox-image').alt=photo.alt;$('#lightbox-caption').textContent=`${photo.caption} · ${photoIndex+1} / ${photos.length}`;}
$$('[data-photo]').forEach(button=>button.addEventListener('click',()=>{showPhoto(Number(button.dataset.photo));$('#lightbox').showModal();}));
$('#lightbox-prev').addEventListener('click',()=>showPhoto(photoIndex-1));$('#lightbox-next').addEventListener('click',()=>showPhoto(photoIndex+1));
$('#lightbox').addEventListener('keydown',event=>{if(event.key==='ArrowLeft'){event.preventDefault();showPhoto(photoIndex-1);}if(event.key==='ArrowRight'){event.preventDefault();showPhoto(photoIndex+1);}});

const tabs=$$('[data-day]');
function selectDay(tab){tabs.forEach(other=>{const active=other===tab;other.setAttribute('aria-selected',String(active));other.tabIndex=active?0:-1;$('#day-'+other.dataset.day).hidden=!active;});}
tabs.forEach(tab=>{tab.addEventListener('click',()=>selectDay(tab));tab.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const next=event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs[(tabs.indexOf(tab)+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];selectDay(next);next.focus();}});});

const events=D.calendar;
const escapeICS=value=>String(value||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
function foldICS(line){const chunks=[];let current='',bytes=0;for(const char of line){const size=new TextEncoder().encode(char).length;if(bytes+size>73){chunks.push(current);current=' ';bytes=1;}current+=char;bytes+=size;}chunks.push(current);return chunks.join('\r\n');}
const utcStamp=value=>new Date(value).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
function saveCalendar(key){
  const event=events[key];if(!event||!Number.isFinite(Date.parse(event.start))){toast('The event date is still to be confirmed.');return;}
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//The Wedding Invite Co//Wedding Invitation//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${encodeURIComponent(location.pathname+'-'+key+'-'+event.start)}@theweddinginviteco.xyz`,`DTSTAMP:${utcStamp(Date.now())}`,`DTSTART:${utcStamp(event.start)}`];
  if(Number.isFinite(Date.parse(event.end))&&Date.parse(event.end)>Date.parse(event.start))lines.push(`DTEND:${utcStamp(event.end)}`);
  lines.push(`SUMMARY:${escapeICS(event.title)}`,`LOCATION:${escapeICS(event.location)}`,'END:VEVENT','END:VCALENDAR');
  const data=lines.map(foldICS).join('\r\n')+'\r\n';const url=URL.createObjectURL(new Blob([data],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`wedding-${key}.ics`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Calendar file downloaded. Open it to add the event.');
}
$$('.calendar-save').forEach(button=>button.addEventListener('click',()=>saveCalendar(button.dataset.event)));

// All replies use the builder's own database. Previews never send guest data.
const rsvpForm=$('#rsvp-form');
function syncAttendance(){const declining=rsvpForm.elements.attending.value==='no';$('#guest-details').hidden=declining;$('#guest-count').disabled=declining;$('#diet').disabled=declining;$('#rsvp-events').hidden=declining||!C.events.length;$$('input[name="events"]',rsvpForm).forEach(el=>el.disabled=declining);}
$$('input[name="attending"]').forEach(input=>input.addEventListener('change',syncAttendance));syncAttendance();
async function sendReply(data){
  const response=await fetch(C.rsvp.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await response.json().catch(()=>null);
  if(!response.ok||!result?.ok)throw new Error(result?.error||'Your reply could not be sent. Please try again.');
}
rsvpForm.addEventListener('submit',async event=>{
  event.preventDefault();const feedback=$('#rsvp-feedback');
  if(!D.live){feedback.textContent='Preview only. Nothing was sent. Replies open when your invitation is published.';return;}
  const name=rsvpForm.elements.name.value.trim();
  if(name.length<2){feedback.textContent='Please enter your full name.';return;}
  const button=$('button[type="submit"]',rsvpForm);if(button.disabled)return;button.disabled=true;feedback.textContent='Sending your reply…';
  const data=Object.fromEntries(new FormData(rsvpForm));data.name=name;data.events=$$('input[name="events"]:checked',rsvpForm).filter(el=>!el.disabled).map(el=>el.value);
  if(data.attending==='no'){data.guests=0;data.diet='';data.events=[];}
  try{await sendReply(data);feedback.textContent=`Thank you, ${name}. Your reply has been sent to ${D.names}.`;button.textContent='Send another reply';}catch(error){feedback.textContent=error.message||'Unable to send. Please try again.';}finally{button.disabled=false;}
});

function renderWish(){
  const hasWishes=wishes.length>0;
  wishIndex=hasWishes?(wishIndex+wishes.length)%wishes.length:0;
  $('#wish-text').textContent=hasWishes?wishes[wishIndex].message:D.emptyWish;
  $('#wish-author').textContent=hasWishes?wishes[wishIndex].name:'';
  $('#wish-index').textContent=hasWishes?`${wishIndex+1} / ${wishes.length}`:'0 wishes';
  $('#wish-prev').disabled=wishes.length<2;$('#wish-next').disabled=wishes.length<2;
}
async function loadWishes(){
  if(!D.live||!C.wishes.enabled)return;
  try{const url=new URL(C.rsvp.endpoint,location.href);url.searchParams.set('action','blessings');const response=await fetch(url,{cache:'no-store'});const result=await response.json();if(response.ok&&result.ok&&Array.isArray(result.blessings)){wishes=result.blessings.filter(w=>w&&typeof w.name==='string'&&typeof w.message==='string');renderWish();}}catch{if(!wishes.length)$('#wish-text').textContent='The blessings wall could not load. Please refresh to try again.';}
}
$('#wish-prev').addEventListener('click',()=>{wishIndex--;renderWish();});$('#wish-next').addEventListener('click',()=>{wishIndex++;renderWish();});
$('#write-wish').addEventListener('click',()=>$('#blessing-dialog').showModal());
$('#blessing-message').addEventListener('input',event=>$('#blessing-count').textContent=event.target.value.length);
$('#blessing-form').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget,feedback=$('#blessing-feedback');
  if(!D.live){feedback.textContent='Preview only. Nothing was sent. Blessings open when your invitation is published.';return;}
  const name=form.elements.name.value.trim(),message=form.elements.message.value.trim();if(name.length<2||!message){feedback.textContent='Please add your name and a blessing.';return;}
  const button=$('button[type="submit"]',form);if(button.disabled)return;button.disabled=true;feedback.textContent='Sharing your blessing…';
  try{await sendReply({type:'blessing',name,message});await loadWishes();form.reset();$('#blessing-count').textContent='0';feedback.textContent='';$('#blessing-dialog').close();toast('Your blessing has been shared. Thank you!');}catch(error){feedback.textContent=error.message||'Unable to share. Please try again.';}finally{button.disabled=false;}
});
function renderAllWishes(){const list=$('#all-wishes-list');list.replaceChildren();if(!wishes.length){const empty=document.createElement('p');empty.textContent=D.emptyWish;list.append(empty);}for(const wish of wishes){const article=document.createElement('article'),quote=document.createElement('blockquote'),author=document.createElement('p');quote.textContent=wish.message;author.textContent=wish.name;article.append(quote,author);list.append(article);}}
$('#view-wishes').addEventListener('click',async()=>{await loadWishes();renderAllWishes();$('#all-wishes-dialog').showModal();});renderWish();loadWishes();
$('#credits-open').addEventListener('click',()=>$('#credits-dialog').showModal());
