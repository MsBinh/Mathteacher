'use strict';
(function () {
  const target = window.WebttsSharedRoute.destination(window.location.search);
  if (!target) {
    const note = document.getElementById('notice');
    if (note) note.textContent = 'Chọn nút vào lớp học chung hoặc mở phiên bản cũ. Kiểm tra lại mã mời nếu liên kết không hợp lệ.';
    return;
  }
  const open = document.getElementById('open');
  if (open) open.href = target;
  window.location.replace(target);
})();
