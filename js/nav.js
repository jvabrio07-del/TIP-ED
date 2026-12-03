/* Navigation Capsule Controller */

const Nav = {
    activeTab: 0, // 0: Home, 1: Recorded Expenses, 2: Spending Analysis, 3: Ipon Tracker, 4: Settings
    isNavigating: false,
    routes: [
        'home.html',
        'recorded-expenses.html',
        'spending-analysis.html',
        'ipon-tracker.html',
        'settings.html'
    ],
    pageToTab: {
        home: 0,
        'recorded-expenses': 1,
        'spending-analysis': 2,
        'ipon-tracker': 3,
        settings: 4
    },

    init() {
        this.cacheDOM();
        this.detectActiveTab();
        this.updateActiveState();
        this.animateFabOnArrival();
        this.bindEvents();
    },

    cacheDOM() {
        this.capsuleWrapper = document.getElementById('nav-capsule-wrapper');
        this.navItems = [
            document.getElementById('nav-home'),
            document.getElementById('nav-history'),
            document.getElementById('nav-analysis'),
            document.getElementById('nav-ipon'),
            document.getElementById('nav-settings')
        ];
        this.brandItem = document.getElementById('nav-brand');
        this.fab = document.getElementById('fab-add-expense');
    },

    detectActiveTab() {
        const page = document.body && document.body.dataset ? document.body.dataset.page : '';
        if (Object.prototype.hasOwnProperty.call(this.pageToTab, page)) {
            this.activeTab = this.pageToTab[page];
        } else {
            this.activeTab = 0;
        }
    },

    hasFabForTab(index) {
        return index === 0 || index === 1;
    },

    updateActiveState(tabIndex = this.activeTab) {
        this.navItems.forEach((btn, i) => {
            if (!btn) return;
            const isActive = i === tabIndex;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-selected', String(isActive));
        });

        if (this.capsuleWrapper) {
            this.capsuleWrapper.classList.toggle('nav-shifted', !this.hasFabForTab(tabIndex));
        }
    },

    animateFabOnArrival() {
        if (!this.fab || !this.hasFabForTab(this.activeTab)) return;
        try {
            const prevHadFab = sessionStorage.getItem('tiped_prev_had_fab');
            sessionStorage.removeItem('tiped_prev_had_fab');
            if (prevHadFab === 'false') {
                this.fab.classList.add('fab-entering');
                this.fab.addEventListener('animationend', () => {
                    this.fab.classList.remove('fab-entering');
                }, { once: true });
            }
        } catch (e) {
            // Ignore storage errors
        }
    },

    bindEvents() {
        this.navItems.forEach((btn, index) => {
            if (btn) {
                btn.addEventListener('click', () => this.switchTab(index));
            }
        });

        if (this.brandItem) {
            this.brandItem.addEventListener('click', () => this.switchTab(0));
        }
    },

    switchTab(index) {
        if (index < 0 || index >= this.routes.length || this.isNavigating) return;

        if (index === this.activeTab) {
            if (index === 0 && window.Dashboard && typeof window.Dashboard.refresh === 'function') {
                window.Dashboard.refresh();
            } else if (index === 1 && window.History && typeof window.History.refresh === 'function') {
                window.History.refresh();
            } else if (index === 2 && window.SpendingAnalysis && typeof window.SpendingAnalysis.refresh === 'function') {
                window.SpendingAnalysis.refresh();
            } else if (index === 3 && window.IponTracker && typeof window.IponTracker.refresh === 'function') {
                window.IponTracker.refresh();
            } else if (index === 4 && window.Settings && typeof window.Settings.refreshSettingsView === 'function') {
                window.Settings.refreshSettingsView();
            }
            return;
        }

        const currentHasFab = this.hasFabForTab(this.activeTab);
        const targetHasFab = this.hasFabForTab(index);
        const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        try {
            sessionStorage.setItem('tiped_prev_had_fab', String(currentHasFab));
        } catch (e) {
            // Ignore storage errors
        }

        // Smoothly animate FAB exit & nav capsule shift when switching between FAB and non-FAB tabs
        if (currentHasFab !== targetHasFab && !prefersReduced) {
            this.isNavigating = true;
            this.updateActiveState(index);

            if (currentHasFab && this.fab) {
                this.fab.classList.remove('fab-entering');
                this.fab.classList.add('fab-leaving');
            }

            setTimeout(() => {
                window.location.href = this.routes[index];
            }, 110);
            return;
        }

        window.location.href = this.routes[index];
    },

    show() {
        if (this.capsuleWrapper) {
            this.capsuleWrapper.classList.remove('hidden');
        }
        if (this.fab && this.hasFabForTab(this.activeTab)) {
            this.fab.classList.remove('hidden');
        }
    },

    hide() {
        if (this.capsuleWrapper) {
            this.capsuleWrapper.classList.add('hidden');
        }
        if (this.fab) {
            this.fab.classList.add('hidden');
        }
    }
};

window.Nav = Nav;
