import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {DataLoader} from '../quiz-slide/js/data-loader.js';
import {SlideEngine} from '../quiz-slide/js/slide-engine.js';
const root = new URL('../',import.meta.url);
const read = p=>readFileSync(new URL(p,root),'utf8');
const catalog=JSON.parse(read('JSONDL/matrix_exams.json'));
const entry=catalog.exams.find(e=>e.id==='VL1204_HKI2026_TOAN12');
const data=JSON.parse(read('JSONDL/'+entry.file));
test('approved entry, 22 questions, 34 slots, 17 existing diagrams, no leaked solution figure',()=>{
 assert.equal(data.questions.length,22);
 assert.deepEqual(data.questions.reduce((m,q)=>(m[q.type]=(m[q.type]||0)+1,m),{}),{multiple_choice:12,true_false:4,short_answer:6});
 assert.equal(data.questions.reduce((n,q)=>n+(q.statements?.length||1),0),34);
 assert.equal(new Set(data.questions.map(q=>q.id)).size,22);
 assert.equal(data.questions.reduce((n,q)=>n+q.points,0),10);
 assert.equal(catalog.exams.filter(e=>e.id===entry.id).length,1);
 let stemImages=0,solutionImages=0;
 for (const q of data.questions) {
  assert.ok(q.text&&q.solution&&q.presentation.keyIdea&&q.presentation.steps.length);
  if(q.image){stemImages++;assert.ok(existsSync(new URL('JSONDL/'+q.image,root)));assert.ok(!q.image.includes('bbt-'));assert.deepEqual(Buffer.from(q.imageData.split(',')[1],'base64'),readFileSync(new URL('JSONDL/'+q.image,root)))}
  for(const m of q.solution.matchAll(/src="(data:image\/png;base64,[^"]+)" data-source="([^"]+)"/g)){solutionImages++;assert.deepEqual(Buffer.from(m[1].split(',')[1],'base64'),readFileSync(new URL(m[2].slice(1),root)))}
 }
 assert.equal(stemImages,9);assert.equal(solutionImages,8);
 assert.match(data.questions[21].text,/mã 1202/);
 assert.equal(data.questions[21].correct,'40');
 assert.deepEqual(data.questions.slice(0,12).map(q=>q.correct),['A','C','D','C','D','D','A','B','A','B','B','C']);
 assert.deepEqual(data.questions.slice(12,16).map(q=>q.statements.map(s=>s.answer)),[[true,false,true,false],[true,true,false,false],[true,true,false,true],[true,true,false,false]]);
 assert.deepEqual(data.questions.slice(16).map(q=>q.correct),['-0.2','14','12','-4','4.95','40']);
});
test('actual bank adapter loads exam and sends QuizSlide with full scoring',()=>{
 const script=read('nganhangde12.html').split('<script>').at(-1).split('</script>')[0];
 const store=new Map(); const elements=new Map(); let selections=new Map(); const classes={add(){},remove(){}};
 const doc={baseURI:'https://nguyenthanhbinhedu.online/nganhangde12.html',addEventListener(){},body:{classList:classes},getElementById(id){if(!elements.has(id))elements.set(id,{classList:classes,textContent:'',value:''});return elements.get(id)},querySelector(sel){return selections.get(sel)||null}};
 const win={NtbExam12A1:{approved:()=>false},location:{}};
 const context=vm.createContext({document:doc,window:win,URL,URLSearchParams,localStorage:{setItem:(k,v)=>store.set(k,v)},console,CSS:{escape:x=>x},setTimeout:()=>0,clearTimeout(){},data,entry});
 vm.runInContext(script,context);
 assert.equal(vm.runInContext('isApprovedBankExam(entry)',context),true);
 assert.equal(vm.runInContext('isApprovedBankExam({...entry,version:"1"})',context),false);
 vm.runInContext('currentExam=entry;currentExamURL=resolveBankFile(entry.file);currentQuestions=normalizeQuestions(data);sendToQuizSlide()',context);
 const raw=JSON.parse(store.get('quizslide_custom_exam'));
 const exam=DataLoader._normalizeExam(raw,raw.id);
 assert.equal(exam.questions.length,22); assert.equal(exam.maxScore,10);
 assert.equal(exam.questions.reduce((n,q)=>n+(q.statements?.length||1),0),34);
 assert.ok(exam.questions[0].content.includes('I01.png'));assert.ok(exam.questions[21].explanation.includes('bbt-III6.png'));assert.ok(!exam.questions[21].content.includes('bbt-III6.png'));
 const engine=Object.assign(Object.create(SlideEngine.prototype),{answers:new Map()});
 for(const q of exam.questions){
  if(q.type==='true_false'){engine.answers.set(q.id,Object.fromEntries(q.statements.map(s=>[s.key,s.answer])));q.statements.forEach((s,i)=>selections.set(`input[name="tf-${q.id}-${i}"]:checked`,{value:String(s.answer)}));}
  else{engine.answers.set(q.id,q.answer);if(q.type==='short_answer')doc.getElementById('ans-'+q.id).value=q.answer.replace('.',',');else selections.set(`input[name="r-${q.id}"]:checked`,{value:q.answer});}
 }
 assert.equal(exam.questions.reduce((n,q)=>n+engine._getScore(q),0),10);
 vm.runInContext('gradePractice()',context);assert.match(doc.getElementById('toast').textContent,/10 \/ 10 điểm/);
 selections.set('input[name="tf-13-0"]:checked',{value:'false'});
 vm.runInContext('gradePractice()',context);assert.match(doc.getElementById('toast').textContent,/9.5 \/ 10 điểm/);
});
