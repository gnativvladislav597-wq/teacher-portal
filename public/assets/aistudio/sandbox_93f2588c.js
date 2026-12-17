/* ===== Code Sandbox: автозбереження, консоль, REPL, шаблони, надсилання викладачу ===== */
(function () {
    const $ = id => document.getElementById(id);
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const toast = (m, t) => { try { showToast(m, t || 'info'); } catch (e) {} };
    const FIELDS = ['html', 'css', 'js'];

    /* ---------- Шаблони ---------- */
    const TPL = {
        flexbox: { title: 'Flexbox Layout Card',
            html: '<div class="row">\n  <div class="card green">Card 1</div>\n  <div class="card blue">Card 2</div>\n  <div class="card amber">Card 3</div>\n</div>',
            css: 'body { font-family: sans-serif; padding: 20px; }\n.row { display: flex; gap: 10px; flex-wrap: wrap; }\n.card { flex: 1 1 120px; color: white; padding: 15px; border-radius: 8px; }\n.green { background: #10b981; } .blue { background: #3b82f6; } .amber { background: #f59e0b; }',
            js: 'console.log("Flexbox Sandbox Template loaded!");' },
        counter: { title: 'JS Interactive Counter',
            html: '<h2>Interactive Counter</h2>\n<button id="btn">Click me: 0</button>',
            css: 'body { font-family: sans-serif; padding: 20px; }\nbutton { padding: 10px 20px; font-size: 16px; background: #2563eb; color: white; border: none; border-radius: 8px; cursor: pointer; }',
            js: 'let count = 0;\nconst btn = document.getElementById("btn");\nbtn.onclick = () => {\n  count++;\n  btn.innerText = "Click me: " + count;\n  console.log("Counter value: " + count);\n};' },
        dom: { title: 'DOM Dynamic List',
            html: '<h2>Список завдань</h2>\n<form id="f"><input id="inp" placeholder="Нове завдання" autocomplete="off"> <button>Додати</button></form>\n<ul id="list"></ul>',
            css: 'body { font-family: sans-serif; padding: 20px; }\nli { cursor: pointer; padding: 4px 0; }\nli.done { text-decoration: line-through; color: #94a3b8; }',
            js: 'const list = document.getElementById("list");\ndocument.getElementById("f").addEventListener("submit", e => {\n  e.preventDefault();\n  const inp = document.getElementById("inp");\n  const text = inp.value.trim();\n  if (!text) return;\n  const li = document.createElement("li");\n  li.textContent = text;\n  li.onclick = () => li.classList.toggle("done");\n  list.appendChild(li);\n  console.log("Додано:", text);\n  inp.value = "";\n});' },
        fetch: { title: 'Async Fetch API Data Loader',
            html: '<h2>Користувачі</h2>\n<button id="load">Завантажити</button>\n<p id="status"></p>\n<ul id="users"></ul>',
            css: 'body { font-family: sans-serif; padding: 20px; }\nbutton { padding: 8px 16px; }',
            js: 'const status = document.getElementById("status");\ndocument.getElementById("load").onclick = async () => {\n  status.textContent = "Завантаження...";\n  try {\n    const res = await fetch("https://jsonplaceholder.typicode.com/users?_limit=5");\n    if (!res.ok) throw new Error("HTTP " + res.status);\n    const users = await res.json();\n    document.getElementById("users").innerHTML = users.map(u => `<li>${u.name} — ${u.email}</li>`).join("");\n    status.textContent = "Готово: " + users.length;\n    console.log("Отримано користувачів:", users.length);\n  } catch (err) {\n    status.textContent = "Помилка";\n    console.error("Не вдалося завантажити:", err.message);\n  }\n};' },
        canvas: { title: 'Canvas Particle Animation',
            html: '<canvas id="c" width="480" height="300"></canvas>',
            css: 'body { margin: 0; background: #0f172a; } canvas { display: block; max-width: 100%; }',
            js: 'const c = document.getElementById("c"), ctx = c.getContext("2d");\nconst dots = Array.from({ length: 60 }, () => ({\n  x: Math.random() * c.width, y: Math.random() * c.height,\n  vx: (Math.random() - .5) * 2, vy: (Math.random() - .5) * 2, r: 2 + Math.random() * 3\n}));\nfunction frame() {\n  ctx.fillStyle = "rgba(15,23,42,.25)";\n  ctx.fillRect(0, 0, c.width, c.height);\n  for (const d of dots) {\n    d.x = (d.x + d.vx + c.width) % c.width;\n    d.y = (d.y + d.vy + c.height) % c.height;\n    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7);\n    ctx.fillStyle = "hsl(" + (d.x / c.width * 360) + ",80%,60%)"; ctx.fill();\n  }\n  requestAnimationFrame(frame);\n}\nframe();\nconsole.log("Canvas animation started");' },
        grid: { title: 'CSS Grid Responsive Gallery',
            html: '<div class="gallery">\n  <div>1</div><div>2</div><div>3</div><div>4</div><div>5</div><div>6</div>\n</div>',
            css: 'body { font-family: sans-serif; padding: 16px; }\n.gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 10px; }\n.gallery div { background: #6366f1; color: #fff; height: 90px; border-radius: 10px; display: grid; place-items: center; font-weight: 700; }',
            js: 'console.info("Змінюйте ширину перегляду кнопками 📱 / 💻 над попереднім переглядом");' },
        blank: { title: '', html: '', css: '', js: '' }
    };

    /* ---------- Стан ---------- */
    let tpl = 'flexbox', viewing = null, runId = 0, saveTimer = null, runTimer = null;
    const read = () => ({ html: $('sandbox-html').value, css: $('sandbox-css').value, js: $('sandbox-js').value });
    const write = (c) => FIELDS.forEach(k => { $('sandbox-' + k).value = c[k] || ''; });
    const isDirty = () => { const t = TPL[tpl] || TPL.blank, c = read(); return FIELDS.some(k => c[k] !== t[k]); };

    function persist() {
        if (viewing) return;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
            state.sandbox = Object.assign({ tpl, title: $('sandbox-title').value }, read());
            saveStateToStorage();
        }, 400);
    }

    /* ---------- Збірка документа для iframe ---------- */
    const BOOT = `<script>(function(){
var RUN=__RUN__,OFF=__OFF__;
function send(l,t){parent.postMessage({sbx:1,run:RUN,level:l,text:t},'*');}
function fmt(v){if(v instanceof Error)return v.name+': '+v.message;if(typeof v==='string')return v;if(typeof v==='undefined')return 'undefined';if(typeof v==='function')return String(v).split('\\n')[0];try{var s=JSON.stringify(v);return s===undefined?String(v):s;}catch(e){return String(v);}}
['log','info','warn','error','debug'].forEach(function(l){var o=console[l];console[l]=function(){send(l==='debug'?'log':l,[].map.call(arguments,fmt).join(' '));o.apply(console,arguments);};});
window.addEventListener('error',function(e){var ln=e.lineno?e.lineno-OFF:0;send('error',(e.message||'Помилка')+(ln>0?' (рядок '+ln+')':''));});
window.addEventListener('unhandledrejection',function(e){send('error','Необроблений Promise: '+fmt(e.reason));});
window.addEventListener('message',function(e){if(e.source!==parent||!e.data||e.data.sbx!=='eval')return;try{send('result',fmt((0,eval)(e.data.code)));}catch(err){send('error',fmt(err));}});
window.addEventListener('load',function(){send('ready','');});
})();<\/script>`;
    function buildDoc(c, withBoot) {
        const js = c.js.replace(/<\/script/gi, '<\\/script');
        const head = '<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(($('sandbox-title') && $('sandbox-title').value) || 'Sandbox') + '</title>\n<style>\n' + c.css + '\n</style>' + (withBoot ? BOOT : '') + '</head>\n<body>\n' + c.html + '\n<script>\n';
        return { head, js, tail: '\n<\/script>\n</body></html>' };
    }

    /* ---------- Консоль ---------- */
    const LV = { log: ['text-slate-200', ''], info: ['text-sky-300', 'ℹ '], warn: ['text-amber-300', '⚠ '], error: ['text-rose-400', '✖ '], result: ['text-violet-300', '← '], input: ['text-slate-500', '> '], sys: ['text-slate-500 italic', ''] };
    function logLine(level, text) {
        const box = $('sandbox-console-logs'); if (!box) return;
        if (box.firstElementChild && box.firstElementChild.dataset.placeholder) box.innerHTML = '';
        const [cls, pre] = LV[level] || LV.log;
        const row = document.createElement('div');
        row.className = 'flex gap-2 ' + cls;
        const t = new Date().toTimeString().slice(0, 8);
        const ts = document.createElement('span'); ts.className = 'text-slate-600 shrink-0'; ts.textContent = t;
        const tx = document.createElement('span'); tx.className = 'whitespace-pre-wrap break-words min-w-0'; tx.textContent = pre + text;
        row.append(ts, tx); box.appendChild(row);
        while (box.children.length > 300) box.removeChild(box.firstChild);
        box.scrollTop = box.scrollHeight;
    }
    function setStatus(kind) {
        const el = $('sandbox-status'); if (!el) return;
        const m = { run: ['Виконується…', 'bg-amber-100 text-amber-800'], ok: ['Готово', 'bg-emerald-100 text-emerald-800'], err: ['Помилка', 'bg-rose-100 text-rose-800'], skip: ['Автозапуск призупинено', 'bg-slate-200 text-slate-700'] }[kind];
        el.textContent = m[0]; el.className = 'text-[10px] font-bold px-2 py-0.5 rounded ' + m[1];
    }

    window.addEventListener('message', e => {
        const f = $('sandbox-preview'), d = e.data;
        if (!f || e.source !== f.contentWindow || !d || d.sbx !== 1 || d.run !== runId) return;
        if (d.level === 'ready') { if ($('sandbox-status').textContent === 'Виконується…') setStatus('ok'); return; }
        if (d.level === 'error') setStatus('err');
        logLine(d.level, d.text);
    });

    /* ---------- Запуск ---------- */
    const LOOP_RE = /while\s*\(\s*(true|1)\s*\)|for\s*\(\s*;\s*;\s*\)/;
    function run(manual) {
        const f = $('sandbox-preview'); if (!f) return;
        const c = read();
        if (!manual && LOOP_RE.test(c.js)) {          // захист від зависання вкладки
            setStatus('skip'); logLine('warn', 'Схоже на нескінченний цикл — автозапуск призупинено. Запустіть вручну (Ctrl + Enter), якщо це задумано.'); return;
        }
        runId++;
        const d = buildDoc(c, true);
        const off = (d.head.replace('__RUN__', '0').replace('__OFF__', '0').match(/\n/g) || []).length;
        void f.offsetWidth;                            // примусовий reflow: розділ міг бути щойно показаний
        f.srcdoc = (d.head + d.js + d.tail).replace('__RUN__', String(runId)).replace('__OFF__', String(off));
        const box = $('sandbox-console-logs'); if (box) { box.innerHTML = ''; }
        setStatus('run');
    }
    window.runSandboxCode = function (manual) {          // викликається і з oninput (отримує подію), і з кнопки
        const isManual = manual === true;
        persist();
        clearTimeout(runTimer);
        if (isManual) { run(true); return; }
        if (!$('sandbox-autorun') || !$('sandbox-autorun').checked) { return; }
        runTimer = setTimeout(() => run(false), 500);
    };

    /* ---------- Шаблони, скидання, ініціалізація ---------- */
    function applyTemplate(key) {
        tpl = TPL[key] ? key : 'flexbox';
        write(TPL[tpl]); $('sandbox-title').value = TPL[tpl].title; $('sandbox-template-select').value = tpl;
        persist(); run(true);
    }
    window.loadSandboxTemplate = function () {
        const sel = $('sandbox-template-select'); if (!sel) return;
        if (isDirty() && !confirm('Замінити поточний код шаблоном? Незбережені зміни буде втрачено.')) { sel.value = tpl; return; }
        applyTemplate(sel.value);
    };
    window.sandboxReset = function () {
        if (isDirty() && !confirm('Скинути код до шаблону?')) return;
        applyTemplate(tpl);
    };
    window.initSandbox = function () {
        if (viewing) return;
        const s = state.sandbox;
        if (s && FIELDS.every(k => typeof s[k] === 'string')) {
            tpl = TPL[s.tpl] ? s.tpl : 'flexbox';
            write(s); $('sandbox-title').value = s.title || ''; $('sandbox-template-select').value = tpl; run(true);
        } else applyTemplate('flexbox');
    };
    window.clearSandboxConsole = function () { const b = $('sandbox-console-logs'); if (b) b.innerHTML = ''; };

    /* ---------- Адаптивний перегляд ---------- */
    window.sandboxViewport = function (w) {
        $('sandbox-preview').style.width = w;
        document.querySelectorAll('#sandbox-vp-group button').forEach(b => {
            const on = b.dataset.vp === (w === '100%' ? '100%' : w.replace('px', ''));
            b.className = 'px-2 py-0.5 ' + (on ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 hover:bg-slate-100');
            b.setAttribute('aria-pressed', String(on));
        });
    };

    /* ---------- Копіювання, завантаження ---------- */
    function fullHtml() { const d = buildDoc(read(), false); return d.head + d.js + d.tail; }
    window.sandboxCopy = function () {
        const text = fullHtml();
        const done = () => toast('Код скопійовано в буфер обміну', 'success');
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, () => toast('Не вдалося скопіювати', 'error'));
        else { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Не вдалося скопіювати', 'error'); } ta.remove(); }
    };
    window.sandboxDownload = function () {
        const name = (($('sandbox-title').value || 'sandbox').trim().replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '') || 'sandbox') + '.html';
        const url = URL.createObjectURL(new Blob([fullHtml()], { type: 'text/html;charset=utf-8' }));
        const a = document.createElement('a'); a.href = url; a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast('Файл ' + name + ' завантажено', 'success');
    };

    /* ---------- Надсилання викладачу та перегляд ---------- */
    window.submitSandboxToTeacher = function () {
        const u = state.currentUser;
        if (!u) { toast('Увійдіть у кабінет, щоб надіслати роботу', 'error'); return; }
        if (viewing) { toast('Спочатку поверніться до власної роботи', 'error'); return; }
        const c = read();
        if (!c.html.trim() && !c.js.trim() && !c.css.trim()) { toast('Код порожній — нічого надсилати', 'error'); return; }
        const title = $('sandbox-title').value.trim() || 'Робота зі Sandbox';
        const date = new Date().toISOString().slice(0, 10);
        const own = (state.submissions || []).findIndex(s => s.kind === 'sandbox' && s.studentId === u.id && s.rawTitle === title);
        const sub = { id: own >= 0 ? state.submissions[own].id : 'sub-' + Date.now(), kind: 'sandbox', studentId: u.id, studentName: esc(u.name || 'Студент'),
            rawName: u.name || 'Студент', rawTitle: title, topicId: null, topicTitle: esc(title), url: null, date, status: 'pending', score: null, feedback: '', code: c };
        if (own >= 0) state.submissions[own] = sub; else state.submissions.push(sub);
        saveStateToStorage();
        try { renderHomeworkQueue(); } catch (e) {}
        toast(own >= 0 ? 'Роботу оновлено й надіслано повторно!' : 'Код надіслано викладачу на перевірку!', 'success');
    };
    window.viewSandboxSubmission = function (id) {
        const sub = (state.submissions || []).find(s => s.id === id);
        if (!sub || !sub.code) return;
        if (!viewing) { state.sandbox = Object.assign({ tpl, title: $('sandbox-title').value }, read()); saveStateToStorage(); }
        viewing = id;
        switchTab('sandbox');
        write(sub.code); $('sandbox-title').value = sub.rawTitle || '';
        $('sandbox-banner').classList.remove('hidden');
        $('sandbox-banner-text').textContent = 'Перегляд роботи: ' + (sub.rawName || 'студент') + ' — «' + (sub.rawTitle || '') + '». Ваш власний код збережено.';
        run(true);
    };
    window.sandboxBackToMine = function () {
        viewing = null; $('sandbox-banner').classList.add('hidden'); initSandbox();
    };

    /* ---------- Редактори: Tab, Ctrl+Enter; REPL ---------- */
    let escPressed = false;
    function bindEditors() {
        FIELDS.forEach(k => {
            const ta = $('sandbox-' + k); if (!ta) return;
            ta.addEventListener('keydown', e => {
                if (e.key === 'Escape') { escPressed = true; return; }
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); clearTimeout(runTimer); run(true); return; }
                if (e.key !== 'Tab') { escPressed = false; return; }
                if (escPressed) { escPressed = false; return; }       // Esc, потім Tab — вийти з поля
                e.preventDefault();
                if (!e.shiftKey) { document.execCommand('insertText', false, '  '); return; }
                const v = ta.value, s = ta.selectionStart, ls = v.lastIndexOf('\n', s - 1) + 1;
                if (v.startsWith('  ', ls)) { ta.setSelectionRange(ls, ls + 2); document.execCommand('delete'); }
            });
        });
        const repl = $('sandbox-repl'), hist = []; let hi = 0;
        if (repl) repl.addEventListener('keydown', e => {
            if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); hi = Math.max(0, hi - 1); repl.value = hist[hi]; }
            else if (e.key === 'ArrowDown' && hist.length) { e.preventDefault(); hi = Math.min(hist.length, hi + 1); repl.value = hist[hi] || ''; }
            else if (e.key === 'Enter' && repl.value.trim()) {
                const code = repl.value.trim(); hist.push(code); hi = hist.length; repl.value = '';
                logLine('input', code);
                const f = $('sandbox-preview'); if (f && f.contentWindow) f.contentWindow.postMessage({ sbx: 'eval', code }, '*');
            }
        });
        $('sandbox-title') && $('sandbox-title').addEventListener('input', persist);
        $('sandbox-autorun') && $('sandbox-autorun').addEventListener('change', () => { if ($('sandbox-autorun').checked) run(false); });
        const ph = $('sandbox-console-logs'); if (ph && ph.firstElementChild) ph.firstElementChild.dataset.placeholder = '1';
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindEditors); else bindEditors();
})();
