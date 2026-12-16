/* Local CSV/TSV/XLSX reader. No upload or third-party scripts. */
(() => {
"use strict";
const fail=message=>{throw Error(message);};
const tidy=v=>String(v??"").trim();
const fold=v=>tidy(v).toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d").replace(/[\s_]+/g," ");
const names={name:["ho ten","ho va ten","full name","fullName","ten hoc sinh"],code:["ma dang nhap","ma hoc sinh","ma hs","ten dang nhap","login","login code","logincode","username","student id"],email:["email","e-mail","email dang nhap"]};
const MAX_FILE=4*1024*1024,MAX_XML=4*1024*1024;
function entries(rows){
 const first=rows.findIndex(r=>r.some(v=>tidy(v)));
 if(first<0)fail("Danh sách trống.");
 const header=rows[first].map(fold);const column=k=>header.findIndex(h=>names[k].map(fold).includes(h));
 const ni=column("name"),ci=column("code"),ei=column("email");
 if(ni<0||(ci<0&&ei<0))fail("Thiếu tiêu đề Họ tên và Mã đăng nhập hoặc Email.");
 const result=[];
 for(let i=first+1;i<rows.length;i++){
  const row=rows[i];if(!row.some(v=>tidy(v)))continue;
  const code=row[ci],isUnsafe=code?.unsafeNumber===true;
  if(isUnsafe)fail("Dòng "+(i+1)+": mã ở dạng số dài, định dạng đặc biệt hoặc công thức. Đổi cột mã sang Văn bản từ nguồn gốc trước khi nhập.");
  result.push({line:i+1,fullName:tidy(row[ni]),loginCode:tidy(code),email:tidy(row[ei])});
  if(result.length>200)fail("Mỗi lần chỉ nhập tối đa 200 dòng.");
 }
 if(!result.length)fail("Danh sách không có học sinh.");
 return result;
}
function csvRows(text){
 const s=String(text??"").replace(/^\uFEFF/,"");if(s.length>400000)fail("Dữ liệu văn bản quá lớn.");
 const first=s.split(/\r?\n/).find(x=>x.trim())||"";
 let d=first.includes("\t")?"\t":(first.match(/;/g)?.length||0)>(first.match(/,/g)?.length||0)?";":",";
 let rows=[],r=[],v="",quoted=false,closed=false;
 const cell=()=>{r.push(v);v="";closed=false;if(r.length>100)fail("Có quá nhiều cột.");};
 const line=()=>{cell();rows.push(r);r=[];if(rows.length>1002)fail("Tệp có quá nhiều hàng.");};
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(quoted){if(c==='"'){if(s[i+1]==='"'){v+='"';i++;}else{quoted=false;closed=true;}}else v+=c;}
  else if(c===d)cell();
  else if(c==="\n"||c==="\r"){if(c==="\r"&&s[i+1]==="\n")i++;line();}
  else if(c==='"'&&v.length===0&&!closed)quoted=true;
  else if(!closed)v+=c;
  else if(c.trim())fail("Dữ liệu có dấu ngoặc kép không đúng.");
 }
 if(quoted)fail("Dữ liệu có dấu ngoặc kép chưa đóng.");
 if(r.length||v.length||closed)line();
 return rows;
}
function xml(text){
 if(/<!DOCTYPE|<!ENTITY/i.test(text))fail("Tệp chứa khai báo XML không được hỗ trợ.");
 const x=new DOMParser().parseFromString(text,"application/xml");if(x.getElementsByTagName("parsererror").length)fail("Tệp Excel có XML không hợp lệ.");return x;
}
const nodes=(d,name)=>Array.from(d.getElementsByTagNameNS("*",name));
function zip(buffer){
 const b=new Uint8Array(buffer),dv=new DataView(buffer);let end=-1;
 for(let p=b.length-22;p>=Math.max(0,b.length-65557);p--)if(dv.getUint32(p,true)===0x06054b50&&p+22+dv.getUint16(p+20,true)===b.length){end=p;break;}
 if(end<0||dv.getUint16(end+4,true)||dv.getUint16(end+6,true))fail("Không đọc được cấu trúc XLSX.");
 const cnt=dv.getUint16(end+10,true),off=dv.getUint32(end+16,true),len=dv.getUint32(end+12,true);
 if(cnt>512||off+len>end)fail("Cấu trúc ZIP không được hỗ trợ.");
 const files=new Map();const decoder=new TextDecoder("utf-8");let p=off;
 for(let i=0;i<cnt;i++){
  if(p+46>off+len||dv.getUint32(p,true)!==0x02014b50)fail("Mục ZIP không hợp lệ.");
  const flag=dv.getUint16(p+8,true),method=dv.getUint16(p+10,true),packed=dv.getUint32(p+20,true),size=dv.getUint32(p+24,true),n=dv.getUint16(p+28,true),extra=dv.getUint16(p+30,true),comment=dv.getUint16(p+32,true),loc=dv.getUint32(p+42,true);
  if(p+46+n+extra+comment>off+len)fail("Mục ZIP không hoàn chỉnh.");
  const name=decoder.decode(b.subarray(p+46,p+46+n));
  if(files.has(name))fail("Tệp ZIP có tên mục trùng.");
  files.set(name,{flag,method,packed,size,loc});p+=46+n+extra+comment;
 }
 return async(name,required=true)=>{
  const f=files.get(name);if(!f){if(required)fail("Không tìm thấy dữ liệu trang tính Excel.");return null;}
  if(f.size>MAX_XML||f.packed>MAX_FILE||(f.flag&1)||f.loc+30>off||dv.getUint32(f.loc,true)!==0x04034b50)fail("Mục Excel quá lớn hoặc không được hỗ trợ.");
  const start=f.loc+30+dv.getUint16(f.loc+26,true)+dv.getUint16(f.loc+28,true);
  if(start+f.packed>off)fail("Tệp ZIP không hoàn chỉnh.");
  const part=b.subarray(start,start+f.packed);
  if(f.method===0){if(part.length!==f.size)fail("Kích thước mục Excel không khớp.");return xml(decoder.decode(part));}
  if(f.method!==8||typeof DecompressionStream!=="function")fail("Trình duyệt chưa đọc được XLSX này; hãy lưu lại thành CSV UTF-8.");
  const reader=new Blob([part]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), chunks=[];
  let size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_XML||size>f.size)fail("Mục Excel vượt giới hạn giải nén.");chunks.push(value);}}
  finally{await reader.cancel().catch(()=>{});}
  if(size!==f.size)fail("Kích thước mục Excel không khớp.");
  return xml(await new Blob(chunks).text());
 };
}
function cellText(c,ss,styles){
 const t=c.getAttribute("t"),v=nodes(c,"v")[0]?.textContent??"";
 if(nodes(c,"f").length)return {unsafeNumber:true,toString(){return v;}};
 if(t==="s")return ss[Number(v)]??"";
 if(t==="inlineStr")return nodes(c,"t").map(n=>n.textContent).join("");
 if(t==="str")return v;
 if(t&&t!=="n")return v;
 if(v==="")return "";
 const style=styles[Number(c.getAttribute("s")||0)]??"";
 if(/^[0]+$/.test(style)&&/^\d+$/.test(v))return v.padStart(style.length,"0");
 if((style&&style!=="General"&&style!=="@")||!/^\d{1,15}$/.test(v))return {unsafeNumber:true,toString(){return v;}};
 return v;
}
async function xlsxRows(buffer){
 const read=zip(buffer);
 const wb=await read("xl/workbook.xml");
 const first=nodes(wb,"sheet")[0];
 if(!first)fail("Tệp Excel không có trang tính.");
 const rid=first.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id")||first.getAttribute("r:id");
 const rels=await read("xl/_rels/workbook.xml.rels");
 const rel=nodes(rels,"Relationship").find(n=>n.getAttribute("Id")===rid);
 if(!rel||rel.getAttribute("TargetMode")==="External")fail("Trang tính đầu tiên không hợp lệ.");
 let path=rel.getAttribute("Target")||"";
 path=path.startsWith("/")?path.slice(1):"xl/"+path;
 if(!/^xl\/worksheets\/[A-Za-z0-9_-]+\.xml$/.test(path))fail("Trang tính đầu tiên không được hỗ trợ.");
 const sheet=await read(path);
 const shared=await read("xl/sharedStrings.xml",false);
 const ss=shared?nodes(shared,"si").map(si=>nodes(si,"t").map(n=>n.textContent).join("")):[];
 const xstyles=await read("xl/styles.xml",false);
 const formats=new Map([["0","General"],["49","@"]]);
 if(xstyles)for(const f of nodes(xstyles,"numFmt"))formats.set(f.getAttribute("numFmtId"),f.getAttribute("formatCode"));
 const styles=xstyles?nodes(nodes(xstyles,"cellXfs")[0]??xml("<none/>"),"xf").map(f=>formats.get(f.getAttribute("numFmtId"))||"special"):[];
 const rows=[];let seq=0;
 for(const row of nodes(sheet,"row")){
  const rn=Number(row.getAttribute("r"))||seq+1;seq=rn;if(rn>1000){if(nodes(row,"v").length||nodes(row,"t").length)fail("Không hỗ trợ dữ liệu nằm sau dòng 1000.");continue;}
  const vals=[];for(const c of nodes(row,"c")){
   const m=/^([A-Z]+)[0-9]+$/.exec(c.getAttribute("r")||"");if(!m)continue;
   let col=0;for(const ch of m[1])col=26*col+ch.charCodeAt(0)-64;
   if(col>100)continue;
   vals[col-1]=cellText(c,ss,styles);
  }rows[rn-1]=vals;
 }
 return Array.from(rows,r=>r||[]);
}
window.NtbAdminSheet=Object.freeze({fromText:text=>entries(csvRows(text)),async fromFile(file){
 if(!file.size||file.size>MAX_FILE)fail("Tệp phải có dữ liệu và không quá 4 MB.");
 if(/\.xlsx$/i.test(file.name))return entries(await xlsxRows(await file.arrayBuffer()));
 if(!/\.(csv|tsv)$/i.test(file.name))fail("Chỉ hỗ trợ CSV, TSV hoặc XLSX; hãy lưu lại tệp Excel cũ thành XLSX.");
 let text=await file.text();if(text.includes("\uFFFD"))fail("Hãy lưu tệp dưới dạng CSV UTF-8 để giữ tiếng Việt.");
 return entries(csvRows(text));
}});
})();