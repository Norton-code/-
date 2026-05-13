(function() {
  'use strict';

  const toast = document.getElementById('toast');

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2200);
  }

  document.addEventListener('submit', function(e) {
    const form = e.target;
    if (form.action && form.action.includes('/bookshelf/add/')) {
      e.preventDefault();
      fetch(form.action, {
        method: 'POST',
        headers: { 'Accept': 'application/json' }
      })
      .then(r => {
        if (r.status === 409) {
          showToast('这本书已经在书架里了');
          return;
        }
        if (!r.ok) {
          showToast('操作失败');
          return;
        }
        showToast('已加入书架');
        setTimeout(() => location.reload(), 500);
      })
      .catch(() => showToast('网络错误'));
    }
  });

  const searchInput = document.querySelector('.filter-bar input[name="q"]');
  if (searchInput) {
    let debounceTimer;
    searchInput.addEventListener('input', function() {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        searchInput.closest('form').submit();
      }, 400);
    });
  }
})();
