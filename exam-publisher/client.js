(() => {
  'use strict';
  const cfg=window.WEBMRBINH_PUBLISHER||{};
  const idPattern=/^pub-[a-z0-9][a-z0-9_-]{0,63}$/;
  function endpoint(v) {
    try {
      const u=new URL(v,window.location.href);
      if(u.protocol==='https:'&&u.hostname==='script.google.com'&&/^\/macros\/s\/[\w-]+\/exec$/.test(u.pathname)&&!u.search&&!u.hash&&!u.username&&!u.password)return u.href;
      // Explicit loopback only for the offline test harness; never allowed on a deployed website.
      if(['127.0.0.1','localhost'].includes(location.hostname)&&u.origin===location.origin&&u.pathname==='/__publisher_test__/api')return u.href;
    } catch(_){}
    return '';
  }
  const publicUrl=endpoint(cfg.publicUrl),adminUrl=endpoint(cfg.adminUrl);
  async function call(op,id){
    if(!publicUrl)throw Error('Kho đề công bố chưa được kết nối.');
    const u=new URL(publicUrl);u.searchParams.set('op',op);if(id)u.searchParams.set('id',id);
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),9500);
    try{
      const r=await fetch(u,{credentials:'omit',cache:'no-store',redirect:'follow',signal:controller.signal});
      if(!r.ok)throw Error('Kho đề chưa phản hồi.');
      const data=await r.json();
      if(!data.ok||data.version!==1)throw Error(data.error==='not_found'?'Đề không tồn tại hoặc đã gỡ.':'Kho đề chưa sẵn sàng.');
      return data;
    }finally{clearTimeout(timer);}
  }
  const allowed=new Set('br p div span b strong i em u sub sup ul ol li table thead tbody tr td th'.split(' '));
  function rich(s){
    // Rebuild a restricted fragment; never pass through attributes or active nodes from the catalog.
    const t=document.createElement('template');t.innerHTML=String(s??'');
    const out=document.createElement('div');
    const copy=(source,target)=>{
      for(const n of source.childNodes){
        if(n.nodeType===3){target.append(document.createTextNode(n.nodeValue));continue;}
        if(n.nodeType!==1)continue;
        const name=n.localName;
        if(name==='img'){
          const src=n.getAttribute('src')||'';
          if(!/^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+=*$/.test(src)||src.length>470000)continue;
          const im=document.createElement('img');im.src=src;im.alt='Hình minh họa';im.loading='lazy';im.style.maxWidth='100%';im.style.height='auto';target.append(im);
        } else if(allowed.has(name)&&n.namespaceURI==='http://www.w3.org/1999/xhtml'){
          const child=document.createElement(name);copy(n,child);target.append(child);
        }
      }
    };
    copy(t.content,out);
    return out.innerHTML;
  }
  async function list(){
    const d=await call('list');
    if(!Array.isArray(d.exams)||d.exams.length>300)throw Error('Danh mục không hợp lệ.');
    return d.exams.filter(x=>x&&idPattern.test(x.id)&&typeof x.title==='string'&&typeof x.group==='string'&&Number.isInteger(x.count)&&x.count>0&&x.count<=100);
  }
  async function exam(id){
    if(!idPattern.test(id))throw Error('Mã đề công bố không hợp lệ.');
    const d=await call('exam',id), e=d.exam;
    if(!e||e.id!==id||e.schemaVersion!==1||!Array.isArray(e.questions)||!e.questions.length||e.questions.length>100)throw Error('Tệp đề không hợp lệ.');
    const ids=new Set();
    const questions=e.questions.map(q=>{
      if(!q||typeof q.id!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(q.id)||ids.has(q.id)||typeof q.content!=='string'||!Number.isFinite(q.points)||q.points<=0)throw Error('Câu hỏi không hợp lệ.');
      ids.add(q.id);
      const a={id:q.id,type:q.type,content:rich(q.content),explanation:rich(q.explanation),points:q.points,level:['nb','th','vd','vdc'].includes(q.level)?q.level:'nb'};
      if(q.type==='single'&&Array.isArray(q.options)&&q.options.length===4&&q.options.every((o,i)=>o&&o.key==='ABCD'[i])&&typeof q.answer==='string'&&/^[A-D]$/.test(q.answer)){
        a.options=q.options.map(o=>({key:o.key,content:rich(o.content)}));a.answer=q.answer;
      }else if(q.type==='true_false'&&Array.isArray(q.statements)&&q.statements.length===4&&q.statements.every((o,i)=>o&&o.key==='abcd'[i]&&typeof o.answer==='boolean')){
        a.statements=q.statements.map(o=>({key:o.key,content:rich(o.content),answer:o.answer}));
      }else if(q.type==='short_answer'&&typeof q.answer==='string'&&q.answer.trim()){
        a.answer=q.answer;if(q.inputMode==='numeric')a.inputMode='numeric';a.acceptableAnswers=Array.isArray(q.acceptableAnswers)?q.acceptableAnswers.filter(s=>typeof s==='string'):[];
      }else{throw Error('Loại câu hoặc đáp án không hợp lệ.');}
      return a;
    });
    return {id,title:String(e.title||id),description:String(e.description||''),subject:String(e.subject||'Toán'),grade:e.grade,duration:e.duration,questions};
  }
  const tfRatio=[0,.1,.25,.5,1];
  const sa=s=>{let t=String(s??'').trim().toLowerCase().replace(/\s+/g,'');return t.includes(',')&&!t.includes('.')?t.replace(',','.'):t;};
  function score(q,input){
    if(q.type==='true_false'){
      const n=q.statements.filter(s=>input?.[s.key]===s.answer).length;
      return {ok:n===4,earned:q.points*tfRatio[n]};
    }
    const ok=q.type==='single' ? input===q.answer : !!sa(input)&&[q.answer,...(q.acceptableAnswers||[])].some(s=>sa(s)===sa(input));
    return {ok,earned:ok?q.points:0};
  }
  window.WebMrBinhPublished=Object.freeze({publicUrl,adminUrl,idPattern,list,exam,score});
})();
