(()=>{'use strict';
const tabs=[...document.querySelectorAll('.service-tabs button')], cards=[...document.querySelectorAll('.service-card')], feedback=document.querySelector('#service-feedback');
function filter(category){
 tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===category)));
 cards.forEach(e=>e.hidden=category==='Все направления'?e.dataset.default!=='true':category==='Все цены'?false:e.dataset.category!==category);
 if(feedback)feedback.textContent='Показано услуг: '+cards.filter(e=>!e.hidden).length+' из '+cards.length;
}
tabs.forEach(b=>b.addEventListener('click',()=>filter(b.dataset.filter)));
document.querySelectorAll('[data-route]').forEach(a=>a.addEventListener('click',()=>filter(a.dataset.route)));
document.querySelectorAll('.service-cta').forEach(b=>b.addEventListener('click',()=>{if(feedback)feedback.textContent='Выбрана услуга: '+b.dataset.name+'. Уточните запись по контактам клиники.';location.hash='contacts'}));
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('[data-rail]').forEach(b=>b.addEventListener('click',()=>{const r=document.getElementById(b.dataset.rail);r?.scrollBy({left:r.clientWidth*.8*Number(b.dataset.dir),behavior:reduced()?'auto':'smooth'})}));
const toggle=document.querySelector('.team-toggle'),rail=document.getElementById('doctors');
toggle?.addEventListener('click',()=>{const expanded=rail.classList.toggle('expanded');toggle.setAttribute('aria-expanded',String(expanded));toggle.textContent=expanded?'Свернуть команду':'Показать всех 29';if(!expanded)rail.scrollLeft=0;});
filter('Все направления');
})();
