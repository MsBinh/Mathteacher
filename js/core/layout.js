(() => {
  const mount=document.querySelector("[data-ntb-nav]");
  if (!mount) return;
  const root=new URL("../../",document.currentScript.src);
  for(const [label,path] of [["NTB DIGITAL","index.html"],["Ngân hàng đề","nganhangde12.html"],["QuizSlide","quiz-slide/index.html"],["Bài giảng","lms.html"],["Kiểm tra online","app/thu-nghiem.html?mode=online"]]){
    const link=document.createElement("a"); link.textContent=label; link.href=new URL(path,root); mount.append(link);
  }
  const footer=document.querySelector("[data-ntb-footer]");
  if(footer)footer.textContent="NTB DIGITAL · Khu vực thí điểm độc lập";
})();