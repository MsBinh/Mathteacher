(() => {
"use strict";
const URL0="https://dgikuqqllhjwvaxvynfw.supabase.co";
const KEY="sb_publishable_u1OEjZQuaC-ZGDrrLx_fMQ_dqO-32gO";
const $=id=>document.getElementById(id);
const el=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const emails=new Map();
let client=null,accounts=[],classes=[],pending=[],credentials=[],busy=false;
const word={teacher:"Giáo viên",student:"Học sinh"};
function status(message,isError=false,target=$("notice")){target.textContent=message;target.dataset.error=String(isError)}
const local=e=>String(e??"").trim();
const cmp=s=>local(s).toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d");
const option=(s,label,value)=>s.add(new Option(label,value));
const clean=(id)=>{const n=$(id);if(n)n.replaceChildren()};
function setBusy(x){busy=x;document.querySelector("main").setAttribute("aria-busy",String(x));for(const e of document.querySelectorAll("main button"))e.disabled=x;eImport();}
function eImport(){ $("import").disabled=busy||!pending.length; }
async function run(fn){if(busy)return;setBusy(true);try{await fn();}catch(e){status(e.message||"Không thực hiện được thao tác.",true);}finally{setBusy(false);}}
async function api(body){const {data,error}=await client.auth.getSession();if(error||!data?.session)throw Error("Phiên đăng nhập đã hết. Vui lòng đăng xuất rồi đăng nhập lại.");
const response=await fetch(URL0+"/functions/v1/ntb-admin",{method:"POST",headers:{"Content-Type":"application/json",apikey:KEY,Authorization:"Bearer "+data.session.access_token},body:JSON.stringify(body),cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(18000)});
const out=await response.json().catch(()=>null);if(!response.ok||!out?.ok)throw Error(out?.message|| (response.status===401||response.status===403?"Tài khoản này không có quyền quản trị.":"Không kết nối được dịch vụ quản trị."));return out;}
function resetPrivate(){pending=[];credentials=[];accounts=[];classes=[];emails.clear();$("workspace").hidden=true;$("signin").hidden=false;$("single").reset();$("bulkText").value="";$("bulkFile").value="";$("search").value="";$("filterRole").value="";clean("rows");clean("previewBox");clean("who");status("",false,$("bulkReport"));}
async function logout(){const c=client;client=null;resetPrivate();if(c)await c.auth.signOut({scope:"local"}).catch(()=>{});}
function fillClassControls(){
document.querySelectorAll("[data-classes]").forEach(s=>{
 const prev=s.value;const owner=s.form?.id==="single";s.replaceChildren();
 option(s,s.id==="filterClass"?"Tất cả":owner?"Chọn lớp có sẵn":"Chọn lớp","");
 for(const c of classes)option(s,c.name,c.id);
 if(classes.some(c=>c.id===prev))s.value=prev;
});
changeRole();renderRoster();
}
function changeRole(){const f=$("single");const teacher=f.elements.role.value==="teacher";$("newClassLabel").hidden=!teacher;if(!teacher)f.elements.className.value="";f.elements.classId.required=!teacher;}
async function refresh(){const result=await api({action:"list"});if(!Array.isArray(result.accounts)||!Array.isArray(result.classes))throw Error("Dữ liệu danh sách không hợp lệ.");accounts=result.accounts;classes=result.classes;fillClassControls();}
function roleName(a){return word[a.role]||a.role;}
function accountClass(a){return classes.find(c=>c.id===a.classId)?.name||"—";}
function renderRoster(){
 const search=cmp($("search").value),role=$("filterRole").value,cls=$("filterClass").value;
 const shown=accounts.filter(a=>(!role||a.role===role)&&(!cls||a.classId===cls)&&(!search||cmp([a.fullName,a.loginCode,a.email].join(" ")).includes(search)));
 $("accountCount").textContent=shown.length+" / "+accounts.length+" tài khoản";const dest=$("rows");dest.replaceChildren();
 if(!shown.length){const tr=el("tr",""),td=el("td","Không có tài khoản phù hợp.");td.colSpan=6;tr.append(td);dest.append(tr);return;}
 for(const a of shown){const tr=el("tr","");for(const v of [a.fullName,[a.loginCode,a.email].filter(Boolean).join(" · ")||"—",roleName(a),accountClass(a),a.locked?"Đã khóa":"Đang hoạt động"])tr.append(el("td",v));const td=el("td",""),actions=el("div","");actions.className="actions inline";const lock=el("button",a.locked?"Mở khóa":"Khóa");lock.type="button";lock.className="secondary";lock.onclick=()=>{if(!confirm((a.locked?"Mở khóa ":"Khóa ")+a.fullName+"?"))return;run(async()=>{const result=await api({action:"lock",userId:a.userId,locked:!a.locked});await refresh();status((a.locked?"Đã mở khóa.":"Đã khóa tài khoản.")+(result.warning?" "+result.warning:""));});};const reset=el("button","Đặt lại mật khẩu");reset.type="button";reset.className="secondary";reset.onclick=()=>{if(!confirm("Đặt lại mật khẩu của "+a.fullName+"? Mật khẩu cũ sẽ không dùng được."))return;run(async()=>{const password=makePassword();const result=await api({action:"reset",userId:a.userId,password});appendCredential({...a,password:result.activationCode?"":password,activationCode:result.activationCode});status((result.activationCode?"Đã cấp lại mã kích hoạt.":"Đã đặt lại mật khẩu.")+" Tải phiếu mới bên dưới."+(result.warning?" "+result.warning:""));});};actions.append(lock,reset);td.append(actions);tr.append(td);dest.append(tr);}
}
function makePassword(){
 const bucket="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";const numbers=crypto.getRandomValues(new Uint8Array(21));return "Ntb9!"+Array.from(numbers,n=>bucket[n%bucket.length]).join("");
}
function validate(record){
 const {fullName,loginCode,email,password,role,classId,className}=record;
 if(!fullName||fullName.length>120)throw Error("Họ tên phải từ 1 đến 120 ký tự.");
 if(!loginCode&&!email)throw Error("Thiếu cả mã đăng nhập và email.");
 if(loginCode&&(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(loginCode)||loginCode.includes("..")||loginCode.endsWith(".")))throw Error("Mã đăng nhập không đúng: chỉ dùng chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.");
 if(email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>160||/@accounts\.ntb\.invalid$/i.test(email)))throw Error("Email không đúng định dạng.");
 if(!/^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9]).{12,64}$/.test(password)||/[\u0000-\u001F\u007F]/.test(password)||new TextEncoder().encode(password).length>72)throw Error("Mật khẩu phải có 12–64 ký tự, gồm chữ hoa, chữ thường và số (tối đa 72 byte).");
 if(role==="student"&&!classId)throw Error("Chọn lớp cho học sinh.");
 if(role==="teacher"&&!classId&&!className)throw Error("Chọn lớp có sẵn hoặc nhập tên lớp mới.");
 if(classId&&className)throw Error("Chỉ chọn lớp có sẵn hoặc nhập tên lớp mới.");
 if(className&&className.length>120)throw Error("Tên lớp tối đa 120 ký tự.");
 return record;
}
function appendCredential(a){credentials.push(a);$("credentials").hidden=false;$("credentialCount").textContent=credentials.length+" phiếu chưa tải.";}
function discard(){credentials=[];$("credentials").hidden=true;clean("credentialCount");}
function exportCredentials(){
 if(!credentials.length)return;
 const protect=v=>{const s=String(v??"");return '"'+(/^[\s\uFEFF]*[=+\-@]/u.test(s)||/^[\t\r\n]/.test(s)?"'":"")+s.replace(/"/g,'""')+'"';};
 const lines=[["Họ tên","Mã hoặc email đăng nhập","Vai trò","Lớp","Mã kích hoạt lần đầu (7 ngày)","Mật khẩu tạm (tài khoản không dùng mã kích hoạt)"],...credentials.map(a=>[a.fullName,a.loginCode||a.email,roleName(a),a.className||accountClass(a),a.activationCode||"",a.password||""])].map(r=>r.map(protect).join(",")).join("\r\n");
 const url=URL.createObjectURL(new Blob(["\ufeff"+lines],{type:"text/csv;charset=utf-8"}));const a=el("a","");a.href=url;a.download="ntb-phieu-cap-tai-khoan-"+new Date().toISOString().slice(0,10)+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);discard();status("Đã tạo tệp tải xuống và xóa phiếu khỏi phiên quản trị.");
}
async function openDashboard(c,name){client=c;await api({action:"me"});await refresh();$("who").textContent=name||"Tài khoản quản trị NTB";$("signin").hidden=true;$("workspace").hidden=false;status("Đã đăng nhập khu quản trị thí điểm.");}
$("signinform").onsubmit=e=>{e.preventDefault();run(async()=>{
 const f=e.currentTarget, email=f.elements.email.value,password=f.elements.password.value;f.elements.password.value="";
 let s;try{s=await window.NtbPilotAuth.signIn({projectUrl:URL0,publishableKey:KEY,email,password});if(s.profile.role!=="admin")throw Error("Tài khoản không có quyền quản trị.");await openDashboard(s.client,s.profile.full_name);}catch(err){if(s?.client)await s.client.auth.signOut({scope:"local"}).catch(()=>{});await logout();throw err;}
});};
$("single").elements.role.onchange=changeRole;
$("single").onsubmit=e=>{e.preventDefault();const f=e.currentTarget;const vals=Object.fromEntries(new FormData(f));run(async()=>{
 const data=validate({fullName:local(vals.fullName),loginCode:local(vals.loginCode),email:local(vals.email),role:vals.role,classId:local(vals.classId),className:vals.role==="teacher"?local(vals.className):"",password:vals.password||makePassword()});
 const created=await api({action:"create",...data,classId:data.classId||undefined,className:data.className||undefined});appendCredential(data);f.reset();changeRole();status("Đã tạo tài khoản. Tải phiếu cấp tài khoản bên dưới."+(created.warning?" "+created.warning:""));await refresh();
});};
function invalidate(){pending=[];eImport();$("previewBox").hidden=true;clean("previewBox");status("",false,$("bulkReport"));}
function displayPreview(list){const table=el("table","");const head=el("thead",""),r=el("tr","");for(const s of ["Dòng","Họ tên","Mã đăng nhập","Email"])r.append(el("th",s));head.append(r);table.append(head);const body=el("tbody","");for(const entry of list){const line=el("tr","");for(const v of [entry.line,entry.fullName,entry.loginCode||"—",entry.email||"—"])line.append(el("td",v));body.append(line);}table.append(body);$("previewBox").replaceChildren(table);$("previewBox").hidden=false;}
async function preview(){
 invalidate();const classId=$("bulkClass").value;if(!classId)throw Error("Chọn lớp trước khi kiểm tra danh sách.");
 const file=$("bulkFile").files[0];const pasted=$("bulkText").value;if(file&&pasted.trim())throw Error("Chỉ chọn một nguồn: xóa nội dung dán hoặc bỏ chọn tệp.");
 const list=file?await window.NtbAdminSheet.fromFile(file):window.NtbAdminSheet.fromText(pasted);
 const accepted=[],errors=[],codes=new Set(),mail=new Set();
 for(const entry of list){
  const normalized={...entry,role:"student",classId,password:makePassword()};
  try{validate(normalized);const k=entry.loginCode.toLowerCase(),m=entry.email.toLowerCase();if((k&&codes.has(k))||(m&&mail.has(m)))throw Error("Trùng mã hoặc email trong lô.");if(k)codes.add(k);if(m)mail.add(m);accepted.push(entry);}catch(e){errors.push("Dòng "+entry.line+": "+e.message);}
 }
 if(errors.length){status(errors.slice(0,20).join("\n")+(errors.length>20?"\n…":"")+"\nSửa các dòng lỗi rồi kiểm tra lại.",true,$("bulkReport"));return;}
 pending=accepted;displayPreview(accepted);status("Đã kiểm tra "+pending.length+" học sinh. Chưa tạo tài khoản.",false,$("bulkReport"));eImport();
}
$("preview").onclick=()=>run(async()=>{try{await preview();}catch(e){status(e.message,true,$("bulkReport"));}});
for(const id of ["bulkText","bulkClass","bulkFile"])$(id).addEventListener(id==="bulkText"?"input":"change",invalidate);
$("import").onclick=()=>run(async()=>{
 if(!pending.length)return;const classId=$("bulkClass").value;if(!classId)throw Error("Chưa chọn lớp.");
 if(!confirm("Tạo "+pending.length+" tài khoản học sinh cho lớp đã chọn?"))return;
 const list=pending.slice();let success=0;const errors=[],failed=[],warnings=[];
 for(const entry of list){const a={...entry,classId,role:"student",password:makePassword()};try{
  const {line,...body}=a;const activation=!!body.loginCode&&!body.email;const result=await api({action:"create",...body,activation});if(activation&&!result.activationCode)throw Error("Chưa nhận được mã kích hoạt. Kiểm tra danh sách trước khi thử lại.");appendCredential({...a,password:activation?"":a.password,activationCode:result.activationCode});success++;if(result.warning)warnings.push("Dòng "+line+": "+result.warning);
 }catch(e){errors.push("Dòng "+a.line+" ("+(a.loginCode||a.email)+"): "+e.message);failed.push(entry);}
 status("Đã xử lý "+(success+errors.length)+"/"+list.length+" dòng…",false,$("bulkReport"));}
 pending=failed; if(failed.length){displayPreview(failed);status("Đã tạo "+success+"; lỗi "+errors.length+". Có thể thử lại riêng dòng lỗi.\n"+[...errors,...warnings].slice(0,20).join("\n"),true,$("bulkReport"));}
 else{$("bulkText").value="";$("bulkFile").value="";$("previewBox").hidden=true;clean("previewBox");status("Đã tạo "+success+" tài khoản."+(warnings.length?"\n"+warnings.slice(0,20).join("\n"):""),false,$("bulkReport"));}
 await refresh();
});
$("reload").onclick=()=>run(async()=>{await refresh();status("Đã làm mới danh sách.");});
$("logout").onclick=()=>{if(credentials.length&&!confirm("Còn phiếu chưa tải. Đăng xuất và xóa phiếu?"))return;run(async()=>{await logout();status("Đã đăng xuất.");});};
$("export").onclick=exportCredentials;
$("discard").onclick=()=>{if(confirm("Xóa toàn bộ phiếu chưa tải khỏi phiên này?"))discard();};
for(const id of ["search","filterRole","filterClass"])$(id).addEventListener(id==="search"?"input":"change",renderRoster);
window.addEventListener("beforeunload",e=>{if(credentials.length||busy){e.preventDefault();e.returnValue="";}});
window.addEventListener("pagehide",()=>{credentials=[];});
async function preparePasswordInvite(){
 const h=new URLSearchParams(location.hash.slice(1));const type=h.get("type");
 if(!h.has("access_token")&&!h.has("error"))return;
 history.replaceState(null,"",location.pathname);
 if(!["invite","recovery"].includes(type)||!h.get("access_token")||!h.get("refresh_token")){status("Liên kết đặt mật khẩu không hợp lệ hoặc đã hết hạn.",true);return;}
 $("signin").hidden=true;const section=el("section","");section.className="card login";section.append(el("h2","Đặt mật khẩu quản trị lần đầu"));
 const form=el("form",""); const fields=[];
 for(const name of ["Mật khẩu mới","Nhập lại mật khẩu mới"]){const label=el("label",name),input=document.createElement("input");input.type="password";input.autocomplete="new-password";input.className="field";input.minLength=12;input.maxLength=64;input.required=true;label.append(input);form.append(label);fields.push(input);}
 const b=el("button","Lưu mật khẩu");b.disabled=true;form.append(b);section.append(form);$("signin").after(section);
 let c;
 try{const supa=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm");
 c=supa.createClient(URL0,KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const init=await c.auth.setSession({access_token:h.get("access_token"),refresh_token:h.get("refresh_token")});
 if(init.error||!init.data?.session)throw Error("Liên kết đặt mật khẩu không hợp lệ hoặc đã hết hạn.");
 client=c;await api({action:"me"});client=null;
 }catch(e){if(c)await c.auth.signOut({scope:"local"}).catch(()=>{});client=null;section.remove();$("signin").hidden=false;status(e.message,true);return;}finally{h.delete("access_token");h.delete("refresh_token");}
 b.disabled=false;
 form.onsubmit=async e=>{e.preventDefault();const p=fields[0].value;
 if(p!==fields[1].value){status("Hai mật khẩu chưa khớp.",true);return;}
 if(!/^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9]).{12,64}$/.test(p)||new TextEncoder().encode(p).length>72){status("Dùng 12–64 ký tự, có chữ hoa, chữ thường và số; tối đa 72 byte.",true);return;}
 b.disabled=true;try{const result=await c.auth.updateUser({password:p});if(result.error)throw result.error;await c.auth.signOut({scope:"local"});for(const i of fields)i.value="";section.remove();$("signin").hidden=false;status("Đã đặt mật khẩu. Bây giờ thầy có thể đăng nhập.");}catch(err){status(err.message||"Chưa lưu được mật khẩu.",true);b.disabled=false;}
 };
}
preparePasswordInvite().catch(()=>status("Chưa mở được liên kết đặt mật khẩu.",true));
})();