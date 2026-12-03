/* App Orchestrator */

const App = {
    toastTimeout: null,

    init() {
        this.cacheDOM();
        this.applyTheme();
        this.listenToSystemTheme();
        this.cleanupServiceWorker();

        const page = this.getPage();
        const onboarded = Storage.isOnboardingCompleted();

        if (page === 'welcome') {
            if (onboarded) {
                window.location.replace('home.html');
                return;
            }
            this.showLaunchSplash();
            this.showWelcomeScreen();
            return;
        }

        if (!onboarded) {
            window.location.replace('index.html');
            return;
        }

        this.showLaunchSplash();
        this.showMainApp(page);
    },

    showLaunchSplash() {
        try {
            if (sessionStorage.getItem('tiped_splash_shown')) {
                document.documentElement.classList.remove('tiped-splash-pending');
                return;
            }
            sessionStorage.setItem('tiped_splash_shown', '1');
        } catch (e) {
            document.documentElement.classList.remove('tiped-splash-pending');
            return;
        }

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const logoSrc = isDark ? 'assets/images/t_logo_dark.png' : 'assets/images/t_logo_light.png';

        const splash = document.createElement('div');
        splash.id = 'app-launch-splash';
        splash.className = 'app-launch-splash';
        splash.setAttribute('aria-hidden', 'true');
        splash.innerHTML = `
            <img src="${logoSrc}" alt="TIP'ED" class="app-launch-splash-logo">
            <p class="app-launch-splash-tagline">Track, Identify, and Personalize Expense Diary</p>
        `;

        document.body.appendChild(splash);
        document.documentElement.classList.remove('tiped-splash-pending');

        const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const holdMs = prefersReduced ? 350 : 1050;
        const fadeMs = prefersReduced ? 0 : 320;

        setTimeout(() => {
            splash.classList.add('is-leaving');
            setTimeout(() => {
                splash.remove();
            }, fadeMs);
        }, holdMs);
    },

    getPage() {
        return (document.body && document.body.dataset && document.body.dataset.page) || 'welcome';
    },

    cacheDOM() {
        this.toast = document.getElementById('toast-notification');
        this.welcomeView = document.getElementById('welcome-view');
        this.navCapsuleWrapper = document.getElementById('nav-capsule-wrapper');
    },

    applyTheme() {
        const mode = Storage.getThemeMode(); // 0: System, 1: Light, 2: Dark
        let theme = 'light';

        if (mode === 2) {
            theme = 'dark';
        } else if (mode === 0) {
            const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            theme = prefersDark ? 'dark' : 'light';
        }

        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.style.colorScheme = theme;
        document.documentElement.style.background = '';
        document.documentElement.style.backgroundColor = theme === 'dark' ? '#121214' : '#F3EDE0';

        // Update brand logo variant
        const brandLogos = document.querySelectorAll('.dynamic-brand-logo');
        brandLogos.forEach(img => {
            img.src = theme === 'dark' ? 'assets/images/t_logo_dark.png' : 'assets/images/t_logo.png';
        });

        // Sync browser tab favicon with active theme (Light -> light logo, Dark -> dark logo)
        const faviconSrc = theme === 'dark' ? 'assets/images/favicon_dark.png' : 'assets/images/favicon_light.png';
        document.querySelectorAll('link[rel="icon"]').forEach(link => {
            link.removeAttribute('media');
            link.href = faviconSrc;
        });
    },

    listenToSystemTheme() {
        if (window.matchMedia) {
            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
                if (Storage.getThemeMode() === 0) {
                    this.applyTheme();
                }
            });
        }
    },

    cleanupServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistrations().then((regs) => {
                regs.forEach((reg) => reg.unregister());
            }).catch(() => {});
        }
        if ('caches' in window) {
            caches.keys().then((keys) => {
                keys.filter((k) => k.startsWith('tiped-')).forEach((k) => caches.delete(k));
            }).catch(() => {});
        }
    },

    showWelcomeScreen() {
        if (this.navCapsuleWrapper) this.navCapsuleWrapper.classList.add('hidden');
        const fab = document.getElementById('fab-add-expense');
        if (fab) fab.classList.add('hidden');
        if (window.Welcome && typeof window.Welcome.init === 'function') {
            Welcome.init();
            Welcome.show();
        }
    },

    showMainApp(page) {
        if (window.Dashboard && typeof window.Dashboard.init === 'function') {
            Dashboard.init();
        }
        if (window.History && typeof window.History.init === 'function') {
            History.init();
        }
        if (window.Nav && typeof window.Nav.init === 'function') {
            Nav.init();
            Nav.show();
        }
        if (window.Settings && typeof window.Settings.init === 'function') {
            Settings.init();
        }

        // Show tutorial on Home if requested via query param or first time
        if (page === 'home' && window.Settings) {
            const params = new URLSearchParams(window.location.search);
            if (params.get('tutorial') === '1') {
                Settings.openTutorial();
                if (window.history && window.history.replaceState) {
                    window.history.replaceState({}, document.title, 'home.html');
                }
            } else if (!Storage.hasSeenTutorial()) {
                setTimeout(() => {
                    Settings.openTutorial();
                }, 600);
            }
        }
    },

    onOnboardingComplete() {
        window.location.href = 'home.html';
    },

    resetToWelcome() {
        try {
            sessionStorage.removeItem('tiped_splash_shown');
        } catch (e) {
            // Ignore storage errors
        }
        window.location.href = 'index.html';
    },

    showToast(message) {
        if (!this.toast) this.toast = document.getElementById('toast-notification');
        if (!this.toast) return;

        this.toast.textContent = message;
        this.toast.classList.add('show');

        if (this.toastTimeout) {
            clearTimeout(this.toastTimeout);
        }

        this.toastTimeout = setTimeout(() => {
            this.toast.classList.remove('show');
        }, 2800);
    },

    showDialog({ title = "TIP'ED", message = '', confirmText = 'Confirm', cancelText = 'Cancel', showCancel = true, danger = false } = {}) {
        return new Promise(resolve => {
            let backdrop = document.getElementById('tiped-dialog-backdrop');
            if (!backdrop) {
                backdrop = document.createElement('div');
                backdrop.id = 'tiped-dialog-backdrop';
                backdrop.className = 'tiped-dialog-backdrop hidden';
                backdrop.setAttribute('role', 'dialog');
                backdrop.setAttribute('aria-modal', 'true');
                backdrop.setAttribute('aria-labelledby', 'tiped-dialog-title');
                backdrop.innerHTML = `
                    <div class="tiped-dialog-card">
                        <h3 class="tiped-dialog-title" id="tiped-dialog-title"></h3>
                        <p class="tiped-dialog-message" id="tiped-dialog-message"></p>
                        <div class="tiped-dialog-actions">
                            <button type="button" class="btn-outlined" id="tiped-dialog-cancel"></button>
                            <button type="button" class="btn-gold" id="tiped-dialog-confirm"></button>
                        </div>
                    </div>
                `;
                document.body.appendChild(backdrop);
            }

            const titleEl = document.getElementById('tiped-dialog-title');
            const msgEl = document.getElementById('tiped-dialog-message');
            const cancelBtn = document.getElementById('tiped-dialog-cancel');
            const confirmBtn = document.getElementById('tiped-dialog-confirm');

            titleEl.textContent = title;
            msgEl.textContent = message;
            cancelBtn.textContent = cancelText;
            cancelBtn.classList.toggle('hidden', !showCancel);
            confirmBtn.textContent = confirmText;
            confirmBtn.className = danger ? 'tiped-dialog-btn-danger' : 'btn-gold';

            const cleanup = (result) => {
                backdrop.classList.add('hidden');
                cancelBtn.removeEventListener('click', onCancel);
                confirmBtn.removeEventListener('click', onConfirm);
                backdrop.removeEventListener('click', onBackdrop);
                document.removeEventListener('keydown', onKeydown);
                resolve(result);
            };

            const onCancel = () => cleanup(false);
            const onConfirm = () => cleanup(true);
            const onBackdrop = (e) => {
                if (e.target === backdrop) cleanup(showCancel ? false : true);
            };
            const onKeydown = (e) => {
                if (e.key === 'Escape') {
                    e.stopPropagation();
                    cleanup(showCancel ? false : true);
                }
            };

            cancelBtn.addEventListener('click', onCancel);
            confirmBtn.addEventListener('click', onConfirm);
            backdrop.addEventListener('click', onBackdrop);
            document.addEventListener('keydown', onKeydown);

            backdrop.classList.remove('hidden');
            confirmBtn.focus();
        });
    },

    confirm(message, options = {}) {
        return this.showDialog({
            title: options.title || 'Confirm Action',
            message,
            confirmText: options.confirmText || 'Confirm',
            cancelText: options.cancelText || 'Cancel',
            showCancel: true,
            danger: Boolean(options.danger)
        });
    },

    alert(message, options = {}) {
        return this.showDialog({
            title: options.title || "Notice",
            message,
            confirmText: options.confirmText || 'OK',
            showCancel: false,
            danger: Boolean(options.danger)
        });
    }
};

window.App = App;

// Bootstrap application
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
