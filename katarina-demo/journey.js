(()=>{'use strict';
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),clamp=v=>Math.max(0,Math.min(1,v));
const sections=Object.fromEntries(['services','team','equipment','about','reviews','prices','certificates','journal','contacts','footer'].map(id=>[id,document.getElementById(id)]));
const frames={team:document.getElementById('team-frame'),about:document.getElementById('about-muse'),cert:document.getElementById('cert-muse'),footer:document.getElementById('footer-muse')};
let scheduled=false,teamDismissAt=null,teamBrowsing=false,aboutSide=0;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const keys=['x','y','w','h','yaw','pitch','alpha','blur','framing','centerY','centerX','freeLook','teamCenter'];
function emit(o){window.katarinaJourneyState=o;window.dispatchEvent(new CustomEvent('katarina-journey',{detail:o}));}
function state(o){return {active:true,mode:'path',x:0,y:0,w:innerWidth,h:innerHeight,yaw:Math.PI*2,pitch:0,alpha:1,blur:0,framing:0,centerY:0,centerX:0,freeLook:0,teamCenter:0,...o}}
function blend(a,b,t){const o=state({});for(const k of keys)o[k]=mix(a[k],b[k],smooth(t));return o}
function sceneFrame(key,o){const r=frames[key].getBoundingClientRect(),H=innerHeight,W=innerWidth;const h=Math.max(1,Math.min(r.height,H*.84)),w=Math.max(1,Math.min(r.width,W*.92));const x=Math.max(W*.02,Math.min(W-w-W*.02,r.left+(r.width-w)/2)),y=Math.max(H*.06,Math.min(H-h-H*.06,r.top+(r.height-h)/2));return key==='team'?state({x:r.left+(r.width-w)/2,y:r.top+(r.height-h)/2,w,h,...o}):state({x,y,w,h,...o})}
function full(o={}){return state(o)}
function show(o){if(reduce.matches){o.blur=0;o.yaw=Math.PI*2;o.pitch=0}o.alpha=clamp(o.alpha);emit(o)}
function at(el){return scrollY+el.getBoundingClientRect().top}
function fraction(y,a,b){return clamp((y-a)/Math.max(1,b-a))}
function update(){scheduled=false;const H=innerHeight,W=innerWidth,Y=scrollY,service=at(sections.services),team=at(frames.team),equipment=at(sections.equipment),about=at(frames.about),reviews=at(sections.reviews),cert=at(frames.cert),journal=at(sections.journal),foot=at(frames.footer);
const heroEnd=service-H,serviceEnd=service+H*.2,teamIn=team-H*.93,teamSettle=team-H*.46,equipIn=Math.max(teamSettle+1,Math.min(equipment-H*.72,team-H*.08)),equipSettle=equipment+H*.02,aboutIn=at(sections.about)-H*.75,aboutSettle=about-H*.25,reviewIn=reviews-H*.75,reviewSettle=reviews+H*.08,certIn=at(sections.certificates)-H*.75,certSettle=cert-H*.25,journalIn=journal-H*.72,journalSettle=journal+H*.02,footIn=at(sections.footer)-H*.75,footSettle=Math.max(footIn+1,Math.min(foot-H*.15,document.documentElement.scrollHeight-H));
if(teamDismissAt!==null&&(Y>aboutIn||sections.team.getBoundingClientRect().top>H*1.5)){frames.team.closest('.team-layout')?.classList.remove('team-browsing','team-departing');teamDismissAt=null;teamBrowsing=false}
if(Y<heroEnd){emit({active:false});return}
const portrait=full({yaw:Math.PI*2-Math.PI*62/180,framing:1,centerY:.40,centerX:W<760?0:-.26});
const offLeft=full({x:-W*.16,y:0,yaw:Math.PI*2-2.25,framing:0,centerY:0,centerX:0,alpha:.30,blur:22});
// C / specialists: head-to-waist editorial portrait, with a little headroom.
const baseTeam=sceneFrame('team',{yaw:Math.PI*2-.1,framing:.90,centerY:.300,teamCenter:1,freeLook:1});
const teamAway=full({x:0,y:0,yaw:baseTeam.yaw-1.1,framing:0,centerY:0,alpha:.30,blur:20});
let teamView=baseTeam;
if(teamDismissAt!==null&&!teamBrowsing){
  const t=reduce.matches?1:fraction(performance.now(),teamDismissAt,teamDismissAt+1650);
  // First ease out of the card without altering its aspect ratio; then blend
  // the softly blurred figure into the next continuous full-stage composition.
  // Never hide the Muse: the final state is the blurred centre.
  const exit=state({...baseTeam,x:baseTeam.x-baseTeam.w*.72,y:baseTeam.y-H*.065,yaw:baseTeam.yaw-.83,framing:.66,centerY:.27,teamCenter:0,freeLook:0,alpha:.36,blur:15});
  teamView=t<.58?blend(baseTeam,exit,t/.58):blend(exit,teamAway,(t-.58)/.42);
  if(t<1)request();
  else {
    teamBrowsing=true;
    const layout=frames.team.closest('.team-layout');
    layout?.classList.add('team-browsing');
    layout?.classList.remove('team-departing');
  }
}
if(teamBrowsing)teamView=teamAway;
const equipmentView=full({x:0,y:0,yaw:Math.PI*2-1.4,framing:0,centerY:0,alpha:.48,blur:18});
const aboutView=sceneFrame('about',{yaw:Math.PI*2+aboutSide*Math.PI/5,framing:0,centerY:0,alpha:1,freeLook:aboutSide===0?1:0});
const background=full({yaw:Math.PI*2+.8,framing:.20,centerY:.08,alpha:.34,blur:20});
const certView=sceneFrame('cert',{yaw:Math.PI*2+Math.PI/7,framing:0,centerY:0,alpha:.98});
const journalView=full({yaw:Math.PI*2-.6,framing:.1,centerY:.04,alpha:.30,blur:20});
const footerView=sceneFrame('footer',{yaw:Math.PI*2-Math.PI*62/180,framing:0,centerY:0,alpha:1});
if(Y<serviceEnd){show(blend(portrait,offLeft,fraction(Y,heroEnd,serviceEnd)));return}
if(Y<teamIn){const t=fraction(Y,serviceEnd,teamIn);show({...offLeft,yaw:offLeft.yaw-.42*Math.sin(Math.PI*t),x:offLeft.x+W*.05*Math.sin(Math.PI*t)});return}
if(Y<teamSettle){show(blend(offLeft,teamView,fraction(Y,teamIn,teamSettle)));return}
if(Y<equipIn){const t=fraction(Y,teamSettle,equipIn);show({...teamView,yaw:teamView.yaw+.32*Math.sin(Math.PI*t)});return}
if(Y<equipSettle){show(blend(teamView,equipmentView,fraction(Y,equipIn,equipSettle)));return}
if(Y<aboutIn){const t=fraction(Y,equipSettle,aboutIn);show({...equipmentView,yaw:equipmentView.yaw-.70*Math.sin(Math.PI*t)});return}
if(Y<aboutSettle){show(blend(equipmentView,aboutView,fraction(Y,aboutIn,aboutSettle)));return}
if(Y<reviewIn){const t=fraction(Y,aboutSettle,reviewIn);show({...aboutView,yaw:aboutView.yaw+.16*Math.sin(Math.PI*t)});return}
if(Y<reviewSettle){show(blend(aboutView,background,fraction(Y,reviewIn,reviewSettle)));return}
if(Y<certIn){const t=fraction(Y,reviewSettle,certIn);show({...background,yaw:background.yaw+.82*Math.sin(Math.PI*t)});return}
if(Y<certSettle){show(blend(background,certView,fraction(Y,certIn,certSettle)));return}
if(Y<journalIn){const t=fraction(Y,certSettle,journalIn);show({...certView,yaw:certView.yaw+.18*Math.sin(Math.PI*t)});return}
if(Y<journalSettle){show(blend(certView,journalView,fraction(Y,journalIn,journalSettle)));return}
if(Y<footIn){const t=fraction(Y,journalSettle,footIn);show({...journalView,yaw:journalView.yaw-.72*Math.sin(Math.PI*t)});return}
if(Y<footSettle){show(blend(journalView,footerView,fraction(Y,footIn,footSettle)));return}
show(footerView);
}
function request(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
document.querySelectorAll('#about .branch-card').forEach((el,i)=>{const change=()=>{aboutSide=i===0?-1:1;request()};const reset=()=>{aboutSide=0;request()};el.addEventListener('pointerenter',change);el.addEventListener('pointerleave',reset);el.addEventListener('focusin',change);el.addEventListener('focusout',reset)});
addEventListener('scroll',request,{passive:true});addEventListener('resize',()=>{if(innerWidth<=760&&teamDismissAt!==null){frames.team.closest('.team-layout')?.classList.remove('team-browsing','team-departing');teamDismissAt=null;teamBrowsing=false}request()});reduce.addEventListener?.('change',request);
function dismissTeam(){if(matchMedia('(max-width:760px)').matches)return;if(teamDismissAt===null){teamDismissAt=performance.now();frames.team.closest('.team-layout')?.classList.add('team-departing');request()}}
const doctorRail=document.getElementById('doctors');doctorRail?.addEventListener('scroll',()=>{if(Math.abs(doctorRail.scrollLeft)>3)dismissTeam()},{passive:true});
for(const b of document.querySelectorAll('[data-rail]'))b.addEventListener('click',()=>{if(b.dataset.rail==='doctors')dismissTeam();const r=document.getElementById(b.dataset.rail);r?.scrollBy({left:r.clientWidth*.85*Number(b.dataset.dir),behavior:reduce.matches?'auto':'smooth'});});
if(!reduce.matches&&'IntersectionObserver'in window){document.documentElement.classList.add('js-reveal');const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');io.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(e=>io.observe(e));}
const mobileMenu=document.getElementById('mobile-menu-toggle'),siteMenu=document.getElementById('katarina-site-menu');
function setMenu(open){mobileMenu?.setAttribute('aria-expanded',String(open));mobileMenu?.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');siteMenu?.classList.toggle('is-open',open)}
mobileMenu?.addEventListener('click',()=>setMenu(mobileMenu.getAttribute('aria-expanded')!=='true'));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobileMenu?.getAttribute('aria-expanded')==='true'){setMenu(false);mobileMenu.focus()}});window.addEventListener('resize',()=>{if(innerWidth>760)setMenu(false)});
document.querySelectorAll('.site-menu a').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('.site-menu a').forEach(b=>b.removeAttribute('aria-current'));a.setAttribute('aria-current','location');setMenu(false)}));
update();
})();
