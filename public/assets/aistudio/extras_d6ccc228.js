(function () {
  const GLOSSARY = [
    ['HTML', 'Мова розмітки, що описує структуру вебсторінки.'],
    ['CSS', 'Мова стилів, що задає вигляд вебсторінки.'],
    ['JavaScript', 'Мова програмування, що робить сторінку інтерактивною.'],
    ['DOM', 'Об’єктна модель документа: дерево елементів сторінки.'],
    ['Адаптивний дизайн', 'Підхід, за якого сторінка підлаштовується під розмір екрана.'],
    ['Алгоритм', 'Скінченна послідовність кроків для розв’язання задачі.'],
    ['IP-адреса', 'Числовий ідентифікатор пристрою в мережі.'],
    ['Фішинг', 'Шахрайство для викрадення паролів та інших даних.'],
    ['База даних', 'Упорядкований набір даних, що зберігається разом.'],
    ['СУБД', 'Програмна система для створення й керування базами даних.'],
    ['Первинний ключ', 'Поле або набір полів, що однозначно визначає запис.'],
    ['Зовнішній ключ', 'Поле, що посилається на ключ іншої таблиці.'],
    ['Нормалізація', 'Упорядкування таблиць для зменшення надлишковості даних.'],
    ['SQL', 'Мова запитів до реляційних баз даних.'],
    ['База знань', 'Набір фактів і правил для виведення нових знань.']
  ];
  const SEED = `CREATE TABLE groups(id INTEGER PRIMARY KEY, name TEXT);
    CREATE TABLE students(id INTEGER PRIMARY KEY, name TEXT, group_id INTEGER REFERENCES groups(id), score INTEGER);
    INSERT INTO groups VALUES (1,'К-31'),(2,'ВП-21');
    INSERT INTO students VALUES (1,'Студент А',1,92),(2,'Студент Б',1,78),(3,'Студент В',2,85),(4,'Студент Г',2,64);`;
  const TASKS = [
    ['Виведіть усіх студентів', 'SELECT * FROM students;'],
    ['Студенти з балом 80 і вище', 'SELECT name, score FROM students WHERE score >= 80;'],
    ['З’єднайте студентів із групами', 'SELECT s.name, g.name AS grp FROM students s JOIN groups g ON g.id = s.group_id;'],
    ['Середній бал кожної групи', 'SELECT group_id, AVG(score) FROM students GROUP BY group_id;']
  ];
  const $ = id => document.getElementById(id);
  const el = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text || '', className: cls || '' });
  const load = src => new Promise((ok, no) => {
    const s = Object.assign(el('script'), { src, onload: ok, onerror: () => { s.remove(); no(); } });
    document.head.append(s);
  });
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/';

  function glossary() {
    const q = $('gl-search').value.toLowerCase();
    const found = GLOSSARY.filter(([t, d]) => (t + ' ' + d).toLowerCase().includes(q));
    $('gl-list').replaceChildren(...found.flatMap(([t, d]) => [el('dt', t, 'font-bold mt-2'), el('dd', d, 'text-sm')]));
    if (!found.length) $('gl-list').append(el('dd', 'Нічого не знайдено', 'text-sm italic'));
  }

  async function runSql() {
    const out = $('sql-out');
    out.textContent = 'Виконується…';
    let db;
    try {
      if (!window.initSqlJs) await load(CDN + 'sql.js/1.10.3/sql-wasm.js');
      const SQL = await initSqlJs({ locateFile: f => CDN + 'sql.js/1.10.3/' + f });
      db = new SQL.Database();
      db.run(SEED);
      const res = db.exec($('sql-code').value);
      out.replaceChildren();
      if (!res.length) out.textContent = 'Запит виконано, рядків для показу немає.';
      res.forEach(r => {
        const table = el('table', '', 'border-collapse mb-3');
        [r.columns, ...r.values].forEach((row, i) => {
          const tr = table.insertRow();
          row.forEach(v => tr.append(el(i ? 'td' : 'th', String(v ?? 'NULL'), 'border border-slate-300 px-3 py-1')));
        });
        out.append(table);
      });
    } catch (e) {
      out.textContent = e ? 'Помилка: ' + e.message : 'Не вдалося завантажити тренажер. Перевірте інтернет.';
    } finally { db?.close(); }
  }

  async function makeQr() {
    const base = $('qr-url').value.trim().split('#')[0];
    if (!/^https?:\/\//i.test(base)) return alert('Вставте адресу опублікованого сайту (https://…).');
    try { if (!window.QRCode) await load(CDN + 'qrcodejs/1.0.0/qrcode.min.js'); }
    catch (e) { return alert('Не вдалося завантажити генератор QR. Перевірте інтернет.'); }
    $('qr-list').replaceChildren(...[...document.querySelectorAll('#disciplines details')].map((d, i) => {
      const fig = el('figure', '', 'bg-white p-3 rounded-xl text-center'), box = el('div');
      new QRCode(box, { text: base + '#d' + (i + 1), width: 160, height: 160 });
      fig.append(box, el('figcaption', d.querySelector('summary').textContent, 'text-xs text-slate-800 mt-2'));
      return fig;
    }));
  }

  function openFromHash() {
    const m = location.hash.match(/^#d(\d)$/);
    const d = m && document.querySelectorAll('#disciplines details')[m[1] - 1];
    if (!d) return;
    switchTab('materials');
    d.open = true;
    d.scrollIntoView();
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('gl-search').oninput = glossary;
    $('sql-run').onclick = runSql;
    $('qr-make').onclick = makeQr;
    $('sql-task').append(...TASKS.map(([t], i) => new Option(t, i)));
    $('sql-task').onchange = () => { $('sql-code').value = TASKS[$('sql-task').value][1]; };
    $('sql-task').onchange();
    if (location.protocol.startsWith('http')) $('qr-url').value = location.href.split('#')[0];
    glossary();
    setTimeout(openFromHash, 100);
    addEventListener('hashchange', openFromHash);
  });
})();
