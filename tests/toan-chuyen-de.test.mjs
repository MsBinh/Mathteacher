import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCatalog,parseTopic,makeQuiz,quizKey,quizUrl,loadTopicQuiz} from '../js/core/toan-chuyen-de.mjs';
const entry={id:'fixture-ky-thuat',grade:11,title:'Mẫu kỹ thuật'};
const item=(id,additional={})=>({id,content:'Nội dung thử $x$ <b>văn bản</b>',...additional});
const raw={schemaVersion:1,id:entry.id,grade:11,source:{rights:'original',credit:'Fixture kiểm thử'},sections:{
  'ly-thuyet':[item('lt-1')],'tu-luan':[item('tl-1',{solution:'Thử hiển thị lời giải'})],
  'trac-nghiem':[item('tn-1',{options:['A','B','C','D'].map(key=>({key,content:'Nội dung '+key})),answer:'B'})],
  'dung-sai':[item('ds-1',{statements:['a','b','c','d'].map((key,i)=>({key,content:'Nội dung '+key,answer:i%2===0}))})],
  'tra-loi-ngan':[item('tln-1',{answer:'0',acceptableAnswers:['0,0']})]
}};
const mutate=f=>{const x=structuredClone(raw);f(x);return x;};
test('danh mục rỗng và khối 6–12 hợp lệ',()=>{
 assert.deepEqual(parseCatalog({schemaVersion:1,topics:[]}),[]);
 const topics=Array.from({length:7},(_,i)=>({...entry,id:'lop-'+(i+6),grade:i+6}));
 assert.deepEqual(parseCatalog({schemaVersion:1,topics}).map(t=>t.grade),[6,7,8,9,10,11,12]);
 assert.throws(()=>parseCatalog({schemaVersion:1,topics:[entry,entry]}));
 assert.throws(()=>parseCatalog({schemaVersion:1,topics:[{...entry,grade:13}]}));
});
test('bảo toàn 5 phần; cho phép phần đang bổ sung',()=>{
 const topic=parseTopic(raw,entry);assert.equal(Object.keys(topic.sections).length,5);
 assert.equal(parseTopic(mutate(x=>x.sections['tu-luan']=[]),entry).sections['tu-luan'].length,0);
 assert.throws(()=>parseTopic(mutate(x=>x.source.rights='unknown'),entry));
 assert.throws(()=>parseTopic(mutate(x=>x.sections['ly-thuyet'][0].id='tl-1'),entry));
});
test('ngăn đường dẫn PDF, ngoài thư mục, hoặc ảnh không mô tả',()=>{
 for (const image of ['img/x.pdf','img/../x.png','https://invalid.example/image.png'])
   assert.throws(()=>parseTopic(mutate(x=>Object.assign(x.sections['ly-thuyet'][0],{image,imageAlt:'Ảnh thử'})),entry));
 assert.throws(()=>parseTopic(mutate(x=>x.sections['ly-thuyet'][0].image='img/a.png'),entry));
 assert.ok(parseTopic(mutate(x=>Object.assign(x.sections['ly-thuyet'][0],{image:'img/fixture/a.png',imageAlt:'Hình thử'})),entry));
});
test('QuizSlide giữ TeX, ba dạng đáp án và thoát mã HTML',()=>{
 const t=parseTopic(raw,entry);
 const tn=makeQuiz(t,'trac-nghiem').questions[0];assert.equal(tn.type,'single');assert.equal(tn.answer,'B');assert.match(tn.content,/\$x\$ &lt;b&gt;/);
 const ds=makeQuiz(t,'dung-sai').questions[0];assert.deepEqual(ds.statements.map(x=>x.answer),[true,false,true,false]);
 const tl=makeQuiz(t,'tra-loi-ngan').questions[0];assert.equal(tl.answer,'0');assert.deepEqual(tl.acceptableAnswers,['0,0']);
 assert.throws(()=>makeQuiz(t,'tu-luan'));
});
test('không đoán đáp án lỗi và không đọc chuyên đề chưa công bố',async()=>{
 assert.throws(()=>parseTopic(mutate(x=>x.sections['trac-nghiem'][0].answer='E'),entry));
 assert.throws(()=>parseTopic(mutate(x=>x.sections['dung-sai'][0].statements[0].answer='yes'),entry));
 const u=new URL(quizUrl(entry.id,'trac-nghiem'),'https://example.invalid');
 assert.deepEqual(quizKey(u.searchParams.get('examId')),{topicId:entry.id,section:'trac-nghiem'});
 assert.equal(quizKey('chuyende-../x--trac-nghiem'),null);
 const original=globalThis.fetch;
 globalThis.fetch=async()=>({ok:true,json:async()=>({schemaVersion:1,topics:[]})});
 try{await assert.rejects(loadTopicQuiz('chuyende-fixture-ky-thuat--trac-nghiem'),/chưa công bố/);}finally{globalThis.fetch=original;}
});
