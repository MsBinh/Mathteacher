(() => {
"use strict";
const by=id=>document.getElementById(id);
const bank=new URL("../JSONDL/",location.href);
const catalog=[{"id":"DE01_12A1_HK1_12","name":"Đề 01 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE01_12A1_HK1_12_verified.json"},{"id":"DE02_12A1_HK1_12","name":"Đề 02 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE02_12A1_HK1_12_verified.json"},{"id":"DE03_12A1_HK1_12","name":"Đề 03 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE03_12A1_HK1_12_verified.json"},{"id":"DE04_12A1_HK1_12","name":"Đề 04 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE04_12A1_HK1_12_verified.json"},{"id":"DE05_12A1_HK1_12","name":"Đề 05 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE05_12A1_HK1_12_verified.json"},{"id":"DE06_12A1_HK1_12","name":"Đề 06 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE06_12A1_HK1_12_verified.json"},{"id":"DE07_12A1_HK1_12","name":"Đề 07 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE07_12A1_HK1_12_verified.json"},{"id":"DE08_12A1_HK1_12","name":"Đề 08 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE08_12A1_HK1_12_verified.json"}];
const selected=()=>catalog.find(e=>e.id===by("catalog").value);
const setStatus=s=>{by("status").textContent=String(s);};
const el=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
const button=(text,action)=>{const b=el("button",text);b.type="button";
 b.addEventListener("click",async()=>{b.disabled=true;try{await action();}catch(e){setStatus(e.message);}finally{b.disabled=false;}});return b;};
function applyMath(root){ window.renderMathInElement?.(root,{delimiters:[{left:"$$",right:"$$",display:true},{left:"$",right:"$",display:false}],throwOnError:false,trust:false}); }
function rich(root,value) {
 const raw=String(value??"");
 const rx=/(<table border='1' style='border-collapse:collapse;text-align:center;width:100%'>[\s\S]*?<\/table>)|<br\s*\/?>|\[Hình:\s*(data\/im\/DE0[1-8]_A1_HK1_12_C(?:[1-9]|1[0-9]|2[0-2])\.png)\]/gi;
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
 if(!entry||!window.NtbExam12A1.approved(entry))throw Error("Hãy chọn một trong 8 đề 12A1.");
 const res=await fetch(new URL(entry.file,bank));
 if(!res.ok)throw Error("Không đọc được đề đã chọn.");
 return res.json();
}
function answerForm(area,questions,submit){
 const form=el("form");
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
   form.append(box);
 });
 const send=el("button","Nộp bài");send.type="submit";form.append(send);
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
by("quiz").addEventListener("click",async()=>{try{const entry=selected();window.NtbExam12A1.openQuiz(await loadExam(entry),entry,bank,"../quiz-slide/slide.html");}catch(e){setStatus(e.message);}});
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
   setStatus("Đã lưu 8 đề công khai và hình. Khi ngoại tuyến dùng nút Chạy thử giao và nộp bài. QuizSlide, đăng nhập và đồng bộ cần mạng; công thức hiện LaTeX nếu thư viện chưa tải.");
 }catch(e){setStatus(e.message);}
});
let db=null,profile=null;
const visibility=signed=>{by("connect").hidden=signed;by("logout").hidden=!signed;};
async function checked(promise){const {data,error}=await promise;if(error)throw Error(error.message);return data;}
by("connect").addEventListener("submit",async ev=>{
 ev.preventDefault();
 const submit=ev.submitter;submit.disabled=true;
 try{
   const url=new URL(by("url").value.trim()); const key=by("key").value.trim();
   if(url.protocol!=="https:"||!/^[a-z0-9]+\.supabase\.co$/.test(url.hostname)||url.port||url.username||url.password||url.pathname!=="/"||url.search||url.hash||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw Error("Chỉ chấp nhận URL supabase.co và khóa sb_publishable_ của dự án thử.");
   const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm");
   db=createClient(url.origin,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
   const auth=await checked(db.auth.signInWithPassword({email:by("email").value,password:by("password").value}));
   profile=await checked(db.from("ntb_profiles").select("id,full_name,role").eq("id",auth.user.id).single());
   if(!["admin","teacher","student"].includes(profile.role))throw Error("Tài khoản chưa được phân quyền.");
   await remoteView();
   visibility(true); setStatus("Đã đăng nhập khu thử nghiệm.");
 }catch(e){
   if(db)await db.auth.signOut({scope:"local"}).catch(()=>{});
   db=null;profile=null;by("remote").replaceChildren();setStatus("Chưa kết nối được khu thử nghiệm: "+e.message);
 }finally{by("password").value="";submit.disabled=false;}
});
by("logout").addEventListener("click",async()=>{
 try{if(db)await db.auth.signOut({scope:"local"});}
 finally{by("remote").replaceChildren();db=null;profile=null;visibility(false);setStatus("Đã đăng xuất.");}
});
async function remoteView(){
 const area=by("remote"); const staff=["admin","teacher"].includes(profile.role);
 const classes=await checked(db.from("ntb_classes").select("id,name").order("name"));
 const assignments=await checked(db.from("ntb_assignments").select("id,title,class_id,opens_at,closes_at").order("opens_at",{ascending:false}));
 area.replaceChildren(el("h3",profile.full_name+" · "+(staff?"Giáo viên/quản trị":"Học sinh")));
 if(!classes.length)area.append(el("p","Tài khoản chưa có lớp thử nghiệm."));
 if(staff&&classes.length){
   const choose=el("select");choose.setAttribute("aria-label","Lớp thử nghiệm");
   classes.forEach(c=>{const o=el("option",c.name);o.value=c.id;choose.append(o);});
   area.append(choose,button("Giao đề thử trong 15 phút",async()=>{
     const entry=selected();
     if(!confirm("Giao "+entry.name+" cho lớp thử đã chọn?"))return;
     const raw=await loadExam(entry);
     const now=Date.now();
     await checked(db.rpc("ntb_publish_exam",{p_class_id:choose.value,p_title:entry.name,p_questions:window.NtbExam12A1.toLms(raw),p_opens_at:new Date(now-5000).toISOString(),p_closes_at:new Date(now+900000).toISOString()}));
     await remoteView();setStatus("Đã giao đề cho lớp thử.");
   }));
 }
 if(!assignments.length)area.append(el("p","Chưa có đề được giao."));
 for(const a of assignments){
   const card=el("div");card.className="panel";card.append(el("strong",a.title),el("p","Đóng lúc: "+new Date(a.closes_at).toLocaleString("vi-VN")));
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
