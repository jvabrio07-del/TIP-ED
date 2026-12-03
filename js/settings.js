/* Settings Controller */

const Settings = {
    tutorialStep: 0,

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.refreshSettingsView();
        this.populateProfileFields();
        this.updateThemeActiveCards();
    },

    cacheDOM() {
        // Settings cards
        this.cardProfile = document.getElementById('card-profile');
        this.cardTheme = document.getElementById('card-theme');
        this.cardTutorial = document.getElementById('card-tutorial');
        this.cardAbout = document.getElementById('card-about');
        this.cardResetData = document.getElementById('card-reset-data');
        this.cardExitDemo = document.getElementById('card-exit-demo');

        // Back buttons
        this.btnBackProfile = document.getElementById('btn-back-profile');
        this.btnBackTheme = document.getElementById('btn-back-theme');
        this.btnBackAbout = document.getElementById('btn-back-about');
        this.btnBackReset = document.getElementById('btn-back-reset');

        // Profile inputs
        this.inputProfileName = document.getElementById('et-profile-name');
        this.selectProfileCurrency = document.getElementById('sp-profile-currency');
        this.selectProfileSource = document.getElementById('sp-profile-source');
        this.selectProfileFrequency = document.getElementById('sp-profile-frequency');
        this.btnSaveProfile = document.getElementById('btn-save-profile');

        // Theme cards
        this.themeCards = {
            light: document.getElementById('theme-card-light'),
            dark: document.getElementById('theme-card-dark'),
            system: document.getElementById('theme-card-system')
        };

        // Reset data button
        this.btnConfirmResetFull = document.getElementById('btn-confirm-reset-full');

        // Tutorial modal
        this.tutorialModal = document.getElementById('tutorial-modal');
        this.tutorialTitle = document.getElementById('tutorial-title');
        this.tutorialDesc = document.getElementById('tutorial-desc');
        this.tutorialDots = document.getElementById('tutorial-dots');
        this.btnSkipTour = document.getElementById('btn-skip-tour');
        this.btnPreviousTutorial = document.getElementById('btn-previous-tutorial');
        this.btnNextTutorial = document.getElementById('btn-next-tutorial');

        // Exit demo modal
        this.exitDemoModal = document.getElementById('exit-demo-dialog');
        this.btnConfirmExitDemo = document.getElementById('btn-confirm-exit-demo');
        this.btnCancelExitDemo = document.getElementById('btn-cancel-exit-demo');
    },

    bindEvents() {
        // Page navigation from Settings
        if (this.cardProfile) {
            this.cardProfile.addEventListener('click', () => this.openProfile());
        }

        if (this.cardTheme) {
            this.cardTheme.addEventListener('click', () => this.openTheme());
        }

        if (this.cardTutorial) {
            this.cardTutorial.addEventListener('click', () => this.openTutorial());
        }

        if (this.cardAbout) {
            this.cardAbout.addEventListener('click', () => this.openAbout());
        }

        if (this.cardResetData) {
            this.cardResetData.addEventListener('click', () => this.openResetScreen());
        }

        if (this.cardExitDemo) {
            this.cardExitDemo.addEventListener('click', () => this.openExitDemoModal());
        }

        // Back button handlers -> animate out and return to settings.html
        const backButtons = [
            this.btnBackProfile,
            this.btnBackTheme,
            this.btnBackAbout,
            this.btnBackReset
        ];
        backButtons.forEach(btn => {
            if (btn) {
                btn.addEventListener('click', () => {
                    const subpage = btn.closest('.subpage-container');
                    if (subpage) {
                        subpage.classList.add('page-leaving-back');
                        setTimeout(() => {
                            window.location.href = 'settings.html';
                        }, 80);
                    } else {
                        window.location.href = 'settings.html';
                    }
                });
            }
        });

        // Save profile
        if (this.btnSaveProfile) {
            this.btnSaveProfile.addEventListener('click', () => this.saveProfile());
        }

        // Theme options
        if (this.themeCards.light) {
            this.themeCards.light.addEventListener('click', () => this.selectTheme(1));
        }

        if (this.themeCards.dark) {
            this.themeCards.dark.addEventListener('click', () => this.selectTheme(2));
        }

        if (this.themeCards.system) {
            this.themeCards.system.addEventListener('click', () => this.selectTheme(0));
        }

        // Reset data
        if (this.btnConfirmResetFull) {
            this.btnConfirmResetFull.addEventListener('click', () => this.executeResetData());
        }

        // Tutorial
        if (this.btnSkipTour) {
            this.btnSkipTour.addEventListener('click', () => this.closeTutorial());
        }

        if (this.btnPreviousTutorial) {
            this.btnPreviousTutorial.addEventListener('click', () => this.previousTutorialStep());
        }

        if (this.btnNextTutorial) {
            this.btnNextTutorial.addEventListener('click', () => this.nextTutorialStep());
        }

        // Exit demo
        if (this.btnConfirmExitDemo) {
            this.btnConfirmExitDemo.addEventListener('click', () => this.executeExitDemo());
        }

        if (this.btnCancelExitDemo) {
            this.btnCancelExitDemo.addEventListener('click', () => this.closeExitDemoModal());
        }

        // Contact links
        const btnContactPhone = document.getElementById('btn-contact-phone');
        if (btnContactPhone) {
            btnContactPhone.addEventListener('click', (e) => {
                e.preventDefault();
                if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                    navigator.clipboard.writeText('+639093616495').then(() => {
                        App.showToast('Phone copied: +639093616495');
                    }).catch(() => {
                        window.location.href = 'tel:+639093616495';
                    });
                } else {
                    window.location.href = 'tel:+639093616495';
                }
            });
        }
    },

    refreshSettingsView() {
        const isDemo = Storage.isDemoMode();
        if (this.cardExitDemo) {
            this.cardExitDemo.classList.toggle('hidden', !isDemo);
        }
    },

    /* Profile */
    openProfile() {
        window.location.href = 'profile.html';
    },

    populateProfileFields() {
        if (this.inputProfileName) this.inputProfileName.value = Storage.getUserName();
        if (this.selectProfileCurrency) {
            this.selectProfileCurrency.value = Storage.getCurrency();
            if (this.selectProfileCurrency.selectedIndex === -1) this.selectProfileCurrency.selectedIndex = 0;
        }
        if (this.selectProfileSource) {
            const savedSource = Storage.getFundingSource();
            if (savedSource && !Array.from(this.selectProfileSource.options).some(opt => opt.value === savedSource)) {
                const customOpt = document.createElement('option');
                customOpt.value = savedSource;
                customOpt.textContent = savedSource;
                this.selectProfileSource.insertBefore(customOpt, this.selectProfileSource.firstChild);
            }
            this.selectProfileSource.value = savedSource;
            if (this.selectProfileSource.selectedIndex === -1) this.selectProfileSource.selectedIndex = 0;
        }
        if (this.selectProfileFrequency) {
            this.selectProfileFrequency.value = Storage.getReceiveFrequency();
            if (this.selectProfileFrequency.selectedIndex === -1) this.selectProfileFrequency.selectedIndex = 0;
        }
    },

    saveProfile() {
        const name = this.inputProfileName.value.trim();
        if (!name) {
            App.showToast('Please enter your name');
            return;
        }

        Storage.setUserName(name);
        Storage.setCurrency(this.selectProfileCurrency.value);
        Storage.setFundingSource(this.selectProfileSource.value);
        Storage.setReceiveFrequency(this.selectProfileFrequency.value);

        App.showToast('Profile updated successfully!');
        setTimeout(() => {
            window.location.href = 'settings.html';
        }, 250);
    },

    /* Theme */
    openTheme() {
        window.location.href = 'theme.html';
    },

    selectTheme(mode) {
        Storage.setThemeMode(mode);
        App.applyTheme();
        this.updateThemeActiveCards();
        const modeNames = ['System default', 'Light mode', 'Dark mode'];
        App.showToast(`${modeNames[mode]} activated`);
    },

    updateThemeActiveCards() {
        const currentMode = Storage.getThemeMode();
        if (this.themeCards.system) this.themeCards.system.classList.toggle('active', currentMode === 0);
        if (this.themeCards.light) this.themeCards.light.classList.toggle('active', currentMode === 1);
        if (this.themeCards.dark) this.themeCards.dark.classList.toggle('active', currentMode === 2);
    },

    /* About */
    openAbout() {
        window.location.href = 'about.html';
    },

    /* Reset Data */
    openResetScreen() {
        window.location.href = 'reset-data.html';
    },

    executeResetData() {
        Storage.clearAllData();
        App.showToast('All data reset successfully!');
        App.resetToWelcome();
    },

    /* Tutorial */
    openTutorial() {
        if (!this.tutorialModal) {
            window.location.href = 'home.html?tutorial=1';
            return;
        }

        this.tutorialStep = 0;
        this.updateTutorialStepView();
        this.tutorialModal.classList.remove('hidden');
    },

    closeTutorial() {
        Storage.setHasSeenTutorial(true);
        if (this.tutorialModal) this.tutorialModal.classList.add('hidden');
    },

    nextTutorialStep() {
        if (this.tutorialStep < 3) {
            this.tutorialStep++;
            this.updateTutorialStepView();
        } else {
            this.closeTutorial();
        }
    },

    previousTutorialStep() {
        if (this.tutorialStep > 0) {
            this.tutorialStep--;
            this.updateTutorialStepView();
        }
    },

    updateTutorialStepView() {
        const steps = [
            {
                title: 'CURRENT BALANCE CARD',
                desc: 'This box displays your available allowance. Tap (+) on the card anytime to log new income or allowance.',
                dots: '●  ○  ○  ○'
            },
            {
                title: 'TOTAL SPENT & DAILY BUDGET',
                desc: 'Track your total spent and daily budget limit. Tap \'Total Spent\' to switch periods, or tap \'Daily Budget\' to set daily limits or active class schedule.',
                dots: '○  ●  ○  ○'
            },
            {
                title: 'QUICK EXPENSE SHORTCUTS',
                desc: 'Log frequent purchases (like Jeep fare or meals) with a single tap. Tap \'+ Manage\' to add, delete, or reorder up to 8 custom product templates.',
                dots: '○  ○  ●  ○'
            },
            {
                title: 'CAPSULE NAV & (+) ADD EXPENSE',
                desc: 'Navigate through TIP\'ED using the bottom capsule bar to check History, Analysis, or Settings. Tap (+) anytime to log an expense!',
                dots: '○  ○  ○  ●'
            }
        ];

        const data = steps[this.tutorialStep];
        if (this.tutorialTitle) this.tutorialTitle.textContent = data.title;
        if (this.tutorialDesc) this.tutorialDesc.textContent = data.desc;
        if (this.tutorialDots) this.tutorialDots.textContent = data.dots;
        if (this.btnPreviousTutorial) this.btnPreviousTutorial.disabled = this.tutorialStep === 0;
    },

    /* Exit Demo */
    openExitDemoModal() {
        if (this.exitDemoModal) this.exitDemoModal.classList.remove('hidden');
    },

    closeExitDemoModal() {
        if (this.exitDemoModal) this.exitDemoModal.classList.add('hidden');
    },

    executeExitDemo() {
        this.closeExitDemoModal();
        Storage.clearAllData();
        App.showToast('Exited Demo Mode');
        App.resetToWelcome();
    }
};

window.Settings = Settings;
