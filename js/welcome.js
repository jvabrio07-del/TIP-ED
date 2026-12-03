/* Welcome & Onboarding Controller */

const Welcome = {
    currentStep: 0,
    tempName: '',
    tempCurrency: 'Philippines (PHP)',
    tempSources: ['Parents / Guardian'],
    tempFrequency: 'Weekly',

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.goToStep(0);
    },

    cacheDOM() {
        this.container = document.getElementById('welcome-view');
        this.steps = document.querySelectorAll('.onboarding-step');

        // Step 1 controls
        this.btnGetStarted = document.getElementById('btn-get-started');

        // Disclaimer controls
        this.btnDisclaimerExit = document.getElementById('btn-disclaimer-exit');
        this.btnDisclaimerContinue = document.getElementById('btn-disclaimer-continue');

        // Step 2 controls
        this.etName = document.getElementById('et-onboard-name');
        this.spCurrency = document.getElementById('sp-onboard-currency');
        this.btnStep2Back = document.getElementById('btn-step2-back');
        this.btnStep2Next = document.getElementById('btn-step2-next');

        // Step 3 controls
        this.sourceOptions = document.querySelectorAll('.source-option');
        this.btnStep3Back = document.getElementById('btn-step3-back');
        this.btnStep3Next = document.getElementById('btn-step3-next');

        // Step 4 controls
        this.frequencyOptions = document.querySelectorAll('.frequency-option');
        this.btnStep4Back = document.getElementById('btn-step4-back');
        this.btnStep4Start = document.getElementById('btn-step4-start');

        // Demo modal controls
        this.demoModal = document.getElementById('demo-confirm-dialog');
        this.btnConfirmDemo = document.getElementById('btn-confirm-demo');
        this.btnUseRegular = document.getElementById('btn-use-regular');
        this.demoMsg = document.getElementById('demo-confirm-msg');
    },

    bindEvents() {
        // Step 1 (Splash -> Before We Start)
        if (this.btnGetStarted) {
            this.btnGetStarted.addEventListener('click', () => this.goToStep(1));
        }

        // Before We Start (Disclaimer)
        if (this.btnDisclaimerExit) {
            this.btnDisclaimerExit.addEventListener('click', () => this.goToStep(0));
        }

        if (this.btnDisclaimerContinue) {
            this.btnDisclaimerContinue.addEventListener('click', () => this.goToStep(2));
        }

        // Step 2 (Name & Currency)
        if (this.btnStep2Back) {
            this.btnStep2Back.addEventListener('click', () => this.goToStep(1));
        }

        if (this.btnStep2Next) {
            this.btnStep2Next.addEventListener('click', () => this.handleStep2Next());
        }

        // Step 3 (Multi-select)
        this.sourceOptions.forEach(option => {
            option.addEventListener('click', (e) => {
                const checkbox = option.querySelector('input[type="checkbox"]');
                if (!checkbox) return;
                if (e.target !== checkbox) {
                    checkbox.checked = !checkbox.checked;
                }
                option.classList.toggle('selected', checkbox.checked);
            });
        });

        if (this.btnStep3Back) {
            this.btnStep3Back.addEventListener('click', () => this.goToStep(2));
        }

        if (this.btnStep3Next) {
            this.btnStep3Next.addEventListener('click', () => this.handleStep3Next());
        }

        // Step 4 (Single select)
        this.frequencyOptions.forEach(option => {
            option.addEventListener('click', () => {
                this.frequencyOptions.forEach(opt => {
                    opt.classList.remove('selected');
                    opt.querySelector('input[type="radio"]').checked = false;
                });
                const radio = option.querySelector('input[type="radio"]');
                radio.checked = true;
                option.classList.add('selected');
                this.tempFrequency = radio.value;
            });
        });

        if (this.btnStep4Back) {
            this.btnStep4Back.addEventListener('click', () => this.goToStep(3));
        }

        if (this.btnStep4Start) {
            this.btnStep4Start.addEventListener('click', () => this.completeOnboarding());
        }

        // Demo modal
        if (this.btnConfirmDemo) {
            this.btnConfirmDemo.addEventListener('click', () => this.setupDemoAccount());
        }

        if (this.btnUseRegular) {
            this.btnUseRegular.addEventListener('click', () => {
                this.closeDemoModal();
                Storage.setDemoMode(false);
                this.goToStep(3);
            });
        }
    },

    goToStep(stepIndex) {
        const maxStep = Math.max(0, this.steps.length - 1);
        this.currentStep = Math.max(0, Math.min(maxStep, stepIndex));
        this.steps.forEach((step, idx) => {
            if (idx === this.currentStep) {
                step.classList.add('active');
            } else {
                step.classList.remove('active');
            }
        });
        if (this.container) {
            this.container.scrollTop = 0;
        }
    },

    handleStep2Next() {
        const inputName = this.etName.value.trim();
        if (!inputName) {
            App.showToast('Please enter your name');
            this.etName.focus();
            return;
        }

        const selectedCurrency = this.spCurrency.value;
        const lower = inputName.toLowerCase();

        this.tempName = inputName;
        this.tempCurrency = selectedCurrency;

        if (lower === 'demo' || lower === 'demouser' || lower === 'demo user' || lower === 'demo account') {
            this.showDemoConfirmationDialog(inputName);
            return;
        }

        this.goToStep(3);
    },

    handleStep3Next() {
        const selected = [];
        this.sourceOptions.forEach(opt => {
            const checkbox = opt.querySelector('input[type="checkbox"]');
            if (checkbox && checkbox.checked) {
                selected.push(opt.dataset.value || checkbox.value);
            }
        });

        if (selected.length === 0) {
            App.showToast('Please select at least one source');
            return;
        }

        this.tempSources = selected;
        this.goToStep(4);
    },

    showDemoConfirmationDialog(enteredName) {
        if (this.demoMsg) {
            this.demoMsg.textContent = `You entered '${enteredName}'. Would you like to enable Demo Mode with pre-populated sample dummy expenses across Weeks 1 to 4?`;
        }
        if (this.demoModal) {
            this.demoModal.classList.remove('hidden');
        }
    },

    closeDemoModal() {
        if (this.demoModal) {
            this.demoModal.classList.add('hidden');
        }
    },

    setupDemoAccount() {
        this.closeDemoModal();
        Storage.setDemoMode(true);
        Storage.setUserName('Demo User');
        Storage.setCurrency(this.tempCurrency || 'Philippines (PHP)');
        Storage.setFundingSource('Parents / Guardian');
        Storage.setReceiveFrequency('Weekly');
        Storage.seedDemoData();
        Storage.setOnboardingCompleted(true);

        App.showToast('Demo Mode active! Sample data loaded.');
        App.onOnboardingComplete();
    },

    completeOnboarding() {
        Storage.setUserName(this.tempName || 'User');
        Storage.setCurrency(this.tempCurrency || 'Philippines (PHP)');
        Storage.setFundingSource(this.tempSources.join(', '));
        Storage.setReceiveFrequency(this.tempFrequency || 'Weekly');
        Storage.setDemoMode(false);
        Storage.saveQuickExpenses([]);
        Storage.saveTransactions([]);
        Storage.setOnboardingCompleted(true);

        App.showToast('Welcome to TIP\'ED!');
        App.onOnboardingComplete();
    },

    show() {
        if (this.container) {
            this.container.classList.remove('hidden');
            this.goToStep(0);
        }
    },

    hide() {
        if (this.container) {
            this.container.classList.add('hidden');
        }
    }
};

window.Welcome = Welcome;
