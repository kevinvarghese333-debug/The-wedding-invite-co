/* Editable studio settings are injected by the existing TWIC builder before this script runs. */
(() => {
  'use strict';
  const C = window.INVITE;
  if (!C) return;
  const $ = (s, scope = document) => scope.querySelector(s);
  const $$ = (s, scope = document) => [...scope.querySelectorAll(s)];
  const one = String(C.couple.one.first || 'Your name').slice(0, 80);
  const two = String(C.couple.two.first || 'Your partner').slice(0, 80);
  const names = `${one} & ${two}`;
  const weddingDate = new Date(C.wedding.start);
  const valid = value => Number.isFinite(new Date(value).getTime());
  const tz = C.wedding.timezone || 'Asia/Kolkata';
  const fmt = (value, opts) => valid(value) ? new Intl.DateTimeFormat('en-GB', {timeZone:tz,...opts}).format(new Date(value)) : 'To be confirmed';
  const dateLine = value => fmt(value, {day:'numeric',month:'long',year:'numeric'});
  const timeLine = value => fmt(value, {hour:'numeric',minute:'2-digit',hour12:true,timeZoneName:'short'});
  const tokens = {one,two,oneLast:C.couple.one.last || '',twoLast:C.couple.two.last || '',year:valid(C.wedding.start)?fmt(C.wedding.start,{year:'numeric'}):''};
  const words = value => String(value ?? '').replace(/\{(one|two|oneLast|twoLast|year)\}/g, (_, k) => tokens[k]);
  const setText = (selector, value) => {const el=$(selector);if(el)el.textContent=words(value);};
  const node = (tag, className, text) => {const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=words(text);return el;};
  const heading = (selector, text) => {const el=$(selector);if(!el)return;el.replaceChildren(document.createTextNode(words(text.title)+' '),node('em','',text.accent));};
  const section = (id, visible) => {const el=$('#'+id);if(el)el.hidden=!visible;$$(`a[href="#${id}"]`).forEach(a=>a.hidden=!visible);};
  const mapUrl = (value, fallback) => {try{const u=new URL(value);if(u.protocol==='https:'||u.protocol==='http:')return u.href;}catch{}return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallback || 'Wedding venue')}`;};
  const picture = (src,alt,cls='') => {const img=node('img',cls);img.src=src;img.alt=words(alt);img.loading='lazy';img.decoding='async';return img;};
  const T=C.text;

  document.title=names+' · '+dateLine(C.wedding.start);
  $('#hero-title').replaceChildren(node('span','',one),node('em','','&'),node('span','',two));
  $('#hero-title').classList.toggle('long-names',one.length+two.length>18);
  const initialA=one.charAt(0).toUpperCase(),initialB=two.charAt(0).toUpperCase();
  $('.monogram').replaceChildren(document.createTextNode(initialA),node('span','','&'),document.createTextNode(initialB));
  $('.monogram').setAttribute('aria-label',names+', home');
  setText('.hero-eyebrow',T.cover.eyebrow);setText('.hero-line',T.cover.tagline);
  setText('.hero-date span:first-child',dateLine(C.wedding.start));setText('.hero-date span:last-child',C.venue.place);
  $$('.hero .open-invite').forEach(el=>el.textContent=T.cover.open);
  setText('.sound-hint',T.cover.hint);setText('.scroll-invitation>span:first-child',T.cover.scroll);
  setText('.intro-words .eyebrow',T.cover.openingLine);setText('.intro-signature',names);setText('.intro-words>p:last-child',T.cover.openingNote);
  setText('#welcome .eyebrow',T.welcome.eyebrow);heading('#welcome-title',T.welcome);
  setText('#welcome .section-heading>p:last-child',T.welcome.intro);setText('.welcome-note',T.welcome.note);
  setText('.date-keepsake>span',fmt(C.wedding.start,{weekday:'long'}));setText('.date-keepsake>strong',fmt(C.wedding.start,{day:'2-digit'}));
  setText('.date-keepsake>div>span:first-child',fmt(C.wedding.start,{month:'long'}));setText('.date-keepsake>div>span:last-child',fmt(C.wedding.start,{year:'numeric'}));
  setText('.ceremony-time',[C.venue.name,timeLine(C.wedding.start)].filter(Boolean).join(' · '));
  setText('.countdown-wrap>.eyebrow',T.welcome.countdown);
  $('.countdown-wrap').hidden=!valid(C.wedding.start);
  $$('.calendar-save[data-event="wedding"]').forEach(button=>button.disabled=!valid(C.wedding.start));

  const storyEntries=C.story.chapters || [];
  section('story',C.story.enabled&&storyEntries.length>0);
  setText('#story .section-heading>.eyebrow',T.story.eyebrow);heading('#story-title',T.story);setText('#story .section-heading>p:last-child',T.story.intro);setText('.story-endnote',T.story.closing);
  $$('.story-moment').forEach(el=>el.remove());
  const illustrations={coffee:'coffee',lake:'lake',proposal:'proposal',wedding:'wedding'};
  storyEntries.forEach((chapter,index)=>{
    const row=node('article','story-moment reveal'+(index%2?' reverse':''));
    const art=node('div','moment-art');const img=picture(`assets/story-${illustrations[chapter.icon]||'wedding'}-v2.png`,'');img.width=512;img.height=512;art.append(img);
    const year=node('p','moment-year');year.append(node('strong','',chapter.year),node('span','',chapter.place));art.append(year);
    const stop=node('div','story-stop');stop.setAttribute('aria-hidden','true');stop.append(node('span'));
    const copy=node('div','moment-copy');copy.append(node('p','eyebrow',chapter.label),node('h3','',chapter.title),node('p','',chapter.text));row.append(art,stop,copy);$('.story-river').append(row);
  });

  const photos=(C.gallery.photos||[]).filter(p=>p.src).map(p=>({src:p.src,alt:words(p.alt),caption:words(p.caption)}));
  section('memories',C.gallery.enabled&&photos.length>0);
  setText('.gallery-heading .eyebrow',T.gallery.eyebrow);heading('#memories-title',T.gallery);setText('.gallery-heading>p',T.gallery.intro);
  $('#gallery-track').replaceChildren();
  photos.forEach((photo,index)=>{const button=node('button','memory-photo');button.type='button';button.dataset.photo=String(index);button.setAttribute('aria-label','Enlarge: '+(photo.caption||'Photo '+(index+1)));button.append(picture(photo.src,photo.alt),node('span','',photo.caption));$('#gallery-track').append(button);});
  const usesSamples=photos.some(p=>p.src.startsWith('assets/'));
  setText('.gallery-footer>.small-note',usesSamples?'Sample photographs · replace with your own':'');
  $('#gallery-credit').hidden=!usesSamples;

  section('families',C.families.enabled);
  setText('#families .section-heading>.eyebrow',T.families.eyebrow);heading('#families-title',T.families);
  [C.couple.one,C.couple.two].forEach((person,i)=>{const card=$$('.family-grid article')[i];$('.eyebrow',card).textContent=words(person.familyHeading);$('h3',card).replaceChildren(document.createTextNode(String(person.first||'')+' '),node('em','',person.last));$('h3+p',card).textContent=words(person.familyLine);$('.parent-names',card).textContent=words(person.parents);$('.family-quote',card).textContent=words(person.blessing);});

  section('celebrations',C.events.length>0);
  setText('#celebrations .section-heading>.eyebrow',T.celebrations.eyebrow);heading('#celebrations-title',T.celebrations);setText('#celebrations .section-heading>p:last-child',T.celebrations.intro);
  const calendar={wedding:{title:names+' · Wedding',start:C.wedding.start,end:'',location:[C.venue.name,C.venue.address].filter(Boolean).join(', ')}};
  $$('.events-panel').forEach(p=>p.remove());const dayTabs=$('.event-days');dayTabs.replaceChildren();
  const groups=new Map();
  C.events.forEach((event,index)=>{const day=valid(event.start)?fmt(event.start,{year:'numeric',month:'2-digit',day:'2-digit'}):'Dates to follow';if(!groups.has(day))groups.set(day,[]);groups.get(day).push({event,index});});
  const ordered=[...groups.values()].sort((a,b)=>(valid(a[0].event.start)?Date.parse(a[0].event.start):Infinity)-(valid(b[0].event.start)?Date.parse(b[0].event.start):Infinity));
  ordered.forEach((entries,dayIndex)=>{
    const first=entries[0].event,key=String(dayIndex),tab=node('button'),panel=node('div','events-panel');tab.type='button';tab.id='day-tab-'+key;tab.dataset.day=key;tab.setAttribute('role','tab');tab.setAttribute('aria-selected',String(dayIndex===0));tab.setAttribute('aria-controls','day-'+key);tab.tabIndex=dayIndex===0?0:-1;tab.append(document.createTextNode(fmt(first.start,{day:'numeric',month:'long'})),node('span','',fmt(first.start,{weekday:'long',year:'numeric'})));dayTabs.append(tab);
    panel.id='day-'+key;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);panel.hidden=dayIndex!==0;
    entries.forEach(({event,index})=>{
      const id='ev-'+index;calendar[id]={title:names+' · '+event.name,start:event.start,end:event.end,location:[event.venue,event.address].filter(Boolean).join(', ')};
      const row=node('article','event-row');const art=node('div','event-illustration '+(Object.hasOwn({mehendi:1,sangeet:1,haldi:1,wedding:1,reception:1},event.icon)?event.icon:'sangeet'));art.setAttribute('aria-hidden','true');
      const icon={mehendi:'leaf',sangeet:'flower',haldi:'flower',wedding:'rings',reception:'heart'}[event.icon]||'flower';const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',$('#'+icon).getAttribute('viewBox'));for(const child of $('#'+icon).children)svg.append(child.cloneNode(true));art.append(svg);
      const copy=node('div','event-copy');copy.append(node('p','eyebrow',dateLine(event.start)+' · '+timeLine(event.start)),node('h3','',event.title||event.name));if(event.note)copy.append(node('p','',event.note));copy.append(node('p','event-location',[event.venue,event.address].filter(Boolean).join(' · ')));if(event.dress){const dress=node('p','dress-code','DRESS CODE');dress.append(node('span','',event.dress));copy.append(dress);}
      const actions=node('div','event-actions');const map=node('a','text-button','View location');map.href=mapUrl(event.map,[event.venue,event.address].filter(Boolean).join(' '));map.target='_blank';map.rel='noopener';actions.append(map);const save=node('button','text-button calendar-save','Add to calendar');save.type='button';save.dataset.event=id;save.disabled=!valid(event.start);actions.append(save);row.append(art,copy,actions);panel.append(row);
    });$('#celebrations').append(panel);
  });
  dayTabs.hidden=ordered.length<2;

  setText('.venue-copy .eyebrow',T.venue.eyebrow);setText('#venue-title',C.venue.name);setText('.venue-city',C.venue.place);setText('.venue-visual>span',T.venue.caption);setText('.venue-copy .short-rule+p',T.venue.note);
  const venueLink=$('.venue-copy>.button');venueLink.textContent=T.venue.button;venueLink.href=mapUrl(C.venue.map,[C.venue.name,C.venue.address].filter(Boolean).join(' '));setText('.venue-copy>.small-note',[C.venue.address,C.venue.note].filter(Boolean).join('\n'));

  section('rsvp',C.rsvp.enabled);
  setText('.rsvp-message>.eyebrow',T.rsvp.eyebrow);heading('#rsvp-title',T.rsvp);setText('.rsvp-message>h2+p',T.rsvp.intro+(C.rsvp.deadline?' Kindly respond by '+dateLine(C.rsvp.deadline+'T12:00:00+05:30')+'.':''));setText('.rsvp-personal',T.closing.signoff);$('.rsvp-personal').append(node('span','',names));setText('.form-kicker',T.rsvp.formTitle);
  $('#guest-count').replaceChildren();for(let i=1;i<=Math.min(20,Math.max(1,C.rsvp.maxGuests||5));i++){const option=node('option','',i+(i===1?' guest':' guests'));option.value=String(i);$('#guest-count').append(option);}
  const attendingEvents=node('fieldset','rsvp-events');attendingEvents.id='rsvp-events';attendingEvents.append(node('legend','','Which celebrations will you join?'));
  C.events.forEach((event,index)=>{const label=node('label');const check=node('input');check.type='checkbox';check.name='events';check.value=event.name;check.checked=true;check.id='rsvp-event-'+index;label.append(check,document.createTextNode(event.name));attendingEvents.append(label);});
  attendingEvents.hidden=C.events.length===0;$('#guest-details').after(attendingEvents);
  const live=!!C.rsvp.endpoint&&!C.rsvp.demo;
  setText('#rsvp-form>.small-note',live?'Your reply goes directly to the couple.':'Preview only. Replies are not sent until the invitation is published.');
  section('wishes',C.wishes.enabled);setText('#wishes .section-heading>.eyebrow',T.wishes.eyebrow);heading('#wishes-title',T.wishes);
  setText('#blessing-form>.small-note',live?'Your blessing will appear on the couple’s wall.':'Preview only. Blessings are not sent until the invitation is published.');
  setText('#forever>.eyebrow',T.closing.eyebrow);heading('#closing-title',T.closing);setText('#forever>h2+p',dateLine(C.wedding.start)+' · '+C.venue.place);setText('.closing-signature',names);setText('.hashtag',C.closing.hashtag);$('.hashtag').hidden=!C.closing.hashtag;
  setText('.footer-monogram',initialA+' & '+initialB);
  const footer=$('footer>p'),brandHref=$('a',footer)?.getAttribute('href');footer.replaceChildren(document.createTextNode('Made with love by '));const brand=node('a','','The Wedding Invite Co.');brand.href=brandHref||'https://theweddinginviteco.xyz/';brand.target='_blank';brand.rel='noopener';footer.append(brand);
  const music=C.music.file||'';if(music)$('#background-music').src=music;else $('#background-music').removeAttribute('src');$('#sound-toggle').hidden=!music;
  setText('.sound-hint',music?T.cover.hint:'');
  setText('#music-credit',music==='/builder/music/canon.mp3'?'Canon in D by Pachelbel, performed as a music-box arrangement for The Wedding Invite Co.':'Music is chosen by the couple.');

  // <base> is required by the builder; inline symbols are cloned so SVG fragments remain local.
  $$('svg use').forEach(use=>{const symbol=$(use.getAttribute('href'));if(!symbol)return;const svg=use.closest('svg');svg.setAttribute('viewBox',symbol.getAttribute('viewBox'));const group=document.createElementNS('http://www.w3.org/2000/svg','g');for(const child of symbol.children)group.append(child.cloneNode(true));use.replaceWith(group);});
  document.addEventListener('click',event=>{const a=event.target.closest&&event.target.closest('a[href^="#"]');if(!a)return;const target=$(a.getAttribute('href'));if(target){event.preventDefault();target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}});
  const previewBanner=[...document.body.children].find(el=>el.style.position==='fixed'&&el.style.zIndex==='2147483647'&&/^(Preview|Sample invitation)/.test(el.textContent));
  if(previewBanner){const offset=previewBanner.getBoundingClientRect().height;document.body.style.paddingTop=offset+'px';$('#site-header').style.top=offset+'px';}
  window.SWAN_CONFIG=C;
  window.SWAN_DATA={photos,calendar,weddingTime:weddingDate.getTime(),live,names,emptyWish:T.wishes.empty};
})();
