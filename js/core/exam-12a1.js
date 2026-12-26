/* NTB DIGITAL: adapters for the approved static 12A1 files only. */
(() => {
  "use strict";
  function approved(e) {
    if (/^HKI_PV0[1-3]_12A1_HK1_12$/.test(e?.id ?? "")) {
      const suffix = e.version === 2 ? "_v2_verified.json" : (e.version == null || e.version === 1) ? "_verified.json" : "";
      return Boolean(suffix && e.file === "JSON_03DE_CHUAN_HKI_2026/" + e.id + suffix);
    }
    const m = /^DE((?:0[1-9]|1[0-9]|20))_12A1_HK1_12$/.exec(e?.id ?? "");
    return Boolean(m && e.file === "JSON_20DE_12A1_2026/DE" + m[1] + "_12A1_HK1_12_verified.json");
  }
  const releases = Object.freeze([{"id":"HKI_PV01_12A1_HK1_12","name":"Đề chuẩn 01 – Toán 12 HKI | Chỉ gồm Chương 1 và bài Tọa độ của vectơ trong không gian","file":"JSON_03DE_CHUAN_HKI_2026/HKI_PV01_12A1_HK1_12_v2_verified.json","version":2,"releaseFile":"releases/12a1/v2/HKI_PV01_12A1_HK1_12.json","scope":"Chỉ gồm Chương 1 và bài Tọa độ của vectơ trong không gian"},{"id":"HKI_PV02_12A1_HK1_12","name":"Đề chuẩn 02 – Toán 12 HKI | Chỉ gồm Chương 1 và bài Tọa độ của vectơ trong không gian","file":"JSON_03DE_CHUAN_HKI_2026/HKI_PV02_12A1_HK1_12_v2_verified.json","version":2,"releaseFile":"releases/12a1/v2/HKI_PV02_12A1_HK1_12.json","scope":"Chỉ gồm Chương 1 và bài Tọa độ của vectơ trong không gian"},{"id":"HKI_PV03_12A1_HK1_12","name":"Đề chuẩn 03 – Toán 12 HKI | Chỉ gồm Chương 1 và bài Tọa độ của vectơ trong không gian","file":"JSON_03DE_CHUAN_HKI_2026/HKI_PV03_12A1_HK1_12_v2_verified.json","version":2,"releaseFile":"releases/12a1/v2/HKI_PV03_12A1_HK1_12.json","scope":"Chỉ gồm Chương 1 và bài Tọa độ của vectơ trong không gian"},{"id":"DE01_12A1_HK1_12","name":"Đề 01 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE01_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE01_12A1_HK1_12.json"},{"id":"DE02_12A1_HK1_12","name":"Đề 02 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE02_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE02_12A1_HK1_12.json"},{"id":"DE03_12A1_HK1_12","name":"Đề 03 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE03_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE03_12A1_HK1_12.json"},{"id":"DE04_12A1_HK1_12","name":"Đề 04 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE04_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE04_12A1_HK1_12.json"},{"id":"DE05_12A1_HK1_12","name":"Đề 05 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE05_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE05_12A1_HK1_12.json"},{"id":"DE06_12A1_HK1_12","name":"Đề 06 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE06_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE06_12A1_HK1_12.json"},{"id":"DE07_12A1_HK1_12","name":"Đề 07 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE07_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE07_12A1_HK1_12.json"},{"id":"DE08_12A1_HK1_12","name":"Đề 08 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE08_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE08_12A1_HK1_12.json"},{"id":"DE09_12A1_HK1_12","name":"Đề 09 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE09_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE09_12A1_HK1_12.json"},{"id":"DE10_12A1_HK1_12","name":"Đề 10 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE10_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE10_12A1_HK1_12.json"},{"id":"DE11_12A1_HK1_12","name":"Đề 11 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE11_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE11_12A1_HK1_12.json"},{"id":"DE12_12A1_HK1_12","name":"Đề 12 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE12_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE12_12A1_HK1_12.json"},{"id":"DE13_12A1_HK1_12","name":"Đề 13 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE13_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE13_12A1_HK1_12.json"},{"id":"DE14_12A1_HK1_12","name":"Đề 14 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE14_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE14_12A1_HK1_12.json"},{"id":"DE15_12A1_HK1_12","name":"Đề 15 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE15_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE15_12A1_HK1_12.json"},{"id":"DE16_12A1_HK1_12","name":"Đề 16 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE16_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE16_12A1_HK1_12.json"},{"id":"DE17_12A1_HK1_12","name":"Đề 17 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE17_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE17_12A1_HK1_12.json"},{"id":"DE18_12A1_HK1_12","name":"Đề 18 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE18_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE18_12A1_HK1_12.json"},{"id":"DE19_12A1_HK1_12","name":"Đề 19 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE19_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE19_12A1_HK1_12.json"},{"id":"DE20_12A1_HK1_12","name":"Đề 20 - Ôn tập cuối HK1 Toán 12 (12A1)","file":"JSON_20DE_12A1_2026/DE20_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/DE20_12A1_HK1_12.json"}].map(Object.freeze));
  const previousReleases = Object.freeze([{"id":"HKI_PV01_12A1_HK1_12","name":"Đề chuẩn 01 – Toán 12 HKI | Chỉ gồm Chương 1 và bài Tọa độ của vectơ trong không gian","file":"JSON_03DE_CHUAN_HKI_2026/HKI_PV01_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/HKI_PV01_12A1_HK1_12.json","scope":"Chỉ gồm Chương 1 và bài Tọa độ của vectơ trong không gian"},{"id":"HKI_PV02_12A1_HK1_12","name":"Đề chuẩn 02 – Toán 12 HKI | Chỉ gồm Chương 1 và bài Tọa độ của vectơ trong không gian","file":"JSON_03DE_CHUAN_HKI_2026/HKI_PV02_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/HKI_PV02_12A1_HK1_12.json","scope":"Chỉ gồm Chương 1 và bài Tọa độ của vectơ trong không gian"},{"id":"HKI_PV03_12A1_HK1_12","name":"Đề chuẩn 03 – Toán 12 HKI | Chỉ gồm Chương 1 và bài Tọa độ của vectơ trong không gian","file":"JSON_03DE_CHUAN_HKI_2026/HKI_PV03_12A1_HK1_12_verified.json","version":1,"releaseFile":"releases/12a1/v1/HKI_PV03_12A1_HK1_12.json","scope":"Chỉ gồm Chương 1 và bài Tọa độ của vectơ trong không gian"}]);
  const catalogOrder = (a, b) => releases.findIndex(e => e.id === a.id) - releases.findIndex(e => e.id === b.id);
  const looksLike12A1 = id => /_12A1_HK1_12$/i.test(String(id ?? ""));
  function release(id, version) {
    const found = version === undefined
      ? releases.find(e => e.id === id)
      : [...releases, ...previousReleases].find(e => e.id === id && String(e.version) === String(version));
    if (!found) throw Error("Không có bản được công bố cho mã đề và phiên bản này.");
    return found;
  }
  function query(params) {
    const ids = [...params.getAll("examId"), ...params.getAll("exam_id")];
    const versions = params.getAll("version");
    if (!ids.length) {
      if (versions.length) throw Error("Thiếu mã đề cho phiên bản được chọn.");
      return null;
    }
    if (ids.length !== 1 || versions.length > 1) throw Error("Mã đề hoặc phiên bản bị khai báo lặp.");
    return release(ids[0], versions.length ? versions[0] : undefined);
  }
  function link(url, entry, base) {
    const u = new URL(url, base);
    u.searchParams.set("examId", entry.id);
    u.searchParams.set("version", String(entry.version));
    return u.href;
  }
  async function loadRelease(entry, bankBase) {
    const e = release(entry.id, entry.version);
    const res = await fetch(new URL(e.releaseFile, bankBase));
    if (!res.ok) throw Error("Không tải được đề " + e.id + " bản v" + e.version + " (HTTP " + res.status + ").");
    return normalize(await res.json());
  }
  const image = /^data\/im\/DE(?:0[1-9]|1[0-9]|20)_A1_HK1_12_C(?:[1-9]|1[0-9]|2[0-2])\.png$/;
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
      const base={id:q.id,content,explanation:q.solution??"",presentation:q.presentation,points:q.type==="true_false"?1:q.type==="short_answer"?0.5:0.25};
      if(q.type==="true_false")return {...base,type:"true_false",statements:q.statements};
      if(q.type==="short_answer")return {...base,type:"short_answer",answer:String(q.correct)};
      return {...base,type:"single",options:optionPairs(q.options).map(([key,content])=>({key,content})),answer:q.correct};
    });
    return {id:entry.id+"_v"+(entry.version??1),title:entry.name+" · v"+(entry.version??1),subject:"Toán",questions};
  }
  function openQuiz(raw,entry,bankBase,slideUrl) {
    location.href=link(slideUrl,release(entry.id,entry.version),location.href);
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
      .filter(p => typeof p === "string" && /^data\/im\/DE(?:0[1-9]|1[0-9]|20)_A1_HK1_12_C(?:[1-9]|1[0-9]|2[0-2])\.png$/.test(p))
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
        return { id:id + letter, text:text + "\n" + (i+1) + letter + ") " + st.content,
          kind:"tf", skill, points:0.25, opt:["Đúng","Sai"], key:String(st.answer) };
      });
    }
    return [{ id, text, kind:"short", skill, points:0.5, key:String(q.correct) }];
  });
}
  window.NtbExam12A1=Object.freeze({approved,releases,catalogOrder,release,looksLike12A1,query,link,loadRelease,normalize,toLms:raw=>makeLmsQuestionRows(normalize(raw)),quizExam,openQuiz});
})();

