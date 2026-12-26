import {sections,loadCatalog,loadTopic,quizUrl,resolveImage} from './core/toan-chuyen-de.mjs?v=20261226-nh1';

const $=id=>document.getElementById(id), grades=$('grades'), status=$('status'), topics=$('topics'), reader=$('reader'), search=$('search');
const el=(tag,content,cls)=>{const e=document.createElement(tag);if(content!==undefined)e.textContent=content;if(cls)e.className=cls;return e;};
const toggleScreen=async()=>{
  try{
    if(document.fullscreenElement===reader)await document.exitFullscreen();
    else await reader.requestFullscreen();
  }catch{ /* Enlarged presentation remains available without fullscreen. */ }
};
const stopSlides=()=>{
  if(document.fullscreenElement===reader)document.exitFullscreen().catch(()=>{});
  state.slide=null;renderReader(true);
};
const btn=(label,fn,cls)=>{const b=el('button',label,cls);b.type='button';b.addEventListener('click',fn);return b;};
const link=(label,href,cls)=>{const a=el('a',label,cls);a.href=href;return a;};
const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d');
const state={grade:null,catalog:[],active:null,key:'ly-thuyet',slide:null,epoch:0};
const query=()=>new URLSearchParams(location.search);
const validGrade=x=>/^[6-9]$|^1[0-2]$/.test(x||'')?Number(x):null;
const sectionKnown=s=>sections.some(([k])=>k===s);
function urlState(method,id,key){
  const u=new URL(location.href);
  for(const [k,v] of [['lop',state.grade],['chuyen-de',id],['muc',key]])if(v)u.searchParams.set(k,v);else u.searchParams.delete(k);
  history[method]({},'',u);
}
function math(target){
  if(window.MathJax?.typesetPromise)window.MathJax.typesetPromise([target]).catch(e=>console.warn('Không thể hiển thị công thức:',e.message));
}
function clearReader(){
  state.epoch++;state.active=null;state.slide=null;reader.hidden=true;
  window.MathJax?.typesetClear?.([reader]);reader.replaceChildren();
}
function renderGrades(){
  grades.replaceChildren();
  for(let n=6;n<=12;n++){
    const b=btn('Lớp '+n,()=>selectGrade(n,true));b.setAttribute('aria-pressed',String(n===state.grade));grades.append(b);
  }
}
function selectGrade(n,push){
  state.grade=n;search.value='';search.disabled=!n;
  clearReader();renderGrades();renderTopics();if(push)urlState('pushState');
}
function renderTopics(){
  topics.replaceChildren();
  if(state.grade===null){status.textContent='Chọn một khối từ lớp 6 đến lớp 12 để xem chuyên đề.';return;}
  const inGrade=state.catalog.filter(t=>t.grade===state.grade);
  const filtered=inGrade.filter(t=>fold(t.title+' '+t.description).includes(fold(search.value.trim())));
  status.textContent=!inGrade.length?'Lớp '+state.grade+' chưa có chuyên đề công bố.':!filtered.length?'Không tìm thấy chuyên đề phù hợp.':'Lớp '+state.grade+' · '+filtered.length+' chuyên đề';
  for(const t of filtered){
    const b=btn(t.title,()=>selectTopic(t,'ly-thuyet',true,true),'topic');
    b.setAttribute('aria-pressed',String(t.id===state.active?.id));
    if(t.description)b.append(el('small',t.description));topics.append(b);
  }
}
async function selectTopic(entry,key,push,focus){
  clearReader();const check=state.epoch;
  reader.hidden=false;reader.append(el('p','Đang tải chuyên đề…','status'));
  if(push)urlState('pushState',entry.id,key);
  try{
    const topic=await loadTopic(entry);if(check!==state.epoch)return;
    state.active=topic;state.key=key;renderTopics();renderReader(focus);
  }catch{
    if(check!==state.epoch)return;
    reader.replaceChildren(el('p','Chưa tải được chuyên đề. Vui lòng thử lại.','status'),btn('Thử lại',()=>selectTopic(entry,key,false,focus),'btn'));
  }
}
function appendItem(parent,x,key,i){
  const a=el('article',undefined,'item');
  a.append(el('h3',x.title||(key==='ly-thuyet'?'Nội dung ':'Bài ')+(i+1)),el('div',x.content,'tex'));
  if(x.image){const im=el('img');im.src=resolveImage(x.image);im.alt=x.imageAlt;im.loading='lazy';a.append(im);}
  const choices=key==='trac-nghiem'?x.options:key==='dung-sai'?x.statements:null;
  if(choices){const list=el('ul');for(const c of choices)list.append(el('li',c.key+'. '+c.content,'tex'));a.append(list);}
  let answer=key==='dung-sai'?x.statements.map(s=>s.key+') '+(s.answer?'Đúng':'Sai')).join(' · '):x.answer;
  if(answer||x.solution){
    const d=el('details');d.append(el('summary',answer?'Đáp án và lời giải':'Xem lời giải'));
    if(answer)d.append(el('p','Đáp án: '+answer,'tex'));
    if(x.solution)d.append(el('div',x.solution,'tex'));
    d.addEventListener('toggle',()=>{if(d.open)math(d);});a.append(d);
  }
  parent.append(a);
}
function renderReader(focus){
  window.MathJax?.typesetClear?.([reader]);reader.replaceChildren();
  const {active,key,slide}=state, arr=active.sections[key], label=sections.find(x=>x[0]===key)[1];
  reader.classList.toggle('presenting',slide!==null);
  const head=el('div',undefined,'bar'), heading=el('h2',active.title);
  heading.tabIndex=-1;head.append(heading);reader.append(head);
  const tabs=el('div',undefined,'tabs');tabs.setAttribute('aria-label','Nội dung chuyên đề');
  for(const [k,l] of sections){
    const b=btn(l+' ('+active.sections[k].length+')',()=>{
      state.key=k;state.slide=null;urlState('pushState',active.id,k);renderReader(false);
      reader.querySelector('[aria-pressed=true]')?.focus();
    },'tab');
    b.setAttribute('aria-pressed',String(k===key));tabs.append(b);
  }
  reader.append(tabs);
  if(!arr.length)reader.append(el('p','Mục '+label+' đang được bổ sung.','status'));
  else if(slide===null){
    if(key==='ly-thuyet'||key==='tu-luan')head.append(btn('Trình chiếu',()=>{state.slide=0;renderReader(true);},'btn primary'));
    else head.append(link('Mở QuizSlide',quizUrl(active.id,key),'btn primary'));
    arr.forEach((x,i)=>appendItem(reader,x,key,i));
  }else{
    const ctl=el('div',undefined,'lesson-controls');
    const prev=btn('‹ Trước',()=>step(-1)), next=btn('Tiếp ›',()=>step(1));
    prev.disabled=slide===0;next.disabled=slide===arr.length-1;
    ctl.append(prev,el('strong',(slide+1)+' / '+arr.length),next,...(reader.requestFullscreen?[btn('Toàn màn hình',toggleScreen)]:[]),btn('Thoát trình chiếu',stopSlides));
    reader.append(ctl);appendItem(reader,arr[slide],key,slide);
  }
  if(slide===null)reader.append(el('p','Nguồn: '+active.source.credit,'foot'));
  math(reader);if(focus)heading.focus();
}
function step(by){
  const n=state.slide+by;
  if(n>=0&&n<state.active.sections[state.key].length){state.slide=n;renderReader(true);}
}
document.addEventListener('keydown',e=>{
  if(state.slide===null||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}
  if(e.key==='Escape')stopSlides();
});
search.addEventListener('input',renderTopics);
function fromUrl(){
  const q=query(), grade=validGrade(q.get('lop')), id=q.get('chuyen-de'), section=q.get('muc');
  selectGrade(grade,false);
  if(!id)return;
  const t=state.catalog.find(x=>x.id===id&&x.grade===grade);
  if(t)selectTopic(t,sectionKnown(section)?section:'ly-thuyet',false,false);
  else status.textContent+=' Liên kết chuyên đề không còn khả dụng.';
}
async function start(){
  status.textContent='Đang tải danh mục…';
  try{state.catalog=await loadCatalog();fromUrl();}
  catch{status.replaceChildren(document.createTextNode('Chưa tải được danh mục. '),btn('Thử lại',start,'btn'));}
}
window.addEventListener('popstate',fromUrl);
start();
