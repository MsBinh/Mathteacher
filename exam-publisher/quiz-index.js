(() => {
  const api=window.WebMrBinhPublished, section=document.getElementById('publishedExams');
  if(!api||!section||(!api.publicUrl&&!api.adminUrl))return;
  section.hidden=false;
  const status=document.getElementById('publishedStatus'), list=document.getElementById('publishedList');
  const admin=document.getElementById('publishedAdmin');
  if(api.adminUrl){admin.href=api.adminUrl;admin.hidden=false;}
  if(!api.publicUrl){status.textContent='Kho đề chưa kết nối. Đề có sẵn bên dưới vẫn mở được.';return;}
  status.textContent='Đang nạp đề đã công bố…';
  const search=document.getElementById('publishedSearch');search.hidden=false;
  const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
  api.list().then(rows=>{
    function render(){
      list.replaceChildren();
      const term=fold(search.value.trim());
      const visible=rows.filter(x=>fold(x.title+' '+x.group+' '+x.id).includes(term));
      status.textContent=visible.length?visible.length+' đề':(rows.length?'Không có đề khớp từ khóa.':'Chưa có đề mới công bố.');
      for(const x of visible){
        const li=document.createElement('li'), a=document.createElement('a'), small=document.createElement('small');
        a.href='./slide.html?examId='+encodeURIComponent(x.id);a.textContent=x.title;
        small.textContent=x.group+' · '+x.count+' câu';li.append(a,small);list.append(li);
      }
    }
    search.addEventListener('input',render);render();
  }).catch(()=>{status.textContent='Chưa tải được đề mới. Các đề có sẵn bên dưới vẫn dùng được.';});
})();
