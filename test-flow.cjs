const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8'),code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class E{constructor(tag='div'){this.tag=tag;this.children=[];this.handlers={};this.style={};this.attrs={};this.value='';this.checked=false;this.disabled=false;this._text='';this.className=''}
set textContent(v){this._text=String(v)} get textContent(){return this._text} append(...nodes){this.children.push(...nodes)} replaceChildren(...nodes){this.children=nodes} setAttribute(k,v){this.attrs[k]=v} addEventListener(k,f){this.handlers[k]=f} focus(){} showModal(){} close(){} click(){this.handlers.click?.({target:this})}}
const ids=['projects','new-project','export','import','import-file','project-name','subtitle','percent','counter','fill','nav','detail','project-dialog','project-form','new-name','new-client','cancel-new'];
const root=new Map(ids.map(i=>[i,Object.assign(new E(),{id:i})]));const bar=new E();let saved={};
function find(e,id){if(e.id===id)return e;for(const c of e.children){if(c instanceof E){const r=find(c,id);if(r)return r}}}
const document={createElement:t=>new E(t),getElementById:id=>{if(root.has(id))return root.get(id);for(const r of root.values()){const q=find(r,id);if(q)return q}return null},querySelector:()=>bar};
function load(){const context={document,localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v},crypto:{randomUUID:()=>String(Math.random())},console,Date,JSON,Math,URL,Blob,setTimeout,confirm:()=>true,alert:()=>{}};vm.createContext(context);vm.runInContext(code,context);return context}
let c=load(), run=s=>vm.runInContext(s,c), state=()=>JSON.parse(saved['kontur.personal-flow.v1']), $=id=>document.getElementById(id);
assert.equal($('percent').textContent,'0%');assert.equal($('accept').disabled,true);assert.equal(root.get('nav').children[2].disabled,true);
run("project().stages[0].note='Уточнить';render()");$('return').click();assert.equal(state().projects[0].stages[0].status,'returned');
for(let i=0;i<13;i++){
 run("const dynamic"+i+"=project().stages[selected];dynamic"+i+".checks.fill(true);dynamic"+i+".evidence='Результат';render()");
 if(i===4){assert.equal($('accept').disabled,true);run("project().stages[selected].a='А';project().stages[selected].b='Б';project().stages[selected].choice='b';render()")}
 if(i===5){assert.equal($('accept').disabled,true);run("project().stages[selected].stack='Стек';render()")}
 assert.equal($('accept').disabled,false,'stage '+i);$('accept').click();assert.equal(state().projects[0].stages[i].status,'accepted');
}
assert.equal($('percent').textContent,'100%');c=load();assert.equal($('percent').textContent,'100%');
run("const p2=newProject('Другой проект');db.projects.push(p2);db.active=p2.id;selected=0;save();render()");assert.equal($('percent').textContent,'0%');assert.equal($('project-name').textContent,'Другой проект');assert.equal(state().projects.length,2);
assert.equal(run("valid(project())"),true);assert.equal(run("valid({})"),false);
assert(!/<(?:script|link|img)[^>]+(?:src|href)=["']https?:/i.test(html));
console.log('PASS: 13 stage gates; design comparison, stack, rejection, state persistence, second project, import validation, no external scripts/assets');
