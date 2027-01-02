'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WebttsSharedRoute = factory();
})(globalThis, function () {
  const shared = 'https://thcsthpttrantruongsinh.edu.vn/lop-hoc-so/';
  function destination(search) {
    const params = new URLSearchParams(search || '');
    // Preserve the existing private Hub integration in the legacy application.
    if (params.get('from') === 'ntb-hub') return 'lms-legacy.html' + (search || '');
    if (params.get('legacy') === '1') return 'lms-legacy.html';
    if (params.get('stay') === '1') return null;
    const join = params.get('join');
    if (join != null) {
      const code = join.trim().toUpperCase().replace(/\s+/g, '');
      if (!/^[A-Z0-9_-]{6,40}$/.test(code)) return null;
      return shared + '?join=' + encodeURIComponent(code);
    }
    return shared;
  }
  return { shared, destination };
});
