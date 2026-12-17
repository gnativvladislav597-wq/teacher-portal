(function () {
  const MAX = 10 * 1024 * 1024;
  const $ = id => document.getElementById(id);
  let list = window.SITE_MEDIA || [];
  const db = new Promise((ok, no) => {
    const r = indexedDB.open('SITE_MEDIA', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('s');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const store = mode => db.then(d => d.transaction('s', mode).objectStore('s'));
  const readFile = f => new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => no(r.error);
    r.readAsDataURL(f);
  });
  function fileUrl(data) {
    const [head, body] = data.split(',');
    const bytes = Uint8Array.from(atob(body), c => c.charCodeAt(0));
    return URL.createObjectURL(new Blob([bytes], { type: head.slice(5).split(';')[0] }));
  }

  function embed(u) {
    let m;
    if ((m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/))) return 'https://www.youtube.com/embed/' + m[1];
    if ((m = u.match(/docs\.google\.com\/presentation\/d\/([\w-]+)/))) return 'https://docs.google.com/presentation/d/' + m[1] + '/embed';
    if ((m = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/))) return 'https://drive.google.com/file/d/' + m[1] + '/preview';
    return '';
  }
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
  const isTeacher = () => { try { return state.currentUser?.role === 'teacher'; } catch (e) { return false; } };
  function save() {
    render();
    renderMaterials();
    store('readwrite').then(s => s.put(list, 'list')).catch(() => alert('Браузер не зміг зберегти. Натисніть «Зберегти для сайту» зараз.'));
  }

  function render() {
    const grid = $('media-grid');
    grid.replaceChildren();
    if (!list.length) grid.append(el('p', 'text-sm text-slate-400 italic', 'Презентацій і відео поки немає'));
    list.filter(x => !x.topic).forEach(x => grid.append(itemCard(x)));
    $('media-form').hidden = !isTeacher();
  }

  function itemCard(x) {
      const card = el('div', 'bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2');
      card.append(el('h3', 'font-bold text-slate-900', x.title), el('p', 'text-xs text-slate-500', x.subject + ' • ' + x.kind));
      const src = embed(x.url || '');
      if (src) {
        const f = el('iframe', 'w-full rounded-xl');
        Object.assign(f, { src, title: x.title, allowFullscreen: true, loading: 'lazy' });
        f.style.aspectRatio = '16/9';
        card.append(f);
      }
      const a = el('a', 'text-sm text-blue-700 underline', x.data ? 'Завантажити ' + x.file : 'Відкрити');
      if (x.data) Object.assign(a, { href: fileUrl(x.data), download: x.file });
      else Object.assign(a, { href: x.url, target: '_blank', rel: 'noopener' });
      card.append(a);
      if (x.data && /\.pdf$/i.test(x.file)) {
        const view = el('a', 'ml-4 text-sm text-blue-700 underline', 'Переглянути');
        Object.assign(view, { href: fileUrl(x.data), target: '_blank' });
        card.append(view);
      }
      if (isTeacher()) {
        const del = el('button', 'ml-4 text-sm text-red-600', 'Видалити');
        del.onclick = () => { list.splice(list.indexOf(x), 1); save(); };
        card.append(del);
      }
      return card;
  }

  async function addFile(file, item) {
    if (!/\.(pdf|docx?|pptx?|ppsx)$/i.test(file.name)) return alert('Можна прикріпити Word, PDF або PowerPoint.');
    if (file.size > MAX) return alert('Файл більший за 10 МБ. Завантажте його на Google Диск і вставте посилання.');
    list.push({ ...item, file: file.name, data: await readFile(file) });
    save();
    return true;
  }

  window.attachToCard = (card, topic) => {
    const box = el('div', 'mt-3 space-y-2');
    box.onclick = e => e.stopPropagation();
    list.filter(x => x.topic === topic).forEach(x => box.append(itemCard(x)));
    if (isTeacher()) {
      const label = el('label', 'block text-xs font-bold', '📎 Прикріпити Word, PDF, презентацію: ');
      const input = Object.assign(el('input', 'block w-full text-xs'), { type: 'file', accept: '.pdf,.doc,.docx,.ppt,.pptx,.ppsx' });
      input.onchange = () => input.files[0] && addFile(input.files[0], { topic, title: input.files[0].name, subject: 'Лекція', kind: 'Файл' });
      label.append(input);
      const video = el('button', 'text-xs font-bold text-blue-700 underline', '▶ Додати відео з YouTube');
      video.onclick = () => {
        const url = (prompt('Посилання на відео з YouTube:') || '').trim();
        if (!url) return;
        if (!embed(url).includes('youtube')) return alert('Це не схоже на посилання YouTube.');
        list.push({ topic, url, title: 'Відео до лекції', subject: 'Лекція', kind: 'Відео' });
        save();
      };
      box.append(label, video);
    }
    card.append(box);
  };

  document.addEventListener('DOMContentLoaded', () => {
    $('media-form').onsubmit = async e => {
      e.preventDefault();
      const url = $('media-url').value.trim();
      const file = $('media-file').files[0];
      if (!file && !/^https?:\/\//i.test(url)) return alert('Прикріпіть файл або вставте посилання, що починається з https://');
      const item = { title: $('media-title').value.trim(), subject: $('media-subject').value, kind: $('media-kind').value };
      if (file) { if (!await addFile(file, item)) return; }
      else { list.push({ ...item, url }); save(); }
      e.target.reset();
    };
    $('media-export').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['window.SITE_MEDIA = ' + JSON.stringify(list) + ';\n'], { type: 'text/javascript' }));
      a.download = 'media-data.js';
      a.click();
    };
    store('readonly').then(s => { const r = s.get('list'); r.onsuccess = () => { if (r.result) { list = r.result; render(); renderMaterials(); } }; }).catch(() => {});
    render();
    document.addEventListener('click', () => setTimeout(() => { $('media-form').hidden === isTeacher() && render(); }, 100));
    document.addEventListener('submit', () => setTimeout(render, 100));
  });
})();
