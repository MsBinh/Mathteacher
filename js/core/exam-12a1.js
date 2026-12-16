/* NTB DIGITAL: adapters for the 8 approved static 12A1 files only. */
(() => {
  "use strict";
  function approved(e) {
    const m = /^DE(0[1-8])_12A1_HK1_12$/.exec(e?.id ?? "");
    return Boolean(m && e.file === "JSON_20DE_12A1_2026/DE" + m[1] + "_12A1_HK1_12_verified.json");
  }
  const image = /^data\/im\/DE0[1-8]_A1_HK1_12_C(?:[1-9]|1[0-9]|2[0-2])\.png$/;
  const esc = s => String(s).replace(/[&<>"']/g,c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const optionPairs = value => Object.entries(value ?? {}).sort(([a],[b])=>a.localeCompare(b));
  function normalize(raw) {
    if(!Array.isArray(raw)||raw.length!==22) throw Error("Đề 12A1 phải có đúng 22 câu.");
    return raw.map((q,i)=>{
      const expected=i<12?"multiple_choice":i<16?"true_false":"short_answer";
      if(q?.type!==expected||String(q.id)!==String(i+1)||typeof q.text!=="string"||!q.text.trim())throw Error("Sai cấu trúc ở câu "+(i+1)+".");
      if(q.image&&!image.test(q.image))throw Error("Đường dẫn hình không hợp lệ ở câu "+(i+1)+".");
      if(expected==="true_false"){
        const keys=String(q.correct).split(",").map(k=>k.trim().toUpperCase());
        const st=optionPairs(q.options);
        if(keys.length!==4||keys.some(k=>!["T","F","Đ","S"].includes(k))||st.length!==4||st.some(([k,v],j)=>k!=="ABCD"[j]||typeof v!=="string"||!v.trim()))throw Error("Sai nhóm Đúng/Sai ở câu "+(i+1)+".");
        return {...q,statements:st.map(([,content],j)=>({key:"abcd"[j],content,answer:["T","Đ"].includes(keys[j])}))};
      }
      if(expected==="multiple_choice"){
        const st=optionPairs(q.options);
        if(st.length!==4||st.some(([k,v],j)=>k!=="ABCD"[j]||typeof v!=="string"||!v.trim())||!st.some(([k])=>k===q.correct))throw Error("Sai phương án ở câu "+(i+1)+".");
      } else if(q.correct==null||!String(q.correct).trim())throw Error("Thiếu đáp án ở câu "+(i+1)+".");
      return q;
    });
  }
  function quizExam(raw, entry, bankBase) {
    const questions=normalize(raw).map(q=>{
      const content=q.text+(q.image?'<img loading="lazy" alt="Hình minh họa" src="'+esc(new URL(q.image,bankBase).href)+'">':"");
      const base={id:q.id,content,explanation:q.solution??"",points:q.type==="true_false"?1:q.type==="short_answer"?0.5:0.25};
      if(q.type==="true_false")return {...base,type:"true_false",statements:q.statements};
      if(q.type==="short_answer")return {...base,type:"short_answer",answer:String(q.correct)};
      return {...base,type:"single",options:optionPairs(q.options).map(([key,content])=>({key,content})),answer:q.correct};
    });
    return {id:"custom_12a1_"+entry.id,title:entry.name,subject:"Toán",questions};
  }
  function openQuiz(raw,entry,bankBase,slideUrl) {
    if(!approved(entry))throw Error("Đề này không thuộc 8 đề 12A1 đang thí điểm.");
    const exam=quizExam(raw,entry,bankBase);
    localStorage.setItem("quizslide_exam_"+exam.id,JSON.stringify(exam));
    const url=new URL(slideUrl,location.href);
    url.searchParams.set("examId",exam.id);
    location.href=url.href;
  }
  // Dữ liệu gốc đã được phê duyệt; chấm cộng mỗi ý Đúng/Sai 0,25 điểm.
  function makeLmsQuestionRows(questions) {
  if (questions.length !== 22 ||
      questions.slice(0,12).some(q => q.type !== "multiple_choice") ||
      questions.slice(12,16).some(q => q.type !== "true_false" || q.statements?.length !== 4) ||
      questions.slice(16).some(q => q.type !== "short_answer"))
    throw new Error("Tệp không theo cấu trúc 12 trắc nghiệm, 4 đúng/sai, 6 trả lời ngắn.");
  return questions.flatMap((q, i) => {
    const id = "q" + (i + 1);
    const stem = q.text || q.content;
    const images = (Array.isArray(q.image) ? q.image : [q.image])
      .filter(p => typeof p === "string" && /^data\/im\/DE0[1-8]_A1_HK1_12_C(?:[1-9]|1[0-9]|2[0-2])\.png$/.test(p))
      .map(p => "[Hình: " + p + "]");
    const text = [stem, ...images].join("\n");
    const skill = typeof q.skill === "string" ? q.skill : "";
    if (q.type === "multiple_choice") {
      const pairs = optionPairs(q.options);
      const idx = pairs.findIndex(([key]) => key === q.correct);
      if (pairs.length !== 4 || idx < 0) throw new Error("Phương án không hợp lệ ở câu " + (i + 1) + ".");
      return [{ id, text, kind:"choice", skill, points:0.25, opt:pairs.map(([,v]) => v), key:String(idx) }];
    }
    if (q.type === "true_false") {
      return q.statements.map((st, j) => {
        const letter = "abcd"[j];
        return { id:id + letter, text:(j === 0 ? text : stem) + "\n" + (i+1) + letter + ") " + st.content,
          kind:"tf", skill, points:0.25, opt:["Đúng","Sai"], key:String(st.answer) };
      });
    }
    return [{ id, text, kind:"short", skill, points:0.5, key:String(q.correct) }];
  });
}
  window.NtbExam12A1=Object.freeze({approved,normalize,toLms:raw=>makeLmsQuestionRows(normalize(raw)),quizExam,openQuiz});
})();
