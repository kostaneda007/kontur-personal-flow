(()=>{'use strict';
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),clamp=v=>Math.max(0,Math.min(1,v));
const sections=Object.fromEntries(['services','team','equipment','about','reviews','prices','certificates','journal','contacts','footer'].map(id=>[id,document.getElementById(id)]));
const frames={team:document.getElementById('team-frame'),about:document.getElementById('about-muse'),cert:document.getElementById('cert-muse'),footer:document.getElementById('footer-muse')};
let scheduled=false,teamDismissAt=null,teamBrowsing=false,aboutSide=0;
let current=null,lastFrame=0,returning=false;
const STAGE_TIME=1350, tau=.095;
const teamLayout=frames.team.closest('.team-layout');
const smooth=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)};
const mix=(a,b,t)=>a+(b-a)*t;
const keys=['x','y','w','h','yaw','pitch','alpha','blur','framing','centerY','centerX','freeLook','teamCenter'];
function emit(o){window.katarinaJourneyState=o;window.dispatchEvent(new CustomEvent('katarina-journey',{detail:o}));}
function state(o){return {active:true,mode:'path',x:0,y:0,w:innerWidth,h:innerHeight,yaw:Math.PI*2,pitch:0,alpha:1,blur:0,framing:0,centerY:0,centerX:0,freeLook:0,teamCenter:0,...o}}
function blend(a,b,t){const o=state({});for(const k of keys)o[k]=mix(a[k],b[k],smooth(t));return o}
function sceneFrame(key,o){const r=frames[key].getBoundingClientRect(),H=innerHeight,W=innerWidth;const h=Math.max(1,Math.min(r.height,H*.84)),w=Math.max(1,Math.min(r.width,W*.92));const x=Math.max(W*.02,Math.min(W-w-W*.02,r.left+(r.width-w)/2)),y=Math.max(H*.06,Math.min(H-h-H*.06,r.top+(r.height-h)/2));return state({x,y,w,h,...o})}
function full(o={}){return state(o)}
// One presentation clock for position, frame, camera, opacity and haze.
// Time-based damping removes wheel/touch packet steps; no scroll interception.
function show(o){
  if(reduce.matches){o.blur=0;o.yaw=Math.PI*2;o.pitch=0}
  o.alpha=clamp(o.alpha);const t=performance.now(),dt=lastFrame?Math.min(.05,(t-lastFrame)/1000):1/60;lastFrame=t;
  if(!current||reduce.matches){current={...o};emit(current);lastFrame=0;return}
  const k=1-Math.exp(-dt/tau);let pending=false;const next={...o};
  for(const key of keys){const d=o[key]-current[key],epsilon=['x','y','w','h'].includes(key)?.35:.0015;if(Math.abs(d)>epsilon){next[key]=current[key]+d*k;pending=true}}
  current=next;emit(current);if(pending)request();else {lastFrame=0;if(returning){current=null;returning=false;emit({active:false})}}
}
function at(el){return scrollY+el.getBoundingClientRect().top}
function fraction(y,a,b){return clamp((y-a)/Math.max(1,b-a))}
function update(){scheduled=false;const H=innerHeight,W=innerWidth,Y=scrollY,service=at(sections.services),team=at(frames.team),equipment=at(sections.equipment),about=at(frames.about),reviews=at(sections.reviews),cert=at(frames.cert),journal=at(sections.journal),foot=at(frames.footer);
const heroEnd=service-H,serviceEnd=service+H*.2,teamIn=team-H*.93,teamSettle=team-H*.46,equipIn=Math.max(teamSettle+1,Math.min(equipment-H*.72,team-H*.08)),equipSettle=equipment+H*.02,aboutIn=at(sections.about)-H*.75,aboutSettle=about-H*.25,reviewIn=reviews-H*.75,reviewSettle=reviews+H*.08,certIn=at(sections.certificates)-H*.75,certSettle=cert-H*.25,journalIn=journal-H*.72,journalSettle=journal+H*.02,footIn=at(sections.footer)-H*.75,footSettle=Math.max(footIn+1,Math.min(foot-H*.15,document.documentElement.scrollHeight-H));
if(teamDismissAt!==null&&(Y>aboutIn||sections.team.getBoundingClientRect().top>H*1.5)){teamLayout?.classList.remove('team-browsing','team-departing');teamDismissAt=null;teamBrowsing=false}
const portrait=full({yaw:Math.PI*2-Math.PI*62/180,framing:1,centerY:.40,centerX:W<760?0:-.26});
if(Y<heroEnd){
  if(!current){if(window.katarinaJourneyState?.active)emit({active:false});return}
  if(reduce.matches){current=null;returning=false;emit({active:false});return}
  // Re-enter the hero using the same continuous path, then hand camera control
  // back only once the target agrees with the current scroll pose.
  const scene=document.getElementById('scene'),story=document.getElementById('story');
  const raw=fraction(Y,0,Math.max(1,story.offsetHeight-scene.offsetHeight));
  const p=raw*raw*(3-2*raw),q=clamp(p/.84),l=clamp((p-.84)/.16),m=l*l*(3-2*l);
  returning=true;show(full({yaw:Math.PI*2*q-Math.PI*62/180*m,pitch:-Math.PI*20/180*(1-p),framing:p,centerY:mix(W<760?-.14:-.005,W<760?.35:.40,p),centerX:W<760?0:-.26*p}));return;
}
returning=false;if(!current&&!reduce.matches)current=portrait;
const offLeft=full({x:-W*.16,y:0,yaw:Math.PI*2-2.25,framing:0,centerY:0,centerX:0,alpha:.30,blur:22});
// C / specialists: head-to-waist editorial portrait, with a little headroom.
const baseTeam=sceneFrame('team',{yaw:Math.PI*2-.1,framing:.90,centerY:.300,teamCenter:1,freeLook:1});
const teamAway=full({x:0,y:0,yaw:baseTeam.yaw-1.1,framing:0,centerY:0,alpha:.30,blur:20});
let teamView=baseTeam;
if(teamDismissAt!==null&&!teamBrowsing){
  const t=reduce.matches?1:fraction(performance.now(),teamDismissAt,teamDismissAt+STAGE_TIME);
  // First ease out of the card without altering its aspect ratio; then blend
  // the softly blurred figure into the next continuous full-stage composition.
  // Never hide the Muse: the final state is the blurred centre.
  const exit=state({...baseTeam,x:Math.max(-W*.06,baseTeam.x-baseTeam.w*.42),y:Math.max(H*.03,baseTeam.y-H*.045),yaw:baseTeam.yaw-.55,framing:.58,centerY:.23,teamCenter:.25,freeLook:0,alpha:.52,blur:12});
  teamView=t<.58?blend(baseTeam,exit,t/.58):blend(exit,teamAway,(t-.58)/.42);
  if(t<1)request();
  else {
    teamBrowsing=true;
    teamLayout?.classList.add('team-browsing');
    teamLayout?.classList.remove('team-departing');
  }
}
if(teamBrowsing)teamView=teamAway;
const equipmentView=full({x:0,y:0,yaw:Math.PI*2-1.4,framing:0,centerY:0,alpha:.48,blur:18});
const aboutView=sceneFrame('about',{yaw:Math.PI*2+aboutSide*Math.PI/5,framing:0,centerY:0,alpha:1,freeLook:aboutSide===0?1:0});
const background=full({yaw:Math.PI*2+.8,framing:.20,centerY:.08,alpha:.34,blur:20});
const certView=sceneFrame('cert',{yaw:Math.PI*2+Math.PI/7,framing:0,centerY:0,alpha:.98});
const journalView=full({yaw:Math.PI*2-.6,framing:.1,centerY:.04,alpha:.30,blur:20});
const footerView=sceneFrame('footer',{yaw:Math.PI*2-Math.PI*62/180,framing:0,centerY:0,alpha:1});
// Short pages/filtered services can otherwise reorder keyframes and skip a cue.
const raw=[heroEnd,serviceEnd,teamIn,teamSettle,equipIn,equipSettle,aboutIn,aboutSettle,reviewIn,reviewSettle,certIn,certSettle,journalIn,journalSettle,footIn,footSettle];
const timeline=raw.reduce((a,v,i)=>(a.push(i?Math.max(v,a[i-1]+1):v),a),[]);
const [a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,a10,a11,a12,a13,a14,a15]=timeline;
if(Y<a1){show(blend(portrait,offLeft,fraction(Y,a0,a1)));return}
if(Y<a2){const t=fraction(Y,a1,a2);show({...offLeft,yaw:offLeft.yaw-.42*Math.sin(Math.PI*t)**2,x:offLeft.x+W*.05*Math.sin(Math.PI*t)**2});return}
if(Y<a3){show(blend(offLeft,teamView,fraction(Y,a2,a3)));return}
if(Y<a4){const t=fraction(Y,a3,a4);show({...teamView,yaw:teamView.yaw+.32*Math.sin(Math.PI*t)**2});return}
if(Y<a5){show(blend(teamView,equipmentView,fraction(Y,a4,a5)));return}
if(Y<a6){const t=fraction(Y,a5,a6);show({...equipmentView,yaw:equipmentView.yaw-.70*Math.sin(Math.PI*t)**2});return}
if(Y<a7){show(blend(equipmentView,aboutView,fraction(Y,a6,a7)));return}
if(Y<a8){const t=fraction(Y,a7,a8);show({...aboutView,yaw:aboutView.yaw+.16*Math.sin(Math.PI*t)**2});return}
if(Y<a9){show(blend(aboutView,background,fraction(Y,a8,a9)));return}
if(Y<a10){const t=fraction(Y,a9,a10);show({...background,yaw:background.yaw+.82*Math.sin(Math.PI*t)**2});return}
if(Y<a11){show(blend(background,certView,fraction(Y,a10,a11)));return}
if(Y<a12){const t=fraction(Y,a11,a12);show({...certView,yaw:certView.yaw+.18*Math.sin(Math.PI*t)**2});return}
if(Y<a13){show(blend(certView,journalView,fraction(Y,a12,a13)));return}
if(Y<a14){const t=fraction(Y,a13,a14);show({...journalView,yaw:journalView.yaw-.72*Math.sin(Math.PI*t)**2});return}
if(Y<a15){show(blend(journalView,footerView,fraction(Y,a14,a15)));return}
show(footerView);
}
function request(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
document.querySelectorAll('#about .branch-card').forEach((el,i)=>{const change=()=>{aboutSide=i===0?-1:1;request()};const reset=()=>{aboutSide=0;request()};el.addEventListener('pointerenter',change);el.addEventListener('pointerleave',reset);el.addEventListener('focusin',change);el.addEventListener('focusout',reset)});
addEventListener('scroll',request,{passive:true});addEventListener('resize',()=>{current=null;lastFrame=0;request()});reduce.addEventListener?.('change',request);
function dismissTeam(){if(teamDismissAt===null){teamDismissAt=performance.now();teamLayout?.classList.add('team-departing');request()}}
const doctorRail=document.getElementById('doctors');doctorRail?.addEventListener('scroll',()=>{if(Math.abs(doctorRail.scrollLeft)>3)dismissTeam()},{passive:true});
for(const b of document.querySelectorAll('[data-rail]'))b.addEventListener('click',()=>{if(b.dataset.rail==='doctors')dismissTeam();const r=document.getElementById(b.dataset.rail);r?.scrollBy({left:r.clientWidth*.85*Number(b.dataset.dir),behavior:reduce.matches?'auto':'smooth'});});
if(!reduce.matches&&'IntersectionObserver'in window){document.documentElement.classList.add('js-reveal');const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');io.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(e=>io.observe(e));}
const mobileMenu=document.getElementById('mobile-menu-toggle'),siteMenu=document.getElementById('katarina-site-menu');
function setMenu(open){mobileMenu?.setAttribute('aria-expanded',String(open));mobileMenu?.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');siteMenu?.classList.toggle('is-open',open)}
mobileMenu?.addEventListener('click',()=>setMenu(mobileMenu.getAttribute('aria-expanded')!=='true'));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobileMenu?.getAttribute('aria-expanded')==='true'){setMenu(false);mobileMenu.focus()}});window.addEventListener('resize',()=>{if(innerWidth>760)setMenu(false)});
document.querySelectorAll('.site-menu a').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('.site-menu a').forEach(b=>b.removeAttribute('aria-current'));a.setAttribute('aria-current','location');setMenu(false)}));
update();
})();
