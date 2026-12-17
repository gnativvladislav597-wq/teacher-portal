/* ===== Голос: диктор (TTS) і голосове керування (STT) ===== */
(function () {
    const synth = window.speechSynthesis;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const $ = id => document.getElementById(id);
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const toast = (m, t) => { try { showToast(m, t || 'info'); } catch (e) {} };

    /* ---------- Вибір голосу (список завантажується асинхронно) ---------- */
    let voices = [], warnedNoVoice = false;
    const loadVoices = () => { voices = synth ? synth.getVoices() : []; };
    if (synth) { loadVoices(); if (synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices); }
    function pickVoice() {
        const uk = voices.filter(v => /^uk/i.test(v.lang));
        return uk.find(v => /google|microsoft|polina|ostap|natural|online/i.test(v.name)) || uk.find(v => v.localService) || uk[0] || null;
    }

    /* ---------- Швидкість ---------- */
    let rate = 1;
    function ensureRateOptions() {
        const sel = $('tts-rate-select'); if (!sel) return null;
        [[0.5, '0.5x (Дуже повільно)'], [1.5, '1.5x (Швидко)'], [2, '2.0x (Дуже швидко)']].forEach(([v, l]) => {
            if (![...sel.options].some(o => parseFloat(o.value) === v)) sel.add(new Option(l, String(v)));
        });
        [...sel.options].sort((a, b) => a.value - b.value).forEach(o => sel.add(o));
        return sel;
    }
    function setRate(r, persist = true) {
        rate = Math.min(2, Math.max(0.5, Math.round(r * 100) / 100));
        const sel = ensureRateOptions(); if (sel) sel.value = String(rate);
        try { if (persist) { state.ttsRate = rate; saveStateToStorage(); } } catch (e) {}
        renderDock();
        if (speaking && !paused) { token++; synth.cancel(); next(); }   // застосувати до поточного фрагмента
    }

    /* ---------- Витяг тексту: лише видимий, без кнопок і службових елементів ---------- */
    const SKIP = 'button,select,option,script,style,svg,textarea,input,.hidden,[aria-hidden="true"],#toast-container,#voice-dock';
    const blockish = e => !/^inline/.test(getComputedStyle(e).display);
    function extractText(root) {
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode(n) {
                if (!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
                const el = n.parentElement;
                if (!el || el.closest(SKIP) || !el.getClientRects().length) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            }
        });
        let text = '', prev = null;
        while (w.nextNode()) {
            const el = w.currentNode.parentElement, t = w.currentNode.nodeValue.replace(/\s+/g, ' ').trim();
            if (prev) text += (prev !== el && (blockish(el) || blockish(prev))) ? (/[.!?…:;]$/.test(text) ? ' ' : '. ') : ' ';
            text += t; prev = el;
        }
        return text;
    }
    function chunkText(text, max = 200) {
        const out = []; let cur = '';
        text.replace(/\s+/g, ' ').split(/(?<=[.!?…])\s+/).forEach(s => {
            while (s.length > max) {                       // дуже довге речення ріжемо по комі/пробілу
                let cut = s.lastIndexOf(',', max); if (cut < 40) cut = s.lastIndexOf(' ', max); if (cut < 1) cut = max;
                if (cur) { out.push(cur); cur = ''; }
                out.push(s.slice(0, cut + 1).trim()); s = s.slice(cut + 1).trim();
            }
            if ((cur + ' ' + s).length > max) { if (cur) out.push(cur); cur = s; } else cur = (cur + ' ' + s).trim();
        });
        if (cur) out.push(cur);
        return out.filter(Boolean);
    }

    /* ---------- Диктор: черга фрагментів (обхід обриву довгих промов у Chrome) ---------- */
    let queue = [], idx = 0, speaking = false, paused = false, token = 0;
    function next() {
        if (idx >= queue.length) { finish(); return; }
        const my = token, u = new SpeechSynthesisUtterance(queue[idx]);
        u.lang = 'uk-UA'; u.rate = rate;
        const v = pickVoice(); if (v) u.voice = v;
        u.onend = () => { if (my !== token) return; idx++; renderDock(); next(); };
        u.onerror = e => { if (my !== token || e.error === 'canceled' || e.error === 'interrupted') return; idx++; next(); };
        synth.speak(u);
    }
    function finish() { speaking = false; paused = false; queue = []; idx = 0; renderDock(); }
    function speakText(text, what) {
        if (!synth) { toast('Браузер не підтримує мовлення', 'error'); return; }
        text = (text || '').trim();
        if (!text) { toast('Немає тексту для озвучення', 'error'); return; }
        stopSpeech();
        if (!pickVoice() && !warnedNoVoice) { warnedNoVoice = true; toast('Українського голосу в системі не знайдено — буде використано стандартний', 'info'); }
        queue = chunkText(text.slice(0, 12000)); idx = 0; speaking = true; paused = false;
        renderDock(); next();
        toast(`Озвучення ${what} розпочато 🔊`);
    }
    window.speakActiveSection = function () {
        const sec = document.querySelector('.view-section:not(.hidden)');
        if (sec) speakText(extractText(sec), 'сторінки');
    };
    window.speakAiOutput = function () {
        const el = $('ai-output-text');
        if (el) speakText(extractText(el) || el.innerText, 'відповіді');
    };
    window.stopSpeech = function () {
        token++; if (synth) synth.cancel();
        if (speaking) finish();
    };
    window.toggleSpeechPause = function () {
        if (!speaking) return;
        if (paused) { paused = false; renderDock(); next(); }
        else { paused = true; token++; synth.cancel(); renderDock(); }
    };
    const stopOnNav = window.switchTab;
    window.switchTab = function () { if (speaking) window.stopSpeech(); return stopOnNav.apply(this, arguments); };

    /* ---------- Плаваюча панель ---------- */
    const HELP = ['«журнал», «розклад», «матеріали», «тести», «про викладача»… — перехід до розділу',
        '«прочитай» / «стоп» / «пауза» — диктор', '«швидше» / «повільніше» — швидкість мовлення',
        '«збільш шрифт» / «зменш шрифт»', '«тема смарагдова», «високий контраст», «звичайний режим»',
        '«доступність», «консультація», «закрий», «вийти»'];
    let dock, listening = false, wantListen = false, lastHeard = '', helpOpen = false;
    function buildDock() {
        dock = document.createElement('div');
        dock.id = 'voice-dock';
        dock.setAttribute('role', 'region');
        dock.setAttribute('aria-label', 'Диктор і голосове керування');
        dock.className = 'fixed bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[94vw] hidden';
        dock.addEventListener('click', e => {
            const b = e.target.closest('[data-v]'); if (!b) return;
            const a = b.dataset.v;
            if (a === 'pause') toggleSpeechPause(); else if (a === 'stop') stopSpeech();
            else if (a === 'slow') setRate(rate - 0.25); else if (a === 'fast') setRate(rate + 0.25);
            else if (a === 'mic') startVoiceCommands(); else if (a === 'help') { helpOpen = !helpOpen; renderDock(); }
        });
        document.body.appendChild(dock);
    }
    const BTN = 'w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs flex items-center justify-center';
    function renderDock() {
        if (!dock) return;
        const show = speaking || listening;
        dock.classList.toggle('hidden', !show);
        if (!show) return;
        let h = '<div class="bg-slate-950/95 text-white border border-slate-700 rounded-2xl shadow-2xl px-3 py-2 space-y-2 text-xs">';
        if (speaking) h += `<div class="flex items-center gap-2">
            <button data-v="pause" class="${BTN}" aria-label="${paused ? 'Продовжити' : 'Пауза'}"><i class="fa-solid ${paused ? 'fa-play' : 'fa-pause'}"></i></button>
            <button data-v="stop" class="${BTN}" aria-label="Зупинити"><i class="fa-solid fa-stop"></i></button>
            <button data-v="slow" class="${BTN}" aria-label="Повільніше">−</button>
            <span class="font-bold text-amber-300 w-9 text-center" aria-label="Швидкість">${rate.toFixed(2).replace(/0$/, '')}x</span>
            <button data-v="fast" class="${BTN}" aria-label="Швидше">+</button>
            <span class="text-slate-400 ml-1">${Math.min(idx + 1, queue.length)}/${queue.length}</span></div>`;
        if (listening) h += `<div class="flex items-center gap-2">
            <button data-v="mic" class="w-8 h-8 rounded-lg bg-red-600 hover:bg-red-700 text-white flex items-center justify-center animate-pulse" aria-label="Вимкнути мікрофон"><i class="fa-solid fa-microphone"></i></button>
            <span class="flex-1" aria-live="polite">${lastHeard ? esc(lastHeard) : 'Слухаю… скажіть команду'}</span>
            <button data-v="help" class="${BTN}" aria-label="Список команд" aria-expanded="${helpOpen}">?</button></div>`;
        if (listening && helpOpen) h += '<ul class="list-disc pl-5 space-y-1 text-slate-300 max-w-sm">' + HELP.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';
        dock.innerHTML = h + '</div>';
    }

    /* ---------- Голосове керування ---------- */
    let rec = null, errCount = 0;
    const role = () => (state.currentUser ? state.currentUser.role : 'guest');
    function tabLabels() {
        const m = new Map();
        getNavGroups(role()).forEach(e => (e.items || [e]).forEach(i => m.set(i.id, i.label)));
        return m;
    }
    const NAV = [
        [/про викладач|гаркот|викладач[аі]? (?:кафедри|коледжу)/, ['teacher-profile']],
        [/журнал/, ['journal']], [/розклад/, ['timetable']], [/відвідуван/, ['attendance']],
        [/матеріал|лекці/, ['materials']], [/успішн|мої оцінки|мої бали|xp/, ['my-grades']],
        [/тест/, ['tests', 'student-tests']], [/звіт|відомість/, ['reports']], [/план/, ['plans']],
        [/домашн|здан\w* робот|перевірк\w* робіт|роботи студентів/, ['homework']], [/курсов/, ['capstone']],
        [/пісочниц|сендбокс|sandbox/, ['sandbox']], [/картк/, ['flashcards']], [/грамот|сертифікат/, ['certificates']],
        [/помічник|асистент|штучн\w* інтелект|\bші\b/, ['ai-assistant']],
        [/кабінет батьк|батьківськ|батьки/, ['parent-portal']], [/панел|головн|дашборд/, ['dashboard']]
    ];
    const THEMES = [[/класичн|navy|синя/, 'default'], [/смарагд|зелен|emerald/, 'emerald'], [/нордик|північ|nordic/, 'nordic'],
        [/фіолет|королівськ|purple/, 'purple'], [/дракул|dracula/, 'dracula'], [/сепі|вінтаж|sepia/, 'sepia']];
    const SCALES = ['100', '125', '150'];
    const STOP_RE = /^(стоп|тихо|зупини\w*|замовкни|досить|вимкни (?:диктора|звук))$/;

    function run(cmd) {
        if (speaking && !paused && !STOP_RE.test(cmd) && cmd.split(' ').length > 3) return true; // ігноруємо власне озвучення
        if (STOP_RE.test(cmd)) { stopSpeech(); return true; }
        if (/^(пауза|продовж\w*|далі)$/.test(cmd)) { toggleSpeechPause(); return true; }
        if (/(прочитай|озвуч\w*|читай)/.test(cmd)) { speakActiveSection(); return true; }
        if (/швидш/.test(cmd)) { setRate(rate + 0.25); return true; }
        if (/повільніш/.test(cmd)) { setRate(rate - 0.25); return true; }
        if (/(збільш\w*|більший).*(шрифт|текст)/.test(cmd)) { const i = SCALES.indexOf(String(state.fontScale || '100')); setFontScale(SCALES[Math.min(SCALES.length - 1, i + 1)]); return true; }
        if (/(зменш\w*|менший).*(шрифт|текст)/.test(cmd)) { const i = SCALES.indexOf(String(state.fontScale || '100')); setFontScale(SCALES[Math.max(0, i - 1)]); return true; }
        if (/тем[ауи]/.test(cmd)) { const t = THEMES.find(x => x[0].test(cmd)); if (t) { setColorTheme(t[1]); return true; } }
        if (/високий контраст|чорно.?жовт/.test(cmd)) { setVisualMode('ultra-contrast'); return true; }
        if (/(звичайн|нормальн)\w* (режим|вигляд)|скинь/.test(cmd)) { setVisualMode('normal'); return true; }
        if (/доступн/.test(cmd)) { openAccessibilityModal(); return true; }
        if (/консультац/.test(cmd)) { openConsultationModal(); return true; }
        if (/^(закрий|закрити|назад)/.test(cmd)) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; }
        if (/^(вийти|вийди|вихід)/.test(cmd)) { if (state.currentUser) logout(); return true; }
        if (/допомог|які команди/.test(cmd)) { helpOpen = true; renderDock(); return true; }
        const labels = tabLabels();
        for (const [re, ids] of NAV) {
            if (!re.test(cmd)) continue;
            const id = ids.find(i => labels.has(i));
            if (id) { switchTab(id); toast(`Відкриваю: ${esc(labels.get(id))}`, 'success'); }
            else toast('Цей розділ недоступний для вашої ролі', 'error');
            return true;
        }
        return false;
    }
    function handle(alts) {
        for (const raw of alts) {
            const cmd = raw.toLowerCase().replace(/[.,!?«»"'’]/g, ' ').replace(/^(будь ласка |відкрий |відкрити |перейди до |перейти до |покажи |показати |йди до |на )+/, '').replace(/\s+/g, ' ').trim();
            if (cmd && run(cmd)) { lastHeard = '✓ ' + raw; renderDock(); return; }
        }
        lastHeard = '✗ не зрозумів: «' + alts[0] + '»'; renderDock();
    }
    function uiState() {
        document.querySelectorAll('[onclick="startVoiceCommands()"]').forEach(b => {
            b.setAttribute('aria-pressed', String(wantListen));
            b.classList.toggle('ring-2', wantListen); b.classList.toggle('ring-red-400', wantListen);
        });
        renderDock();
    }
    function stopListening() {
        wantListen = false; listening = false;
        if (rec) { try { rec.stop(); } catch (e) {} }
        lastHeard = ''; uiState(); toast('Голосове керування вимкнено');
    }
    function startListening() {
        if (!SR) { toast('Розпізнавання голосу не підтримується цим браузером (спробуйте Chrome або Edge)', 'error'); return; }
        if (window.isSecureContext === false) { toast('Для мікрофона потрібне захищене з’єднання (https)', 'error'); return; }
        rec = new SR();
        rec.lang = 'uk-UA'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 3;
        rec.onstart = () => { listening = true; errCount = 0; uiState(); };
        rec.onresult = ev => {
            for (let i = ev.resultIndex; i < ev.results.length; i++) {
                const r = ev.results[i];
                if (r.isFinal) handle([...r].map(a => a.transcript.trim()).filter(Boolean));
                else { lastHeard = '… ' + r[0].transcript; renderDock(); }
            }
        };
        rec.onerror = ev => {
            if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { wantListen = false; toast('Немає доступу до мікрофона — дозвольте його в налаштуваннях браузера', 'error'); }
            else if (ev.error === 'network') { errCount++; toast('Помилка мережі розпізнавання мови', 'error'); }
            else if (ev.error === 'audio-capture') { wantListen = false; toast('Мікрофон не знайдено', 'error'); }
        };
        rec.onend = () => {
            listening = false;
            if (wantListen && errCount < 3) setTimeout(() => { if (wantListen) { try { rec.start(); } catch (e) {} } }, 300);
            else { wantListen = false; uiState(); }
        };
        wantListen = true;
        try { rec.start(); toast('Слухаю голосові команди 🎤 Скажіть «допомога», щоб побачити список'); } catch (e) { wantListen = false; }
        uiState();
    }
    window.startVoiceCommands = function () { (wantListen || listening) ? stopListening() : startListening(); };

    function init() {
        buildDock();
        const sel = ensureRateOptions();
        const saved = parseFloat(typeof state !== 'undefined' && state.ttsRate);
        if (saved >= 0.5 && saved <= 2) setRate(saved, false);
        if (sel) sel.addEventListener('change', () => setRate(parseFloat(sel.value)));
        window.addEventListener('pagehide', () => { if (synth) synth.cancel(); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
