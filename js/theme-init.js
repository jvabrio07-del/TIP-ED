/* Early Theme Bootstrap (runs in <head> before first paint to prevent white flash) */
(function () {
    try {
        var raw = localStorage.getItem('tiped_web_preferences');
        var prefs = raw ? JSON.parse(raw) : {};
        var mode = prefs.theme_mode !== undefined ? parseInt(prefs.theme_mode, 10) : 0;
        var theme = 'light';

        if (mode === 2) {
            theme = 'dark';
        } else if (mode === 0) {
            var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            theme = prefersDark ? 'dark' : 'light';
        }

        var root = document.documentElement;
        root.setAttribute('data-theme', theme);
        root.style.colorScheme = theme;
        root.style.backgroundColor = theme === 'dark' ? '#121214' : '#F3EDE0';
        root.style.background = theme === 'dark'
            ? 'linear-gradient(180deg, #2D2619 0%, #000000 100%)'
            : 'linear-gradient(180deg, #F3EDE0 0%, #FFFFFF 100%)';

        if (!sessionStorage.getItem('tiped_splash_shown')) {
            root.classList.add('tiped-splash-pending');
        }
    } catch (e) {
        // Fallback silently to CSS defaults
    }
})();
