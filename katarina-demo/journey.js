(()=>{'use strict';
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),clamp=v=>Math.max(0,Math.min(1,v));
const sections=Object.fromEntries(['services','team','equipment','about','reviews','footer'].map(id=>[id,document.getElementById(id)]));
const frames={team:document.getElementById('team-frame'),about:document.getElementById('about-muse'),footer:document.getElementById('footer-muse')};
let scheduled=false;
function emit(o){window.katarinaJourneyState=o;window.dispatchEvent(new CustomEvent('katarina-journey',{detail:o}));}
function frameVisible(el,H){if(!el)return 0;const r=el.getBoundingClientRect();return Math.max(0,Math.min(H,r.bottom)-Math.max(0,r.top))/Math.max(1,Math.min(H,r.height));}
function cueFrame(key,mode,yaw){const e=frames[key],r=e.getBoundingClientRect(),H=innerHeight;const f=frameVisible(e,H);if(f<.025)return false;const a=reduce.matches?1:clamp(f*2.7);emit({active:true,mode,yaw,pitch:0,alpha:a,blur:reduce.matches?0:(1-a)*13,x:r.left,y:r.top,w:r.width,h:r.height,shiftY:key==='footer'?Math.max(0,1-f)*120:0});return true;}
function transition(key,mode,direction){const r=sections[key].getBoundingClientRect(),H=innerHeight;if(r.top>H*.93||r.top< -H*.2)return false;const q=clamp((H*.93-r.top)/(H*1.13));const a=1-q;emit({active:true,mode,yaw:direction*.35+q*direction*.55,pitch:-.12,alpha:reduce.matches?0:a,blur:reduce.matches?0:q*24,x:direction*q*innerWidth*.22,y:-q*H*.38,w:innerWidth,h:H,shiftY:0});return true;}
function update(){scheduled=false;const h=innerHeight,story=document.getElementById('story'),r=sections.services.getBoundingClientRect();
if(r.top>=h*.93){emit({active:false});return;}
if(frameVisible(frames.team,h)>.12&&cueFrame('team','waist',-.10))return;
if(frameVisible(frames.about,h)>.12&&cueFrame('about','full',0))return;
if(frameVisible(frames.footer,h)>.08&&cueFrame('footer','waist',-.3))return;
if(transition('services','portrait',1))return;
if(transition('equipment','full',-1))return;
if(transition('reviews','full',1))return;
emit({active:true,mode:'off',alpha:0,blur:0,x:0,y:0,w:1,h:1,yaw:0,pitch:0,shiftY:0});}
function request(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
addEventListener('scroll',request,{passive:true});addEventListener('resize',request);reduce.addEventListener?.('change',request);
for(const b of document.querySelectorAll('[data-rail]'))b.addEventListener('click',()=>{const r=document.getElementById(b.dataset.rail);r?.scrollBy({left:r.clientWidth*.85*Number(b.dataset.dir),behavior:reduce.matches?'auto':'smooth'});});
if(!reduce.matches&&'IntersectionObserver'in window){document.documentElement.classList.add('js-reveal');const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');io.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(e=>io.observe(e));}
document.querySelectorAll('.site-menu a').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('.site-menu a').forEach(b=>b.removeAttribute('aria-current'));a.setAttribute('aria-current','location')}));
update();
})();
