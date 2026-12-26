import test from 'node:test';
import assert from 'node:assert/strict';
import {DataLoader} from '../quiz-slide/js/data-loader.js';
import {SlideEngine} from '../quiz-slide/js/slide-engine.js';
import {makeQuiz,parseTopic} from '../js/core/toan-chuyen-de.mjs';
import {readFileSync} from 'node:fs';
const teaching={summary:'Tóm tắt $x^2$',keyIdea:'Lập hàm mục tiêu',steps:['Xác định miền giá trị','Khảo sát hàm'],conclusion:'Kết luận'};
const raw={id:'sample',title:'Fixture',questions:[
 {id:'q1',type:'single',content:'Câu hỏi $x$',options:['Một','Hai','Ba','Bốn'],answer:'B',explanation:'Lời giải đủ',presentation:teaching,points:.25},
 {id:'q2',type:'true_false',content:'Đề thử',statements:['a','b','c','d'].map((key,i)=>({key,content:key,answer:i%2===0})),points:1},
 {id:'q3',type:'short_answer',content:'Tính $x$',answer:'2,5',points:.5}
]};
test('metadata trình chiếu thêm mà không đổi nội dung, đáp án, điểm',()=>{
 const q=DataLoader._normalizeExam(raw,'sample').questions;
 assert.deepEqual(q[0].presentation,teaching);
 assert.equal(q[0].content,raw.questions[0].content);assert.equal(q[0].explanation,'Lời giải đủ');
 assert.equal(q[0].answer,'B');assert.equal(q[0].points,.25);
 assert.deepEqual(q[1].statements.map(x=>x.answer),[true,false,true,false]);
 assert.equal(q[2].answer,'2,5');
 assert.deepEqual(q[1].presentation,{});
});
test('trường mới sai kiểu không làm hỏng đề cũ',()=>{
 const input=structuredClone(raw);
 input.questions[0].presentation={summary:42,keyIdea:null,steps:['bước 1',7,''],conclusion:{}};
 assert.deepEqual(DataLoader._normalizeExam(input,'sample').questions[0].presentation,{summary:'',keyIdea:'',steps:['bước 1'],conclusion:''});
});
test('chọn, đúng sai, trả lời ngắn, giữ điểm khi chuyển lời giải',()=>{
 const engine=Object.create(SlideEngine.prototype);
 Object.assign(engine,{questions:DataLoader._normalizeExam(raw,'sample').questions,exam:raw,answers:new Map(),context:{},startedAt:Date.now(),currentIndex:0,solutionVisible:false,slideEls:[],_refreshSlideUI:()=>{},_updateProgress:()=>{},_emitState:()=>{}});
 engine.choose('q1','B');
 engine.chooseTF('q2','a',true);engine.chooseTF('q2','b',false);engine.chooseTF('q2','c',true);engine.chooseTF('q2','d',false);
 engine.setShortAnswer('q3','2.5');
 assert.equal(engine.getResult().score,1.75);
 engine.toggleSolution();assert.equal(engine.solutionVisible,true);
 engine.next();assert.equal(engine.solutionVisible,false);
 assert.equal(engine.getResult().score,1.75);
});
test('96 câu ôn tập thật ba khối đi qua adapter không mất nội dung',()=>{
 let n=0;
 for(const id of ['lop10-on-hki-2026-2027','lop11-on-hki-2026-2027','lop12-on-hki-ham-so-va-oxyz']){
  const source=JSON.parse(readFileSync(new URL('../data/toan-chuyen-de/'+id+'.json',import.meta.url),'utf8'));
  const topic=parseTopic(source,{id,title:source.title||id,grade:source.grade});
  for(const section of ['trac-nghiem','dung-sai','tra-loi-ngan']){
   const exam=DataLoader._normalizeExam(makeQuiz(topic,section),'sample');
   assert.equal(exam.questions.length,source.sections[section].length);
   for(let i=0;i<exam.questions.length;i++){let q=exam.questions[i],old=source.sections[section][i];assert.equal(q.id,old.id);assert.ok(q.content);assert.ok(q.explanation);if(old.image)assert.ok(q.content.includes(old.image));if(section==='dung-sai')assert.deepEqual(q.statements.map(s=>s.answer),old.statements.map(s=>s.answer));else assert.equal(q.answer,old.answer);n++}
  }
 }
 assert.equal(n,96);
});
