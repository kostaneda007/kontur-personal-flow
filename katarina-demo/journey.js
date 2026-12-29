(()=>{'use strict';
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),clamp=v=>Math.max(0,Math.min(1,v));
const sections=Object.fromEntries(['services','team','equipment','about','reviews','prices','certificates','journal','contacts','footer'].map(id=>[id,document.getElementById(id)]));
const frames={team:document.getElementById('team-frame'),about:document.getElementById('about-muse'),cert:document.getElementById('cert-muse'),footer:document.getElementById('footer-muse')};
let scheduled=false,teamDismissAt=null,teamBrowsing=false;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const keys=['x','y','w','h','yaw','pitch','alpha','blur','framing','centerY','centerX'];
function emit(o){window.katarinaJourneyState=o;window.dispatchEvent(new CustomEvent('katarina-journey',{detail:o}));}
function state(o){return {active:true,mode:'path',x:0,y:0,w:innerWidth,h:innerHeight,yaw:Math.PI*2,pitch:0,alpha:1,blur:0,framing:0,centerY:0,centerX:0,...o}}
function blend(a,b,t){const o=state({});for(const k of keys)o[k]=mix(a[k],b[k],smooth(t));return o}
function sceneFrame(key,o){const r=frames[key].getBoundingClientRect();return state({x:r.left,y:r.top,w:Math.max(1,r.width),h:Math.max(1,r.height),...o})}
function full(o={}){return state(o)}
function show(o){if(reduce.matches){o.blur=0;o.yaw=Math.PI*2;o.pitch=0}o.alpha=clamp(o.alpha);emit(o)}
function at(el){return scrollY+el.getBoundingClientRect().top}
function fraction(y,a,b){return clamp((y-a)/Math.max(1,b-a))}
function update(){scheduled=false;const H=innerHeight,W=innerWidth,Y=scrollY,service=at(sections.services),team=at(frames.team),equipment=at(sections.equipment),about=at(frames.about),reviews=at(sections.reviews),cert=at(frames.cert),journal=at(sections.journal),foot=at(frames.footer);
const heroEnd=service-H,serviceEnd=service+H*.2,teamIn=team-H*.93,teamSettle=team-H*.30,equipIn=Math.max(teamSettle+1,equipment-H*.72),equipSettle=equipment+H*.02,aboutIn=at(sections.about)-H*.75,aboutSettle=about-H*.25,reviewIn=reviews-H*.75,reviewSettle=reviews+H*.08,certIn=at(sections.certificates)-H*.75,certSettle=cert-H*.25,journalIn=journal-H*.72,journalSettle=journal+H*.02,footIn=at(sections.footer)-H*.75,footSettle=Math.max(footIn+1,Math.min(foot-H*.15,document.documentElement.scrollHeight-H));
if(teamBrowsing&&(Y>aboutIn||sections.team.getBoundingClientRect().top>H*1.5)){frames.team.closest('.team-layout')?.classList.remove('team-browsing');teamDismissAt=null;teamBrowsing=false}
if(Y<heroEnd){emit({active:false});return}
const portrait=full({yaw:Math.PI*2-Math.PI*38/180,framing:1,centerY:.40,centerX:W<760?0:-.26});
const offLeft=full({x:-W*.42,y:-H*.12,yaw:Math.PI*2-2.02,framing:.85,centerY:.32,centerX:W<760?0:-.14,alpha:.25,blur:24});
const baseTeam=sceneFrame('team',{yaw:Math.PI*2-.1,framing:.55,centerY:.24});
const teamAway=full({x:-W*.28,y:H*.1,yaw:baseTeam.yaw-1.1,framing:.65,centerY:.22,alpha:.26,blur:22});let teamView=baseTeam;if(teamDismissAt!==null){const t=fraction(performance.now(),teamDismissAt,teamDismissAt+560);teamView=blend(baseTeam,teamAway,t);if(t<1)request();else if(!teamBrowsing){teamBrowsing=true;frames.team.closest('.team-layout')?.classList.add('team-browsing')}}
if(teamBrowsing)teamView=teamAway;
const equipmentView=full({x:0,y:H*.1,yaw:Math.PI*2+.45,framing:.25,centerY:.10,alpha:.40,blur:20});
const aboutView=sceneFrame('about',{yaw:Math.PI*2,framing:0,centerY:0,alpha:1});
const background=full({yaw:Math.PI*2+.7,framing:.9,centerY:.32,alpha:.28,blur:22});
const certView=sceneFrame('cert',{yaw:Math.PI*2-.3,framing:.25,centerY:.08,alpha:.95});
const journalView=full({yaw:Math.PI*2+.5,framing:.65,centerY:.25,alpha:.26,blur:22});
const footerView=sceneFrame('footer',{yaw:Math.PI*2,framing:0,centerY:0,alpha:1});
if(Y<serviceEnd){show(blend(portrait,offLeft,fraction(Y,heroEnd,serviceEnd)));return}
if(Y<teamIn){show(offLeft);return}
if(Y<teamSettle){show(blend(offLeft,teamView,fraction(Y,teamIn,teamSettle)));return}
if(Y<equipIn){show(teamView);return}
if(Y<equipSettle){show(blend(teamView,equipmentView,fraction(Y,equipIn,equipSettle)));return}
if(Y<aboutIn){show(equipmentView);return}
if(Y<aboutSettle){show(blend(equipmentView,aboutView,fraction(Y,aboutIn,aboutSettle)));return}
if(Y<reviewIn){show(aboutView);return}
if(Y<reviewSettle){show(blend(aboutView,background,fraction(Y,reviewIn,reviewSettle)));return}
if(Y<certIn){show(background);return}
if(Y<certSettle){show(blend(background,certView,fraction(Y,certIn,certSettle)));return}
if(Y<journalIn){show(certView);return}
if(Y<journalSettle){show(blend(certView,journalView,fraction(Y,journalIn,journalSettle)));return}
if(Y<footIn){show(journalView);return}
if(Y<footSettle){show(blend(journalView,footerView,fraction(Y,footIn,footSettle)));return}
show(footerView);
}
function request(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
addEventListener('scroll',request,{passive:true});addEventListener('resize',request);reduce.addEventListener?.('change',request);
function dismissTeam(){if(teamDismissAt===null){teamDismissAt=performance.now();request()}}
const doctorRail=document.getElementById('doctors');doctorRail?.addEventListener('pointerdown',dismissTeam,{passive:true});
for(const b of document.querySelectorAll('[data-rail]'))b.addEventListener('click',()=>{if(b.dataset.rail==='doctors')dismissTeam();const r=document.getElementById(b.dataset.rail);r?.scrollBy({left:r.clientWidth*.85*Number(b.dataset.dir),behavior:reduce.matches?'auto':'smooth'});});
if(!reduce.matches&&'IntersectionObserver'in window){document.documentElement.classList.add('js-reveal');const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');io.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(e=>io.observe(e));}
document.querySelectorAll('.site-menu a').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('.site-menu a').forEach(b=>b.removeAttribute('aria-current'));a.setAttribute('aria-current','location')}));
update();
})();
