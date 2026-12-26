export const sections = Object.freeze([
  ['ly-thuyet','Lý thuyết'], ['tu-luan','Bài tự luận'], ['trac-nghiem','Trắc nghiệm'],
  ['dung-sai','Đúng / Sai'], ['tra-loi-ngan','Trả lời ngắn']
]);
const types = {'trac-nghiem':'single','dung-sai':'true_false','tra-loi-ngan':'short_answer'};
const slug=/^[a-z0-9]{1,48}(?:-[a-z0-9]{1,48}){0,8}$/;
const imageRx=/^img\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp)$/i;
const root=new URL('../../data/toan-chuyen-de/',import.meta.url);
// One revision per page load avoids stale directory/quiz data immediately after deployment.
const dataRevision=String(Date.now());
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const txt=(x,n=20000)=>typeof x==='string'&&x.trim().length>0&&x.length<=n;
const keyMatch=(xs,count,keyRx)=>Array.isArray(xs)&&xs.length===count&&new Set(xs.map(x=>x?.key)).size===count&&xs.every(x=>obj(x)&&keyRx.test(x.key||'')&&txt(x.content));
const err=s=>{throw new Error(s)};
const idOk=x=>typeof x==='string'&&x.length<=64&&slug.test(x);
export function parseCatalog(raw){
  if(!obj(raw)||raw.schemaVersion!==1||!Array.isArray(raw.topics))err('Danh mục sai cấu trúc.');
  const seen=new Set();
  return raw.topics.map(x=>{
    if(!obj(x)||!idOk(x.id)||seen.has(x.id)||!Number.isInteger(x.grade)||x.grade<6||x.grade>12||!txt(x.title,140)||!(x.description===undefined||typeof x.description==='string'&&x.description.length<=280))err('Có chuyên đề trong danh mục sai cấu trúc hoặc trùng mã.');
    seen.add(x.id);
    return {id:x.id,grade:x.grade,title:x.title,description:x.description||''};
  });
}
export function parseTopic(raw,entry){
  if(!obj(raw)||raw.schemaVersion!==1||raw.id!==entry.id||raw.grade!==entry.grade||!obj(raw.sections)||!obj(raw.source)||!txt(raw.source.credit,280)||!['original','licensed','permission'].includes(raw.source.rights))err('Chuyên đề sai thông tin hoặc thiếu xác nhận quyền sử dụng.');
  const ids=new Set();const out={};
  for(const [key] of sections){
    const list=raw.sections[key];
    if(!Array.isArray(list)||list.length>300)err('Mục '+key+' không hợp lệ.');
    out[key]=list.map(x=>{
      if(!obj(x)||!idOk(x.id)||ids.has(x.id)||!txt(x.content)||!(x.title===undefined||txt(x.title,140))||!(x.solution===undefined||txt(x.solution))||
        !(x.image===undefined||typeof x.image==='string'&&imageRx.test(x.image)&&txt(x.imageAlt,150)))err('Có mục thiếu nội dung, trùng mã hoặc hình không hợp lệ: '+key+'.');
      ids.add(x.id);
      if(key==='trac-nghiem'&&(!keyMatch(x.options,4,/^[A-D]$/)||!x.options.some(o=>o.key===x.answer)))err('Cần 4 lựa chọn A–D và đáp án đúng hợp lệ.');
      if(key==='dung-sai'&&(!keyMatch(x.statements,4,/^[a-d]$/)||!x.statements.every(o=>typeof o.answer==='boolean')))err('Cần 4 ý a–d với đáp án true/false.');
      if(key==='tra-loi-ngan'&&(!txt(x.answer,180)|| !(x.acceptableAnswers===undefined||Array.isArray(x.acceptableAnswers)&&x.acceptableAnswers.length<=20&&x.acceptableAnswers.every(a=>txt(a,180)))))err('Đáp án trả lời ngắn không hợp lệ.');
      return x;
    });
  }
  if(!Object.values(out).some(x=>x.length))err('Chuyên đề chưa có nội dung để công bố.');
  return {...entry,source:raw.source,sections:out};
}
async function request(name){
  const url=new URL(name,root);
  url.searchParams.set('v',dataRevision);
  const response=await fetch(url,{cache:'no-store',credentials:'same-origin'});
  if(!response.ok)err('Không tải được dữ liệu.');
  return response.json();
}
export async function loadCatalog(){return parseCatalog(await request('catalog.json'));}
export async function loadTopic(entry){
  if(!idOk(entry?.id))err('Mã chuyên đề không hợp lệ.');
  return parseTopic(await request(entry.id+'.json'),entry);
}
export const quizUrl=(id,key)=>'quiz-slide/slide.html?examId='+encodeURIComponent('chuyende-'+id+'--'+key);
export const resolveImage=path=>new URL(path,root).href;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const escLines=s=>escape(s).replace(/\r?\n/g,'<br>');
export const quizKey=id=>{
  const m=/^chuyende-([a-z0-9-]+)--(trac-nghiem|dung-sai|tra-loi-ngan)$/.exec(id);
  return m&&idOk(m[1])?{topicId:m[1],section:m[2]}:null;
};
export function makeQuiz(topic,key){
  if(!Object.hasOwn(types,key)||!topic.sections[key]?.length)err('Mục này chưa có câu luyện tập.');
  return {
    id:'chuyende-'+topic.id+'--'+key, title:topic.title+' · '+sections.find(x=>x[0]===key)[1], subject:'Toán',grade:topic.grade,
    questions:topic.sections[key].map(x=>{
      const base={id:x.id,type:types[key],content:escLines(x.content)+(x.image?'<br><img src="'+escape(resolveImage(x.image))+'" alt="'+escape(x.imageAlt)+'" style="max-width:100%;max-height:55vh;object-fit:contain">':''),explanation:escLines(x.solution||''),presentation:x.presentation};
      if(key==='trac-nghiem')return {...base,options:x.options.map(o=>({key:o.key,content:escLines(o.content)})),answer:x.answer};
      if(key==='dung-sai')return {...base,statements:x.statements.map(o=>({key:o.key,content:escLines(o.content),answer:o.answer}))};
      return {...base,answer:x.answer,acceptableAnswers:x.acceptableAnswers||[]};
    })
  };
}
export async function loadTopicQuiz(id){
  const k=quizKey(id);
  if(!k)err('Mã bài luyện chuyên đề không hợp lệ.');
  const entry=(await loadCatalog()).find(t=>t.id===k.topicId);
  if(!entry)err('Chuyên đề chưa công bố hoặc không tồn tại.');
  return makeQuiz(await loadTopic(entry),k.section);
}

