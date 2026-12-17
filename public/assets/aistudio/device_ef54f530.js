/* ===== Адаптація під пристрій: ТВ-режим, фокус із пульта, клавіатура ===== */
(function () {
    var ua = navigator.userAgent || '';
    var isTV = /SmartTV|SMART-TV|Tizen|Web0S|WebOS|NetCast|HbbTV|BRAVIA|AFTT|AFTM|AFTS|Android TV|GoogleTV|CrKey|Roku|VIDAA|Hisense|PhilipsTV/i.test(ua);
    var root = document.documentElement;
    if (isTV) root.classList.add('tv-mode');

    // Клас типу пристрою для можливих подальших стилів
    function setDeviceClass() {
        var w = window.innerWidth;
        var c = w < 640 ? 'dev-phone' : w < 1024 ? 'dev-tablet' : w < 1920 ? 'dev-desktop' : 'dev-large';
        ['dev-phone', 'dev-tablet', 'dev-desktop', 'dev-large'].forEach(function (x) { root.classList.remove(x); });
        root.classList.add(c);
    }
    setDeviceClass();
    window.addEventListener('resize', setDeviceClass, { passive: true });

    // Клікабельні блоки (div/span/li з onclick) стають доступними з клавіатури та пульта
    var SKIP = 'button,a,input,select,textarea,summary,[tabindex],[id^="modal-"],[aria-hidden="true"]';
    function upgrade() {
        document.querySelectorAll('[onclick]').forEach(function (el) {
            if (el.matches(SKIP)) return;
            el.setAttribute('tabindex', '0');
            if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
        });
    }
    var pending = false;
    function schedule() {
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () { pending = false; upgrade(); });
    }
    upgrade();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });

    // Enter / Space на сфокусованому блоці = клік
    document.addEventListener('keydown', function (e) {
        var el = e.target;
        if (!el || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return;
        if ((e.key === 'Enter' || e.key === ' ') && el.getAttribute && el.getAttribute('role') === 'button' &&
            el.tagName !== 'BUTTON' && el.tagName !== 'A') {
            e.preventDefault();
            el.click();
        }
    });

    // Просторова навігація стрілками (пульт ТВ / D-pad)
    function focusables() {
        return Array.prototype.filter.call(
            document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])'),
            function (el) {
                if (el.disabled || el.closest('.hidden') || el.closest('[aria-hidden="true"]')) return false;
                var r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0;
            });
    }
    document.addEventListener('keydown', function (e) {
        if (!root.classList.contains('tv-mode')) return;
        var dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
        if (!dir) return;
        var cur = document.activeElement;
        if (cur && /^(INPUT|TEXTAREA|SELECT)$/.test(cur.tagName)) return;
        var list = focusables();
        if (!cur || cur === document.body) { if (list[0]) { list[0].focus(); e.preventDefault(); } return; }
        var a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
        var best = null, bestScore = Infinity;
        list.forEach(function (el) {
            if (el === cur) return;
            var r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay;
            var along = dx * dir[0] + dy * dir[1];
            if (along <= 1) return;
            var across = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
            var score = along + across * 2.5;
            if (score < bestScore) { bestScore = score; best = el; }
        });
        if (best) {
            e.preventDefault();
            best.focus({ preventScroll: true });
            best.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
        }
    });
})();
