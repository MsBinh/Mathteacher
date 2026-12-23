(() => {
"use strict";
const by=id=>document.getElementById(id);
const bank=new URL("../JSONDL/",location.href);
const catalog=window.NtbExam12A1.releases;
const archiveOptions=new Map();
const selected=()=>archiveOptions.get(by("catalog").value)??catalog.find(e=>e.id===by("catalog").value);
const setStatus=s=>{by("status").textContent=String(s);};
const el=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
const button=(text,action)=>{const b=el("button",text);b.type="button";
 b.addEventListener("click",async()=>{b.disabled=true;try{await action();}catch(e){setStatus(e.message);}finally{b.disabled=false;}});return b;};
function applyMath(root){ window.renderMathInElement?.(root,{delimiters:[{left:"$$",right:"$$",display:true},{left:"$",right:"$",display:false}],throwOnError:false,trust:false}); }
function rich(root,value) {
 const raw=String(value??"");
 const rx=/(<table border='1' style='border-collapse:collapse;text-align:center;width:100%'>[\s\S]*?<\/table>)|<br\s*\/?>|\[Hình:\s*(data\/im\/DE(?:0[1-9]|1[0-9]|20)_A1_HK1_12_C(?:[1-9]|1[0-9]|2[0-2])\.png)\]/gi;
 let pos=0;
 for(const part of raw.matchAll(rx)){
   root.append(document.createTextNode(raw.slice(pos,part.index)));
   if(part[2]){
     const img=el("img");img.src=new URL(part[2],bank);img.alt="Hình minh họa";root.append(img);
   } else if(part[1]){
     const table=el("table");
     for(const row of part[1].matchAll(/<tr>([\s\S]*?)<\/tr>/gi)){
       const tr=el("tr");
       for(const cell of row[1].matchAll(/<(th|td)>([\s\S]*?)<\/\1>/gi))tr.append(el(cell[1].toLowerCase(),cell[2]));
       table.append(tr);
     }
     root.append(table);
   } else root.append(el("br"));
   pos=part.index+part[0].length;
 }
 root.append(document.createTextNode(raw.slice(pos)));
}
async function loadExam(entry){
 if(!entry||!window.NtbExam12A1.approved(entry))throw Error("Hãy chọn một đề ôn đã công bố.");
 return window.NtbExam12A1.loadRelease(entry,bank);
}
function answerForm(area,questions,submit){
 const form=el("form");form.className="answer-layout";
 const panel=el("aside");panel.className="answer-index";
 const title=el("strong","Tiến độ làm bài");
 const count=el("div");count.className="answer-count";count.setAttribute("aria-live","polite");
 const progress=el("progress");progress.className="answer-progress";progress.max=Math.max(1,questions.length);progress.setAttribute("aria-label","Số ô trả lời đã điền");
 const buttons=el("div");buttons.className="answer-buttons";
 const legend=el("p","Ô màu xanh: đã trả lời. Chọn số để đến đúng câu hoặc ý.");legend.className="answer-legend";
 panel.append(title,count,progress,buttons,legend);
 const questionList=el("div");questionList.className="answer-questions";
 const indexed=[];
 questions.forEach(q=>{
   const box=el("fieldset");const leg=el("legend","Câu "+q.id.replace(/^q/,"")+" · "+q.points+" điểm");box.append(leg);
   const content=el("div");content.className="question";rich(content,q.text);box.append(content);
   if(q.kind==="short"){
     const input=el("input"); input.name=q.id;input.maxLength=150;input.autocomplete="off";input.setAttribute("aria-label",leg.textContent);box.append(input);
   }else{
     q.opt.forEach((opt,j)=>{const label=el("label");const radio=el("input");
       radio.type="radio";radio.name=q.id;radio.value=q.kind==="tf"?String(j===0):String(j);
       label.append(radio,document.createTextNode(" "));rich(label,opt);box.append(label);
     });
   }
   questionList.append(box);
   const jump=el("button",q.id.replace(/^q/,""));jump.type="button";
   jump.setAttribute("aria-label","Đến "+leg.textContent);
   jump.addEventListener("click",()=>{box.scrollIntoView({block:"start",behavior:"smooth"});box.querySelector("input")?.focus({preventScroll:true});});
   buttons.append(jump);indexed.push({box,jump});
 });
 function updateProgress(){
   let done=0;
   for(const {box,jump} of indexed){
     const answered=!!box.querySelector("input[type=radio]:checked")||Array.from(box.querySelectorAll("input:not([type=radio])")).some(i=>i.value.trim()!=="");
     jump.classList.toggle("answered",answered);
     jump.title=answered?"Đã trả lời":"Chưa trả lời";
     if(answered)done++;
   }
   count.textContent=done+" / "+questions.length+" ô trả lời";
   progress.value=done;
 }
 form.addEventListener("input",updateProgress);form.addEventListener("change",updateProgress);
 const send=el("button","Nộp bài");send.type="submit";
 const actions=el("div");actions.className="answer-submit";actions.append(send);questionList.append(actions);
 form.append(panel,questionList);updateProgress();
 form.addEventListener("submit",async event=>{event.preventDefault();send.disabled=true;
   try{await submit(Object.fromEntries(new FormData(form)));}catch(e){setStatus(e.message);send.disabled=false;}
 });
 area.replaceChildren(form);applyMath(form);
}
const compare=(a,b,kind)=>{
 const norm=s=>String(s??"").trim().toLowerCase();
 a=norm(a);b=norm(b);
 if(!a)return false;
 const numeric=/^[+-]?\d{1,32}([.,]\d{1,16})?$/;
 if(kind==="short"&&numeric.test(a)&&numeric.test(b)){
   const canonical=v=>{
     const negative=v[0]==="-"; const [int, frac=""]=v.replace(/^[+-]/,"").replace(",",".").split(".");
     const i=int.replace(/^0+(?=\d)/,""), f=frac.replace(/0+$/,"");
     return (negative&&(i!=="0"||f)?"-":"")+i+(f?"."+f:"");
   };
   return canonical(a)===canonical(b);
 }
 return a===b;
};
for(const e of catalog){const o=el("option",e.name);o.value=e.id;by("catalog").append(o);}
try{
 const entry=window.NtbExam12A1.query(new URLSearchParams(location.search));
 if(entry){
  const latest=catalog.find(e=>e.id===entry.id);
  let code=entry.id;
  if(latest?.version!==entry.version){
   code=entry.id+":v"+entry.version;
   archiveOptions.set(code,entry);
   const opt=el("option",entry.name+" · bản cũ v"+entry.version);
   opt.value=code;by("catalog").append(opt);
  }
  by("catalog").value=code;
 }
}catch(err){setStatus(err.message);for(const id of ["quiz","copy","demo"])by(id).disabled=true;}
by("lmsLink").addEventListener("click",()=>{
 const entry=selected();if(entry)location.href=window.NtbExam12A1.link("../lms.html",entry,location.href);
});
by("quiz").addEventListener("click",async()=>{try{const entry=selected();window.NtbExam12A1.openQuiz(null,entry,bank,"../quiz-slide/slide.html");}catch(e){setStatus(e.message);}});
by("copy").addEventListener("click",async()=>{
 const area=by("demoArea");
 try{
   const json=JSON.stringify(window.NtbExam12A1.toLms(await loadExam(selected())),null,2);
   try{await navigator.clipboard.writeText(json);setStatus("Đã chép. Dán đè vào ô Cấu trúc câu hỏi (JSON) khi tạo đề trong LMS hiện tại.");}
   catch(_){const field=el("textarea");field.value=json;field.readOnly=true;field.rows=9;field.style.width="100%";field.setAttribute("aria-label","JSON để chép sang LMS");area.replaceChildren(el("p","Sao chép JSON rồi dán vào ô Cấu trúc câu hỏi (JSON) của LMS."),field);field.select();}
 }catch(e){setStatus(e.message);}
});
by("demo").addEventListener("click",async()=>{
 try{
   const e=selected(); const source=window.NtbExam12A1.toLms(await loadExam(e)); const pub=source.map(({key,...question})=>question);
   const area=by("demoArea");
   area.replaceChildren(el("p","Giáo viên mẫu đã giao "+e.name+" (chỉ trên thiết bị này, không phát hành)."),button("Mở vai học sinh mẫu",()=>{
     answerForm(area,pub,answers=>{
       const score=source.reduce((s,q)=>s+(compare(answers[q.id],q.key,q.kind)?q.points:0),0);
       area.replaceChildren(el("p","Học sinh mẫu đã nộp. Không gửi dữ liệu lên máy chủ."),button("Mở vai giáo viên xem điểm",()=>{
         area.replaceChildren(el("p","Điểm bài thử: "+score+" / 10."));
       }));
     });
   }));
 }catch(e){setStatus(e.message);}
});
by("offline").addEventListener("click",async()=>{
 try{
   if(!navigator.serviceWorker)throw Error("Trình duyệt không hỗ trợ lưu ngoại tuyến.");
   const reg=await navigator.serviceWorker.register("pilot-sw.js",{scope:"./"});
   await navigator.serviceWorker.ready;
   const sw=reg.active;
   if(!sw)throw Error("Chưa khởi tạo bộ nhớ. Hãy thử lại sau khi tải lại trang.");
   const ch=new MessageChannel();
   const saved=new Promise((resolve,reject)=>{
     const tm=setTimeout(()=>reject(Error("Chưa tải xong đề công khai.")),100000);
     ch.port1.onmessage=e=>{clearTimeout(tm);e.data?.ok?resolve():reject(Error("Chưa lưu đủ đề và hình: " + (e.data?.failed ?? []).slice(0,3).join(", ") + ". Bấm lưu lại để tải tệp còn thiếu."));};
   });
   sw.postMessage({op:"save-public"},[ch.port2]);await saved;
   setStatus("Đã lưu 23 đề công khai và hình. Khi ngoại tuyến dùng nút Chạy thử giao và nộp bài. QuizSlide, đăng nhập và đồng bộ cần mạng; công thức hiện LaTeX nếu thư viện chưa tải.");
 }catch(e){setStatus(e.message);}
});
let db=null,profile=null;
const params=new URLSearchParams(location.search);
const online=params.get("mode")==="online"||params.get("lop")==="12A1";
const visibility=signed=>{
 by("connect").hidden=signed;
 by("logout").hidden=!signed;
 if(online&&!signed)by("sample-panel").hidden=true;
};
const checked=window.NtbPilotAuth.data;
by("connect").addEventListener("submit",async ev=>{
 ev.preventDefault();
 const submit=ev.submitter;submit.disabled=true;
 try{
   const session=await window.NtbPilotAuth.signIn({
     projectUrl:by("url").value, publishableKey:by("key").value,
     email:by("email").value.trim(), password:by("password").value
   });
   db=session.client; profile=session.profile;
   await remoteView();
   visibility(true); setStatus("Đã đăng nhập Kiểm tra online.");
 }catch(e){
   if(db)await db.auth.signOut({scope:"local"}).catch(()=>{});
   db=null;profile=null;by("remote").replaceChildren();visibility(false);setStatus("Chưa kết nối được khu thử nghiệm: "+e.message);
 }finally{by("password").value="";submit.disabled=false;}
});
by("logout").addEventListener("click",async()=>{
 try{if(db)await db.auth.signOut({scope:"local"});}
 finally{by("catalog").onchange=null;by("remote").replaceChildren();db=null;profile=null;visibility(false);setStatus("Đã đăng xuất.");}
});
async function remoteView(){
 const area=by("remote"); const staff=window.NtbPilotAuth.canTeach(profile);
 const classes=await checked(db.from("ntb_classes").select("id,name").order("name"));
 const assignments=await checked(db.from("ntb_assignments").select("id,title,class_id,opens_at,closes_at,exam_family_id,exam_version,source_exam_id").order("opens_at",{ascending:false}));
 if(online)by("sample-panel").hidden=!(staff&&classes.length);
 area.replaceChildren(el("h3",profile.full_name+" · "+(staff?"Giáo viên/quản trị":"Học sinh")));
 if(!classes.length)area.append(el("p","Tài khoản chưa có lớp thử nghiệm."));
 if(staff&&classes.length){
   const choose=el("select");choose.setAttribute("aria-label","Lớp nhận đề");
   classes.forEach(c=>{const o=el("option",c.name);o.value=c.id;choose.append(o);});
   const previous=el("select");previous.setAttribute("aria-label","Phiên bản đề trước");
   function updatePrevious(){
     previous.replaceChildren();
     const fresh=el("option","Tạo bộ đề mới trong lớp");fresh.value="";previous.append(fresh);
     const latest=new Map();
     for(const a of assignments){
       if(a.class_id!==choose.value||a.source_exam_id!==selected()?.id||!a.exam_family_id)continue;
       const last=latest.get(a.exam_family_id);
       if(!last||last.exam_version<a.exam_version)latest.set(a.exam_family_id,a);
     }
     for(const a of latest.values()){
       const opt=el("option","Tạo bản kế tiếp của: "+a.title+" · bản lớp v"+a.exam_version);opt.value=a.id;previous.append(opt);
     }
   }
   choose.addEventListener("change",updatePrevious);
   by("catalog").onchange=updatePrevious;
   updatePrevious();
   const classLabel=el("label","Lớp nhận đề ");classLabel.append(choose);
   const versionLabel=el("label","Phiên bản ");versionLabel.append(previous);
   area.append(classLabel,versionLabel,button("Giao đề thử trong 15 phút",async()=>{
     const entry=selected();
     const classId=choose.value, previousId=previous.value||null;
     if(!confirm("Giao "+entry.name+" · nguồn v"+entry.version+" cho lớp thử đã chọn?"))return;
     const raw=await loadExam(entry);
     const now=Date.now();
     await checked(db.rpc("ntb_publish_exam_version",{p_class_id:classId,p_title:entry.name+" · nguồn v"+entry.version,p_previous_assignment_id:previousId,p_source_exam_id:entry.id,p_questions:window.NtbExam12A1.toLms(raw),p_opens_at:new Date(now-5000).toISOString(),p_closes_at:new Date(now+900000).toISOString()}));
     await remoteView();setStatus("Đã giao đề cho lớp thử.");
   }));
 }
 if(!assignments.length)area.append(el("p",staff&&classes.length?"Chưa giao đề nào. Chọn đề ở mục trên, sau đó chọn lớp nhận đề.":"Chưa có đề được giao."));
 for(const a of assignments){
   const card=el("div");card.className="panel assignment-card";card.append(el("strong",a.title+(a.exam_version?" · bản lớp v"+a.exam_version:"")),el("p","Đóng lúc: "+new Date(a.closes_at).toLocaleString("vi-VN")));
   const out=el("div");
   if(!staff)card.append(button("Mở đề",async()=>{
     const row=await checked(db.from("ntb_assignments").select("questions").eq("id",a.id).single());
     answerForm(out,row.questions,async answers=>{
       if(!confirm("Nộp bài thử? Mỗi tài khoản chỉ nộp một lần."))throw Error("Chưa nộp bài.");
       const receipt=await checked(db.rpc("ntb_submit_exam",{p_assignment_id:a.id,p_answers:answers}));
       out.replaceChildren(el("p","Đã nộp. Mã biên nhận: "+receipt));
     });
   }));
   card.append(button(staff?"Xem bảng điểm":"Xem điểm của em",async()=>{
     const rows=await checked(db.from("ntb_results").select("student_id,score,submitted_at").eq("assignment_id",a.id).order("submitted_at"));
     if(!rows.length){out.replaceChildren(el("p",staff?"Chưa có bài nộp.":"Chưa có điểm hoặc đề chưa đóng."));return;}
     out.replaceChildren(...rows.map(r=>el("p",(staff?r.student_id+" · ":"")+r.score+" / 10")));
   }),out);area.append(card);
 }
}
})();
