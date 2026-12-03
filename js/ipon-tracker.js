const IponTracker = {
    entryType: 'deposit',
    editingEntry: null,
    data: null,

    init() {
        this.entryModal = document.getElementById('ipon-entry-modal');
        this.goalModal = document.getElementById('ipon-goal-modal');
        if (!this.entryModal || !this.goalModal) return;

        this.simulationInput = document.getElementById('ipon-simulation-contribution');
        this.simulationFrequency = document.getElementById('ipon-simulation-frequency');
        this.simulationNote = document.getElementById('ipon-simulation-note');
        this.simulationInstructions = document.getElementById('ipon-simulation-instructions');
        this.simulation = Storage.getSavingsSimulation();

        document.getElementById('ipon-deposit').addEventListener('click', () => this.openEntryModal('deposit'));
        document.getElementById('ipon-withdraw').addEventListener('click', () => this.openEntryModal('withdrawal'));
        document.getElementById('ipon-edit-goal').addEventListener('click', () => this.openGoalModal());
        this.simulationInput.value = String(this.simulation.contribution);
        this.simulationFrequency.value = this.simulation.frequency;
        this.simulationInput.addEventListener('input', () => this.updateSimulation());
        this.simulationFrequency.addEventListener('change', () => this.updateSimulation());
        document.getElementById('ipon-simulation-toggle').addEventListener('click', event => {
            const button = event.currentTarget;
            const isExpanded = button.getAttribute('aria-expanded') === 'true';
            button.setAttribute('aria-expanded', String(!isExpanded));
            document.getElementById('ipon-simulation-content').classList.toggle('hidden', isExpanded);
        });
        document.getElementById('ipon-simulation-help').addEventListener('click', event => {
            const button = event.currentTarget;
            const isExpanded = button.getAttribute('aria-expanded') === 'true';
            button.setAttribute('aria-expanded', String(!isExpanded));
            this.simulationInstructions.classList.toggle('hidden', isExpanded);
        });
        document.getElementById('ipon-simulation-reset').addEventListener('click', () => this.resetSimulation());
        document.getElementById('ipon-entry-form').addEventListener('submit', event => this.saveEntry(event));
        document.getElementById('ipon-entry-delete').addEventListener('click', () => {
            if (this.editingEntry) this.deleteEntry(this.editingEntry);
        });
        document.getElementById('ipon-goal-form').addEventListener('submit', event => this.saveGoal(event));

        document.querySelectorAll('[data-close-modal]').forEach(button => {
            button.addEventListener('click', () => this.closeModals());
        });
        [this.entryModal, this.goalModal].forEach(modal => {
            modal.addEventListener('click', event => {
                if (event.target === modal) this.closeModals();
            });
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') this.closeModals();
        });

        this.refresh();
    },

    money(amount) {
        return `${Storage.getCurrencySymbol()}${Number(amount || 0).toLocaleString('en-PH', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    },

    totals(entries) {
        const totalAdded = entries.reduce((sum, entry) =>
            sum + (entry.type === 'deposit' ? Number(entry.amount) : 0), 0);
        const totalWithdrawn = entries.reduce((sum, entry) =>
            sum + (entry.type === 'withdrawal' ? Number(entry.amount) : 0), 0);
        return { totalAdded, totalWithdrawn, current: Math.max(0, totalAdded - totalWithdrawn) };
    },

    refresh() {
        this.data = Storage.getSavingsData();
        const totals = this.totals(this.data.entries);
        const allowanceBalance = Storage.getCurrentBalance();
        const goal = Number(this.data.goalAmount) || 0;
        const remaining = Math.max(0, goal - totals.current);
        const progress = goal ? Math.min(100, totals.current / goal * 100) : 0;

        document.getElementById('ipon-current-amount').textContent = this.money(totals.current);
        const allowanceEl = document.getElementById('ipon-allowance-balance');
        if (allowanceEl) allowanceEl.textContent = this.money(allowanceBalance);
        document.getElementById('ipon-total-added').textContent = this.money(totals.totalAdded);
        document.getElementById('ipon-total-withdrawn').textContent = this.money(totals.totalWithdrawn);
        document.getElementById('ipon-goal-title').textContent = goal > 0
            ? `Goal: ${this.data.goalName}`
            : 'Goal: No goal set';
        document.getElementById('ipon-goal-summary').textContent = goal > 0
            ? `${this.money(totals.current)} / ${this.money(goal)} (${Math.round(progress)}%) · ${this.money(remaining)} remaining`
            : 'Set a savings goal to track your progress.';
        document.getElementById('ipon-progress-fill').style.width = `${progress}%`;
        document.getElementById('ipon-progress').setAttribute('aria-valuenow', String(Math.round(progress)));
        this.renderSimulation(totals.current, goal);
        this.renderHistory(this.data.entries);
    },

    renderSimulation(current, goal) {
        const contribution = this.simulation.contribution;
        const frequency = this.simulation.frequency;
        const period = frequency === 'monthly' ? 'month' : 'week';
        const remaining = Math.max(0, goal - current);
        const projected = current + contribution;
        const projectedRemaining = Math.max(0, goal - projected);
        const actualProgress = goal > 0 ? Math.min(100, current / goal * 100) : 0;
        const projectedProgress = goal > 0 ? Math.min(100, projected / goal * 100) : 0;
        const periodLabel = frequency === 'monthly' ? 'month' : 'week';

        document.getElementById('ipon-simulation-currency').textContent = Storage.getCurrencySymbol();
        document.getElementById('ipon-simulation-actual-balance').textContent = this.money(current);
        document.getElementById('ipon-simulation-actual-target').textContent = goal > 0
            ? `Savings goal: ${this.money(goal)}`
            : 'Savings goal: Not set';
        document.getElementById('ipon-simulation-actual-fill').style.width = `${actualProgress}%`;
        document.getElementById('ipon-simulation-actual-progress').setAttribute('aria-valuenow', String(Math.round(actualProgress)));
        document.getElementById('ipon-simulation-actual-summary').textContent = goal > 0
            ? `${Math.round(actualProgress)}% complete · ${this.money(remaining)} remaining`
            : 'Set a goal to see progress';

        document.getElementById('ipon-simulation-projected-balance').textContent = this.money(projected);
        document.getElementById('ipon-simulation-projected-target').textContent =
            `After 1 ${periodLabel} · ${this.money(contribution)} per ${periodLabel}`;
        document.getElementById('ipon-simulation-projected-fill').style.width = `${projectedProgress}%`;
        document.getElementById('ipon-simulation-projected-progress').setAttribute('aria-valuenow', String(Math.round(projectedProgress)));
        document.getElementById('ipon-simulation-projected-summary').textContent = goal > 0
            ? `${Math.round(projectedProgress)}% projected · ${this.money(projectedRemaining)} remaining`
            : 'Set a goal to see projected progress';
        document.getElementById('ipon-simulation-remaining').textContent = goal > 0
            ? this.money(projectedRemaining)
            : 'Set a goal first';

        if (goal <= 0) {
            document.getElementById('ipon-simulation-time').textContent = 'Set a goal first';
            this.simulationNote.textContent =
                'Add a savings goal to see your progress and estimated time. This simulation never changes actual savings.';
        } else if (remaining === 0) {
            document.getElementById('ipon-simulation-time').textContent = 'Goal already reached';
            this.simulationNote.textContent =
                'This is only a simulation. Your actual savings change only when you confirm a real Add Ipon or Used Ipon transaction.';
        } else if (contribution <= 0) {
            document.getElementById('ipon-simulation-time').textContent = '—';
            this.simulationNote.textContent =
                'Enter a contribution above zero to estimate your timeline. This simulation never changes actual savings.';
        } else {
            const periods = Math.ceil(remaining / contribution);
            document.getElementById('ipon-simulation-time').textContent =
                `${periods} ${period}${periods === 1 ? '' : 's'}`;
            this.simulationNote.textContent =
                `At this rate, it may take ${periods} ${period}${periods === 1 ? '' : 's'} to reach your goal. This is only a simulation; actual savings change only when you confirm a real Add Ipon or Used Ipon transaction.`;
        }
    },

    updateSimulation() {
        const rawContribution = this.simulationInput.value;
        const contribution = rawContribution === '' ? 0 : Number(rawContribution);
        if (!Number.isFinite(contribution) || contribution < 0) {
            this.simulationNote.textContent = 'Enter zero or a positive contribution amount.';
            return;
        }

        this.simulation = {
            contribution,
            frequency: this.simulationFrequency.value === 'monthly' ? 'monthly' : 'weekly'
        };
        Storage.saveSavingsSimulation(this.simulation);
        const totals = this.totals(this.data.entries);
        this.renderSimulation(totals.current, Number(this.data.goalAmount) || 0);
    },

    resetSimulation() {
        Storage.resetSavingsSimulation();
        this.simulation = Storage.getSavingsSimulation();
        this.simulationInput.value = String(this.simulation.contribution);
        this.simulationFrequency.value = this.simulation.frequency;
        this.refresh();
    },

    renderHistory(entries) {
        const list = document.getElementById('ipon-history-list');
        list.replaceChildren();
        const sorted = [...entries].sort((a, b) => Number(b.dateMillis) - Number(a.dateMillis));
        if (!sorted.length) {
            const empty = document.createElement('p');
            empty.className = 'ipon-empty-state';
            empty.textContent = 'No personal savings recorded yet.';
            list.append(empty);
            return;
        }

        sorted.forEach(entry => {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = `ipon-history-row ${entry.type}`;
            const details = document.createElement('div');
            details.className = 'ipon-history-details';
            const title = document.createElement('strong');
            title.textContent = entry.type === 'deposit' ? 'Add Ipon' : 'Used Ipon';
            const date = document.createElement('span');
            date.textContent = new Date(Number(entry.dateMillis)).toLocaleString('en-PH', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit'
            });
            const amount = document.createElement('strong');
            amount.className = 'ipon-history-amount';
            amount.textContent = `${entry.type === 'deposit' ? '+' : '−'}${this.money(entry.amount)}`;
            details.append(title, date);
            row.setAttribute('aria-label', `Open ${title.textContent} ${this.money(entry.amount)}`);
            row.append(details, amount);
            row.addEventListener('click', () => this.openEditEntry(entry));
            list.append(row);
        });
    },

    updateEntryBalanceHint(type, editingEntry = null) {
        const hintEl = document.getElementById('ipon-entry-balance');
        if (!hintEl) return;
        const allowanceBalance = Storage.getCurrentBalance();
        const totals = this.totals(this.data ? this.data.entries : []);
        if (type === 'deposit') {
            const maxAdd = editingEntry ? allowanceBalance + Number(editingEntry.amount || 0) : allowanceBalance;
            hintEl.textContent = `Available Allowance Balance: ${this.money(Math.max(0, maxAdd))}`;
        } else {
            const maxUse = editingEntry ? totals.current + Number(editingEntry.amount || 0) : totals.current;
            hintEl.textContent = `Available Personal Savings: ${this.money(Math.max(0, maxUse))}`;
        }
    },

    openEntryModal(type) {
        this.entryType = type;
        this.editingEntry = null;
        const isDeposit = type === 'deposit';
        document.getElementById('ipon-entry-title').textContent = isDeposit ? 'Add Ipon' : 'Used Ipon';
        document.getElementById('ipon-entry-submit').textContent = isDeposit ? 'Add Ipon' : 'Used Ipon';
        document.getElementById('ipon-entry-currency').textContent = Storage.getCurrencySymbol();
        document.getElementById('ipon-entry-delete').classList.add('hidden');
        document.getElementById('ipon-entry-date').classList.add('hidden');
        this.updateEntryBalanceHint(type, null);
        document.getElementById('ipon-entry-form').reset();
        document.getElementById('ipon-entry-error').textContent = '';
        this.entryModal.classList.remove('hidden');
        document.getElementById('ipon-entry-amount').focus();
    },

    openEditEntry(entry) {
        this.editingEntry = entry;
        this.entryType = entry.type;
        const label = entry.type === 'deposit' ? 'Add Ipon' : 'Used Ipon';
        document.getElementById('ipon-entry-title').textContent = `Edit / View ${label}`;
        document.getElementById('ipon-entry-submit').textContent = 'Update';
        document.getElementById('ipon-entry-currency').textContent = Storage.getCurrencySymbol();
        document.getElementById('ipon-entry-amount').value = entry.amount;
        const date = new Date(Number(entry.dateMillis));
        document.getElementById('ipon-entry-date').textContent = `Recorded ${date.toLocaleString('en-PH', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit'
        })}`;
        document.getElementById('ipon-entry-date').classList.remove('hidden');
        document.getElementById('ipon-entry-delete').classList.remove('hidden');
        this.updateEntryBalanceHint(entry.type, entry);
        document.getElementById('ipon-entry-error').textContent = '';
        this.entryModal.classList.remove('hidden');
        document.getElementById('ipon-entry-amount').focus();
    },

    openGoalModal() {
        document.getElementById('ipon-goal-name-input').value = this.data.goalName;
        document.getElementById('ipon-goal-amount-input').value =
            this.data.goalAmount > 0 ? this.data.goalAmount : '';
        document.getElementById('ipon-goal-currency').textContent = Storage.getCurrencySymbol();
        document.getElementById('ipon-goal-error').textContent = '';
        this.goalModal.classList.remove('hidden');
        document.getElementById('ipon-goal-name-input').focus();
    },

    closeModals() {
        this.entryModal.classList.add('hidden');
        this.goalModal.classList.add('hidden');
        this.editingEntry = null;
        document.getElementById('ipon-entry-delete').classList.add('hidden');
        document.getElementById('ipon-entry-date').classList.add('hidden');
    },

    async saveEntry(event) {
        event.preventDefault();
        const amount = Number(document.getElementById('ipon-entry-amount').value);
        const entriesWithoutEdit = this.editingEntry
            ? this.data.entries.filter(entry => entry !== this.editingEntry)
            : this.data.entries;
        const totals = this.totals(entriesWithoutEdit);
        const currentAllowance = Storage.getCurrentBalance();
        const error = document.getElementById('ipon-entry-error');
        if (!Number.isFinite(amount) || amount <= 0) {
            error.textContent = 'Enter an amount greater than zero.';
            return;
        }

        if (this.entryType === 'deposit') {
            const oldAmount = this.editingEntry ? Number(this.editingEntry.amount || 0) : 0;
            const additionalNeeded = amount - oldAmount;
            if (additionalNeeded > currentAllowance) {
                error.textContent = `Insufficient allowance balance! Available: ${this.money(Math.max(0, currentAllowance + oldAmount))}. Please add allowance first.`;
                return;
            }
            if (this.editingEntry && totals.totalAdded + amount < totals.totalWithdrawn) {
                error.textContent = 'This amount would leave Used Ipon greater than your savings.';
                return;
            }
        } else {
            if (amount > totals.current) {
                error.textContent = `You can use up to ${this.money(totals.current)}.`;
                return;
            }
            if (this.editingEntry) {
                const reduction = Number(this.editingEntry.amount || 0) - amount;
                if (reduction > currentAllowance) {
                    error.textContent = `Cannot reduce this Used Ipon by ${this.money(reduction)} because your current allowance balance is ${this.money(currentAllowance)}.`;
                    return;
                }
            }
        }

        const label = this.entryType === 'deposit' ? 'Add Ipon' : 'Used Ipon';
        const isEditing = Boolean(this.editingEntry);
        const confirmMsg = isEditing
            ? `Save changes to this ${label} record for ${this.money(amount)}?`
            : (this.entryType === 'deposit'
                ? `Move ${this.money(amount)} from your Allowance Balance to Ipon Savings?`
                : `Move ${this.money(amount)} from your Ipon Savings back to your Allowance Balance?`);
        const confirmed = await App.confirm(confirmMsg, {
            title: isEditing ? `Update ${label}` : label,
            confirmText: isEditing ? 'Update' : 'Confirm'
        });
        if (!confirmed) {
            return;
        }

        if (isEditing) {
            this.editingEntry.amount = amount;
        } else {
            this.data.entries.unshift({
                id: Date.now(),
                type: this.entryType,
                amount,
                dateMillis: Date.now()
            });
        }
        Storage.saveSavingsData(this.data);
        this.closeModals();
        if (window.App && typeof window.App.showToast === 'function') {
            App.showToast(isEditing ? `${label} updated!` : `${label} recorded!`);
        }
        this.refresh();
    },

    async deleteEntry(entry) {
        const remainingEntries = this.data.entries.filter(item => item !== entry);
        if (entry.type === 'deposit') {
            const remainingTotals = this.totals(remainingEntries);
            if (remainingTotals.totalAdded < remainingTotals.totalWithdrawn) {
                await App.alert('This Add Ipon record is needed to cover the Used Ipon history. Update or delete the related Used Ipon records first.', {
                    title: 'Cannot Delete Record'
                });
                return;
            }
        } else {
            const currentAllowance = Storage.getCurrentBalance();
            if (Number(entry.amount || 0) > currentAllowance) {
                await App.alert(`Cannot delete this Used Ipon record of ${this.money(entry.amount)} because your current allowance balance is ${this.money(currentAllowance)}.`, {
                    title: 'Cannot Delete Record'
                });
                return;
            }
        }

        const label = entry.type === 'deposit' ? 'Add Ipon' : 'Used Ipon';
        const confirmed = await App.confirm(`Delete this ${label} record for ${this.money(entry.amount)}? This cannot be undone.`, {
            title: `Delete ${label}`,
            confirmText: 'Delete',
            danger: true
        });
        if (!confirmed) {
            return;
        }

        this.data.entries = remainingEntries;
        Storage.saveSavingsData(this.data);
        if (this.editingEntry === entry) this.closeModals();
        if (window.App && typeof window.App.showToast === 'function') {
            App.showToast(`${label} deleted`);
        }
        this.refresh();
    },

    saveGoal(event) {
        event.preventDefault();
        const name = document.getElementById('ipon-goal-name-input').value.trim();
        const amount = Number(document.getElementById('ipon-goal-amount-input').value);
        const error = document.getElementById('ipon-goal-error');
        if (!name) {
            error.textContent = 'Enter a name for your goal.';
            return;
        }
        if (!Number.isFinite(amount) || amount <= 0) {
            error.textContent = 'Enter a goal amount greater than zero.';
            return;
        }

        this.data.goalName = name;
        this.data.goalAmount = amount;
        Storage.saveSavingsData(this.data);
        this.closeModals();
        if (window.App && typeof window.App.showToast === 'function') {
            App.showToast('Savings goal updated!');
        }
        this.refresh();
    }
};

window.IponTracker = IponTracker;

document.addEventListener('DOMContentLoaded', () => IponTracker.init());
