/* ===== Модальні вікна: доступність, керування фокусом, створення тесту ===== */
(function () {
    const CLOSERS = {
        'modal-auth': () => closeLoginModal(),
        'modal-register': () => closeRegisterModal(),
        'modal-grade': () => closeGradeModal(),
        'modal-add-material': () => closeAddMaterialModal(),
        'modal-consultation': () => closeConsultationModal(),
        'modal-add-topic': () => closeAddTopicModal(),
        'modal-add-group': () => closeJpModal('modal-add-group'),
        'modal-add-student': () => closeJpModal('modal-add-student'),
        'modal-add-journal': () => closeJpModal('modal-add-journal'),
        'modal-batch-grade': () => closeBatchGradeModal(),
        'modal-accessibility': () => closeAccessibilityModal(),
        'modal-take-quiz': () => closeQuizModal(),
        'modal-create-test': () => closeCreateTestModal()
    };
    const FOCUSABLE = 'button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])';
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const lastFocus = {};

    const isOpen = m => m && !m.classList.contains('hidden');
    const visible = el => el.offsetParent !== null;
    const openModals = () => Object.keys(CLOSERS).map(id => document.getElementById(id)).filter(isOpen);

    function setupModal(m) {
        m.setAttribute('role', 'dialog');
        m.setAttribute('aria-modal', 'true');
        const title = m.querySelector('h3');
        if (title) {
            if (!title.id) title.id = m.id + '-title';
            m.setAttribute('aria-labelledby', title.id);
        }
        m.querySelectorAll('button:not([aria-label])').forEach(b => {
            if (!b.textContent.trim() && b.querySelector('.fa-xmark')) b.setAttribute('aria-label', 'Закрити');
        });
        new MutationObserver(() => {
            if (isOpen(m)) {
                lastFocus[m.id] = document.activeElement;
                setTimeout(() => {
                    const first = [...m.querySelectorAll('input:not([type=checkbox]):not([type=radio]),textarea,select')].find(visible)
                        || [...m.querySelectorAll(FOCUSABLE)].find(visible);
                    if (first) first.focus();
                }, 60);
            } else if (lastFocus[m.id]) {
                try { lastFocus[m.id].focus(); } catch (e) {}
                lastFocus[m.id] = null;
            }
        }).observe(m, { attributes: true, attributeFilter: ['class'] });
        m.addEventListener('mousedown', e => { if (e.target === m) CLOSERS[m.id](); });
    }

    document.addEventListener('keydown', e => {
        const list = openModals();
        if (!list.length) return;
        const top = list[list.length - 1];
        if (e.key === 'Escape') { e.preventDefault(); CLOSERS[top.id](); return; }
        if (e.key === 'Tab') {
            const f = [...top.querySelectorAll(FOCUSABLE)].filter(visible);
            if (!f.length) return;
            const first = f[0], last = f[f.length - 1];
            if (!top.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
            else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    }, true);

    /* ---- Вікно створення тесту (замість prompt) ---- */
    const INPUT = 'w-full bg-slate-800 border border-slate-700 p-2.5 rounded-xl text-white text-xs';
    function questionBlock(n) {
        return `<fieldset class="ct-q space-y-2 p-3 rounded-2xl bg-slate-800/60 border border-slate-700">
            <div class="flex items-center justify-between gap-2">
                <legend class="text-xs font-bold text-amber-300 ct-num">Питання ${n}</legend>
                <button type="button" class="ct-del text-[11px] text-red-400 hover:text-red-300" aria-label="Видалити питання ${n}">Видалити</button>
            </div>
            <input type="text" class="${INPUT} ct-text" placeholder="Текст питання" aria-label="Текст питання ${n}">
            ${[0, 1, 2, 3].map(i => `<label class="flex items-center gap-2">
                <input type="radio" name="ct-correct-${n}" value="${i}" class="accent-emerald-500" aria-label="Правильна відповідь ${i + 1}"${i === 0 ? ' checked' : ''}>
                <input type="text" class="${INPUT} ct-opt" placeholder="Варіант ${i + 1}${i < 2 ? '' : ' (необов\'язково)'}" aria-label="Варіант ${i + 1}">
            </label>`).join('')}
        </fieldset>`;
    }

    function buildCreateTestModal() {
        if (document.getElementById('modal-create-test')) return;
        const m = document.createElement('div');
        m.id = 'modal-create-test';
        m.className = 'fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center hidden opacity-0 transition-opacity duration-200';
        m.innerHTML = `<form id="form-create-test" class="bg-slate-900 text-white rounded-3xl max-w-lg w-full mx-4 p-6 border border-slate-700 flex flex-col max-h-[90vh]" novalidate>
            <div class="flex items-center justify-between mb-4">
                <h3 class="font-bold text-lg text-amber-400">📝 Створити тест</h3>
                <button type="button" id="ct-close" aria-label="Закрити"><i class="fa-solid fa-xmark text-xl"></i></button>
            </div>
            <div class="overflow-y-auto space-y-3 pr-1 flex-grow custom-scrollbar">
                <label class="block text-xs text-slate-300">Назва тесту
                    <input type="text" id="ct-title" class="${INPUT} mt-1" placeholder="напр., Тест 2. JavaScript: функції"></label>
                <div class="grid grid-cols-3 gap-3">
                    <label class="block text-xs text-slate-300 col-span-2">Дисципліна
                        <input type="text" id="ct-discipline" class="${INPUT} mt-1" value="Веб-програмування та UI/UX"></label>
                    <label class="block text-xs text-slate-300">Хвилин
                        <input type="number" id="ct-duration" min="1" max="180" value="15" class="${INPUT} mt-1"></label>
                </div>
                <div id="ct-questions" class="space-y-3"></div>
                <button type="button" id="ct-add" class="w-full py-2 rounded-xl border-2 border-dashed border-slate-600 text-xs font-bold text-slate-300 hover:border-amber-400 hover:text-amber-300">+ Додати питання</button>
                <p id="ct-error" class="hidden text-xs text-red-400" role="alert"></p>
            </div>
            <div class="flex justify-end gap-2 mt-4 text-xs font-bold">
                <button type="button" id="ct-cancel" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700">Скасувати</button>
                <button type="submit" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700">Створити тест</button>
            </div>
        </form>`;
        document.body.appendChild(m);
        const box = m.querySelector('#ct-questions');
        let counter = 0;
        const renumber = () => box.querySelectorAll('.ct-q').forEach((q, i) => {
            q.querySelector('.ct-num').textContent = 'Питання ' + (i + 1);
            q.querySelector('.ct-del').style.visibility = box.children.length > 1 ? 'visible' : 'hidden';
        });
        const addQ = () => { box.insertAdjacentHTML('beforeend', questionBlock(++counter)); renumber(); };
        m.addEventListener('click', e => {
            if (e.target.closest('.ct-del')) { e.target.closest('.ct-q').remove(); renumber(); }
        });
        m.querySelector('#ct-add').onclick = () => { addQ(); box.lastElementChild.querySelector('.ct-text').focus(); };
        m.querySelector('#ct-close').onclick = m.querySelector('#ct-cancel').onclick = () => closeCreateTestModal();
        m.addEventListener('reset-questions', () => { box.innerHTML = ''; addQ(); });
        m.querySelector('form').addEventListener('submit', e => {
            e.preventDefault();
            const err = m.querySelector('#ct-error');
            const fail = msg => { err.textContent = msg; err.classList.remove('hidden'); };
            const title = m.querySelector('#ct-title').value.trim();
            if (!title) return fail('Вкажіть назву тесту.');
            const questions = [];
            for (const [i, q] of [...box.querySelectorAll('.ct-q')].entries()) {
                const text = q.querySelector('.ct-text').value.trim();
                const rows = [...q.querySelectorAll('label')].map(l => ({
                    t: l.querySelector('.ct-opt').value.trim(), ok: l.querySelector('input[type=radio]').checked
                }));
                const filled = rows.filter(r => r.t);
                if (!text) return fail(`Питання ${i + 1}: введіть текст.`);
                if (filled.length < 2) return fail(`Питання ${i + 1}: потрібно мінімум 2 варіанти.`);
                const correct = filled.findIndex(r => r.ok);
                if (correct < 0) return fail(`Питання ${i + 1}: позначте правильну відповідь серед заповнених варіантів.`);
                questions.push({ q: esc(text), opts: filled.map(r => esc(r.t)), correct });
            }
            state.tests.push({
                id: 't-' + Date.now(), title: esc(title),
                discipline: esc(m.querySelector('#ct-discipline').value.trim() || 'Без дисципліни'),
                duration: Math.max(1, parseInt(m.querySelector('#ct-duration').value, 10) || 15),
                questions
            });
            saveStateToStorage();
            renderTeacherTests();
            closeCreateTestModal();
            showToast(`Тест створено (питань: ${questions.length})`, 'success');
        });
        setupModal(m);
    }

    window.openCreateTestModal = function () {
        buildCreateTestModal();
        const m = document.getElementById('modal-create-test');
        m.dispatchEvent(new Event('reset-questions'));
        ['#ct-title'].forEach(s => m.querySelector(s).value = '');
        m.querySelector('#ct-error').classList.add('hidden');
        m.classList.remove('hidden');
        setTimeout(() => m.classList.remove('opacity-0'), 10);
    };
    window.closeCreateTestModal = function () {
        const m = document.getElementById('modal-create-test');
        if (!m) return;
        m.classList.add('opacity-0');
        setTimeout(() => m.classList.add('hidden'), 200);
    };

    function init() {
        Object.keys(CLOSERS).forEach(id => { const m = document.getElementById(id); if (m) setupModal(m); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
