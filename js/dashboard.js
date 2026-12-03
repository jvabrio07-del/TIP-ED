/* Dashboard Controller */

const Dashboard = {
    selectedTransaction: null,

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.refresh();
    },

    cacheDOM() {
        // Headers
        this.tvGreeting = document.getElementById('tv-greeting');
        this.tvBalance = document.getElementById('tv-balance');
        this.tvTotalSpent = document.getElementById('tv-total-spent');
        this.tvTotalSpentLabel = document.getElementById('tv-total-spent-label');
        this.tvDailyBudget = document.getElementById('tv-daily-budget');
        this.tvDailyBudgetLabel = document.getElementById('tv-daily-budget-label');

        // Lists
        this.quickExpensesContainer = document.getElementById('quick-expenses-list');
        this.emptyQuickExpenses = document.getElementById('empty-quick-expenses');
        this.recentHistoryContainer = document.getElementById('recent-history-list');
        this.emptyRecentHistory = document.getElementById('empty-recent-history');

        // Buttons
        this.btnAddIncome = document.getElementById('btn-add-income');
        this.cardTotalSpent = document.getElementById('card-total-spent');
        this.cardDailyBudget = document.getElementById('card-daily-budget');
        this.btnManageQuick = document.getElementById('btn-manage-quick');
        this.btnViewAllHistory = document.getElementById('btn-view-all-history');
        this.fabAddExpense = document.getElementById('fab-add-expense');

        // Modals
        this.modalAddIncome = document.getElementById('modal-add-income');
        this.modalAddExpense = document.getElementById('modal-add-expense');
        this.modalEditExpense = document.getElementById('modal-edit-expense');
        this.modalSetPeriod = document.getElementById('modal-set-period');
        this.modalSetDailyBudget = document.getElementById('modal-set-daily-budget');
        this.modalManageQuick = document.getElementById('modal-manage-quick');
    },

    bindEvents() {
        // Income modal
        if (this.btnAddIncome) {
            this.btnAddIncome.addEventListener('click', () => this.openAddIncomeModal());
        }

        // Period modal
        if (this.cardTotalSpent) {
            this.cardTotalSpent.addEventListener('click', () => this.openPeriodModal());
        }

        // Daily budget limit modal
        if (this.cardDailyBudget) {
            this.cardDailyBudget.addEventListener('click', () => this.openDailyBudgetModal());
        }

        // Manage quick expenses modal
        if (this.btnManageQuick) {
            this.btnManageQuick.addEventListener('click', () => this.openManageQuickModal());
        }

        // View All History -> Switch to History Tab
        if (this.btnViewAllHistory) {
            this.btnViewAllHistory.addEventListener('click', () => {
                if (window.Nav) window.Nav.switchTab(1);
            });
        }

        // FAB -> Open Add Expense Modal
        if (this.fabAddExpense) {
            this.fabAddExpense.addEventListener('click', () => this.openAddExpenseModal());
        }

        // Horizontal scroll support (wheel + drag) for Quick Expenses on mobile/narrow views
        this.bindQuickExpensesScroll();

        // Modal Action Bindings
        this.bindModalActions();
    },

    bindQuickExpensesScroll() {
        const scroller = this.quickExpensesContainer;
        if (!scroller || scroller.dataset.scrollBound === '1') return;
        scroller.dataset.scrollBound = '1';

        // Convert vertical mouse wheel to horizontal scroll when horizontally scrollable
        scroller.addEventListener('wheel', (e) => {
            if (scroller.scrollWidth <= scroller.clientWidth) return;
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                scroller.scrollLeft += e.deltaY;
            }
        }, { passive: false });

        // Pointer drag-to-scroll (allows swiping with mouse or touch without using scrollbar)
        let isPointerDown = false;
        let startX = 0;
        let startScrollLeft = 0;
        let moved = false;

        scroller.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'touch' || scroller.scrollWidth <= scroller.clientWidth) return;
            isPointerDown = true;
            moved = false;
            startX = e.clientX;
            startScrollLeft = scroller.scrollLeft;
            scroller.classList.add('is-dragging');
        });

        window.addEventListener('pointermove', (e) => {
            if (!isPointerDown) return;
            const dx = e.clientX - startX;
            if (Math.abs(dx) > 6) moved = true;
            if (moved) {
                scroller.scrollLeft = startScrollLeft - dx;
            }
        });

        const endDrag = () => {
            if (!isPointerDown) return;
            isPointerDown = false;
            scroller.classList.remove('is-dragging');
            if (moved) {
                scroller.dataset.suppressClick = '1';
                setTimeout(() => {
                    delete scroller.dataset.suppressClick;
                }, 60);
            }
        };

        window.addEventListener('pointerup', endDrag);
        window.addEventListener('pointercancel', endDrag);
    },

    bindModalActions() {
        // Add Income
        const btnSaveIncome = document.getElementById('btn-save-income');
        const btnCancelIncome = document.getElementById('btn-cancel-income');
        if (btnSaveIncome) btnSaveIncome.addEventListener('click', () => this.saveIncome());
        if (btnCancelIncome) btnCancelIncome.addEventListener('click', () => this.closeModal(this.modalAddIncome));

        // Add Expense
        const btnSaveExpense = document.getElementById('btn-save-expense');
        const btnCancelExpense = document.getElementById('btn-cancel-expense');
        if (btnSaveExpense) btnSaveExpense.addEventListener('click', () => this.saveExpense());
        if (btnCancelExpense) btnCancelExpense.addEventListener('click', () => this.closeModal(this.modalAddExpense));

        // Edit Expense
        const btnUpdateExpense = document.getElementById('btn-update-expense');
        const btnDeleteExpense = document.getElementById('btn-delete-expense');
        const btnCancelEdit = document.getElementById('btn-cancel-edit');
        if (btnUpdateExpense) btnUpdateExpense.addEventListener('click', () => this.updateExpense());
        if (btnDeleteExpense) btnDeleteExpense.addEventListener('click', () => this.deleteExpense());
        if (btnCancelEdit) btnCancelEdit.addEventListener('click', () => this.closeModal(this.modalEditExpense));

        // Period Target
        const btnSavePeriod = document.getElementById('btn-save-period');
        const btnCancelPeriod = document.getElementById('btn-cancel-period');
        if (btnSavePeriod) btnSavePeriod.addEventListener('click', () => this.savePeriod());
        if (btnCancelPeriod) btnCancelPeriod.addEventListener('click', () => this.closeModal(this.modalSetPeriod));

        // Daily Budget
        const btnSaveDailyLimit = document.getElementById('btn-save-daily-limit');
        const btnCancelDailyLimit = document.getElementById('btn-cancel-daily-limit');
        if (btnSaveDailyLimit) btnSaveDailyLimit.addEventListener('click', () => this.saveDailyLimit());
        if (btnCancelDailyLimit) btnCancelDailyLimit.addEventListener('click', () => this.closeModal(this.modalSetDailyBudget));

        // Manage Quick Expenses
        const btnSaveQuickProduct = document.getElementById('btn-save-quick-product');
        const btnCloseManageQuick = document.getElementById('btn-close-manage-quick');
        if (btnSaveQuickProduct) btnSaveQuickProduct.addEventListener('click', () => this.saveQuickProduct());
        if (btnCloseManageQuick) btnCloseManageQuick.addEventListener('click', () => this.closeModal(this.modalManageQuick));
    },

    refresh() {
        if (!Storage.isOnboardingCompleted()) return;

        const userName = Storage.getUserName();
        if (this.tvGreeting) this.tvGreeting.textContent = `${userName}!`;

        const symbol = Storage.getCurrencySymbol();
        const balance = Storage.getCurrentBalance();
        const period = Storage.getTotalSpentPeriod();
        const totalSpent = Storage.getTotalSpentForPeriod(period);
        const spentToday = Storage.getTotalSpentToday();
        const dailyLimit = Storage.getSpendDailyTarget();

        // Balance display
        if (this.tvBalance) {
            this.tvBalance.textContent = `${symbol} ${this.formatNumber(balance)}`;
            this.tvBalance.classList.toggle('negative', balance < 0);
        }

        // Total spent display
        if (this.tvTotalSpentLabel) {
            this.tvTotalSpentLabel.textContent = `Total spent (${period}):`;
        }
        if (this.tvTotalSpent) {
            this.tvTotalSpent.textContent = `${symbol} ${this.formatNumber(totalSpent)}`;
        }

        // Daily budget display
        if (this.tvDailyBudget) {
            if (dailyLimit > 0) {
                this.tvDailyBudget.textContent = `${symbol} ${this.formatNumber(spentToday)} / ${symbol} ${this.formatNumber(dailyLimit)}`;
                this.tvDailyBudget.classList.toggle('exceeded', spentToday > dailyLimit);
            } else {
                this.tvDailyBudget.textContent = `${symbol} ${this.formatNumber(spentToday)}`;
                this.tvDailyBudget.classList.remove('exceeded');
            }
        }

        this.renderQuickExpenses();
        this.renderRecentHistory();
        if (window.History && typeof window.History.refresh === 'function') {
            window.History.refresh();
        }
    },

    /* Quick Expenses */
    renderQuickExpenses() {
        if (!this.quickExpensesContainer) return;
        const quicks = Storage.getQuickExpenses();

        if (!quicks || quicks.length === 0) {
            if (this.emptyQuickExpenses) this.emptyQuickExpenses.classList.remove('hidden');
            this.quickExpensesContainer.classList.add('hidden');
            return;
        }

        if (this.emptyQuickExpenses) this.emptyQuickExpenses.classList.add('hidden');
        this.quickExpensesContainer.classList.remove('hidden');

        const symbol = Storage.getCurrencySymbol();
        this.quickExpensesContainer.innerHTML = '';

        quicks.forEach(item => {
            const card = document.createElement('div');
            card.className = 'quick-expense-card';
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');

            card.innerHTML = `
                <div class="quick-icon-box">
                    ${this.getCategoryIcon(item.category)}
                </div>
                <span class="quick-card-title">${this.escapeHTML(item.title)}</span>
                <span class="quick-card-amount">${symbol} ${this.formatNumber(item.amount)}</span>
            `;

            const triggerQuick = () => {
                if (this.quickExpensesContainer && this.quickExpensesContainer.dataset.suppressClick === '1') {
                    return;
                }
                this.logQuickExpense(item);
            };

            card.addEventListener('click', triggerQuick);
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerQuick();
                }
            });

            this.quickExpensesContainer.appendChild(card);
        });
    },

    async logQuickExpense(item) {
        const balance = Storage.getCurrentBalance();
        const symbol = Storage.getCurrencySymbol();

        if (item.amount > balance) {
            await App.alert(`Your current balance is ${symbol} ${this.formatNumber(balance)}.\nYou cannot log this expense of ${symbol} ${this.formatNumber(item.amount)} because your funds are insufficient. Please add allowance first.`, {
                title: 'Insufficient Balance'
            });
            return;
        }

        const confirmed = await App.confirm(`Record "${item.title}" as an expense for ${symbol} ${this.formatNumber(item.amount)}?`, {
            title: 'Record Quick Expense',
            confirmText: 'Record'
        });
        if (!confirmed) {
            return;
        }

        Storage.addTransaction({
            title: item.title,
            amount: item.amount,
            category: item.category,
            notes: 'Quick Expense',
            isIncome: false,
            isOutsideTarget: false
        });

        Storage.incrementQuickExpenseCount(item.title);
        App.showToast(`Expense logged: ${item.title}`);
        if (window.History && typeof window.History.showNewExpense === 'function') {
            window.History.showNewExpense();
        }
        this.refresh();
    },

    /* Recent History */
    renderRecentHistory() {
        if (!this.recentHistoryContainer) return;
        const recents = Storage.getRecentTransactions(5);

        if (!recents || recents.length === 0) {
            if (this.emptyRecentHistory) this.emptyRecentHistory.classList.remove('hidden');
            this.recentHistoryContainer.innerHTML = '';
            return;
        }

        if (this.emptyRecentHistory) this.emptyRecentHistory.classList.add('hidden');
        const symbol = Storage.getCurrencySymbol();
        this.recentHistoryContainer.innerHTML = '';

        recents.forEach(trans => {
            const row = document.createElement('div');
            row.className = 'transaction-item-row';
            row.setAttribute('role', 'button');
            row.setAttribute('tabindex', '0');

            const prefix = trans.isIncome ? '+' : '-';
            const amountClass = trans.isIncome ? 'income' : 'expense';

            row.innerHTML = `
                <div class="trans-info-box">
                    <span class="trans-title">${this.escapeHTML(trans.category)}: ${this.escapeHTML(trans.title)}</span>
                    <span class="trans-timestamp">${this.escapeHTML(trans.timestampStr || '')}${trans.updatedAtMillis ? ' · Updated' : ''}</span>
                </div>
                <span class="trans-amount ${amountClass}">${prefix} ${symbol} ${this.formatNumber(trans.amount)}</span>
            `;

            row.addEventListener('click', () => {
                this.openEditExpenseModal(trans);
            });
            row.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.openEditExpenseModal(trans);
                }
            });

            this.recentHistoryContainer.appendChild(row);
        });
    },

    /* Add Income */
    openAddIncomeModal() {
        const etTitle = document.getElementById('et-income-title');
        const etAmount = document.getElementById('et-income-amount');
        if (etTitle) etTitle.value = '';
        if (etAmount) etAmount.value = '';
        this.openModal(this.modalAddIncome);
    },

    async saveIncome() {
        const etTitle = document.getElementById('et-income-title');
        const etAmount = document.getElementById('et-income-amount');
        let title = etTitle ? etTitle.value.trim() : '';
        const amountStr = etAmount ? etAmount.value.trim() : '';

        if (!title) title = 'Allowance / Income';
        if (!amountStr || isNaN(amountStr) || parseFloat(amountStr) <= 0) {
            App.showToast('Please enter a valid amount');
            return;
        }

        const amount = parseFloat(amountStr);
        const symbol = Storage.getCurrencySymbol();
        const confirmed = await App.confirm(`Add "${title}" as income for ${symbol} ${this.formatNumber(amount)}?`, {
            title: 'Add Income',
            confirmText: 'Add'
        });
        if (!confirmed) {
            return;
        }

        Storage.addTransaction({
            title: title,
            amount: amount,
            category: 'Income',
            notes: 'Allowance',
            isIncome: true,
            isOutsideTarget: false
        });

        this.closeModal(this.modalAddIncome);
        App.showToast('Income added successfully!');
        this.refresh();
    },

    /* Add Expense */
    openAddExpenseModal() {
        const etTitle = document.getElementById('et-expense-title');
        const etAmount = document.getElementById('et-expense-amount');
        const spCat = document.getElementById('sp-expense-category');
        const etNotes = document.getElementById('et-expense-notes');
        const cbOutside = document.getElementById('cb-add-outside');

        if (etTitle) etTitle.value = '';
        if (etAmount) etAmount.value = '';
        if (etNotes) etNotes.value = '';
        if (spCat) spCat.value = 'Food';
        if (cbOutside) cbOutside.checked = false;

        this.openModal(this.modalAddExpense);
    },

    async saveExpense() {
        const etTitle = document.getElementById('et-expense-title');
        const etAmount = document.getElementById('et-expense-amount');
        const spCat = document.getElementById('sp-expense-category');
        const etNotes = document.getElementById('et-expense-notes');
        const cbOutside = document.getElementById('cb-add-outside');

        const title = etTitle ? etTitle.value.trim() : '';
        const amountStr = etAmount ? etAmount.value.trim() : '';
        const category = spCat ? spCat.value : 'Other';
        const notes = etNotes ? etNotes.value.trim() : '';

        if (!title) {
            App.showToast('Please enter item name');
            return;
        }
        if (!amountStr || isNaN(amountStr) || parseFloat(amountStr) <= 0) {
            App.showToast('Please enter a valid amount');
            return;
        }

        const amount = parseFloat(amountStr);
        const balance = Storage.getCurrentBalance();
        const symbol = Storage.getCurrencySymbol();

        if (amount > balance) {
            await App.alert(`Your current balance is ${symbol} ${this.formatNumber(balance)}.\nYou cannot log this expense of ${symbol} ${this.formatNumber(amount)} because your funds are insufficient. Please add allowance first.`, {
                title: 'Insufficient Balance'
            });
            return;
        }

        const confirmed = await App.confirm(`Save "${title}" as a ${category} expense for ${symbol} ${this.formatNumber(amount)}?`, {
            title: 'Save Expense',
            confirmText: 'Save'
        });
        if (!confirmed) {
            return;
        }

        Storage.addTransaction({
            title: title,
            amount: amount,
            category: category,
            notes: notes,
            isIncome: false,
            isOutsideTarget: cbOutside ? cbOutside.checked : false
        });

        this.closeModal(this.modalAddExpense);
        App.showToast('Expense recorded!');
        if (window.History && typeof window.History.showNewExpense === 'function') {
            window.History.showNewExpense();
        }
        this.refresh();
    },

    /* Edit / View Expense */
    openEditExpenseModal(trans) {
        this.selectedTransaction = trans;
        const etTitle = document.getElementById('et-edit-title');
        const etAmount = document.getElementById('et-edit-amount');
        const spCat = document.getElementById('sp-edit-category');
        const etNotes = document.getElementById('et-edit-notes');
        const cbOutside = document.getElementById('cb-edit-outside');
        const heading = document.getElementById('edit-transaction-heading');
        const titleLabel = document.getElementById('edit-transaction-title-label');
        const categoryGroup = document.getElementById('edit-expense-category-group');
        const outsideRow = document.getElementById('edit-expense-outside-row');

        if (etTitle) etTitle.value = trans.title || '';
        if (etAmount) etAmount.value = trans.amount || '';
        if (spCat) spCat.value = trans.category || 'Food';
        if (etNotes) etNotes.value = trans.notes || '';
        if (cbOutside) cbOutside.checked = Boolean(trans.isOutsideTarget);
        if (heading) heading.textContent = trans.isIncome ? 'Edit / View Income' : 'Edit / View Expense';
        if (titleLabel) titleLabel.textContent = trans.isIncome ? 'Income Title:' : 'Item Name:';
        if (categoryGroup) categoryGroup.classList.toggle('hidden', Boolean(trans.isIncome));
        if (outsideRow) outsideRow.classList.toggle('hidden', Boolean(trans.isIncome));

        this.openModal(this.modalEditExpense);
    },

    async updateExpense() {
        if (!this.selectedTransaction) return;

        const etTitle = document.getElementById('et-edit-title');
        const etAmount = document.getElementById('et-edit-amount');
        const spCat = document.getElementById('sp-edit-category');
        const etNotes = document.getElementById('et-edit-notes');
        const cbOutside = document.getElementById('cb-edit-outside');

        const title = etTitle ? etTitle.value.trim() : '';
        const amountStr = etAmount ? etAmount.value.trim() : '';

        if (!title || !amountStr || isNaN(amountStr) || parseFloat(amountStr) <= 0) {
            App.showToast('Please enter valid details');
            return;
        }

        const newAmount = parseFloat(amountStr);
        const diff = newAmount - (this.selectedTransaction.amount || 0);
        const currentBalance = Storage.getCurrentBalance();

        if (!this.selectedTransaction.isIncome && diff > currentBalance) {
            const symbol = Storage.getCurrencySymbol();
            await App.alert(`Updating this expense requires ${symbol} ${this.formatNumber(diff)} more funds. Please add allowance first.`, {
                title: 'Insufficient Balance'
            });
            return;
        }

        const symbol = Storage.getCurrencySymbol();
        const transactionType = this.selectedTransaction.isIncome ? 'income' : 'expense';
        const confirmed = await App.confirm(`Save changes to this ${transactionType} "${title}" for ${symbol} ${this.formatNumber(newAmount)}?`, {
            title: 'Update Transaction',
            confirmText: 'Update'
        });
        if (!confirmed) {
            return;
        }

        this.selectedTransaction.title = title;
        this.selectedTransaction.amount = newAmount;
        this.selectedTransaction.notes = etNotes ? etNotes.value.trim() : '';
        if (!this.selectedTransaction.isIncome) {
            this.selectedTransaction.category = spCat ? spCat.value : 'Other';
            this.selectedTransaction.isOutsideTarget = cbOutside ? cbOutside.checked : false;
        }

        Storage.updateTransaction(this.selectedTransaction);
        this.closeModal(this.modalEditExpense);
        App.showToast('Transaction updated!');
        this.refresh();
    },

    async deleteExpense() {
        if (!this.selectedTransaction) return;
        const transactionType = this.selectedTransaction.isIncome ? 'income' : 'expense';
        const confirmed = await App.confirm(`Delete this ${transactionType} record "${this.selectedTransaction.title}"? This cannot be undone.`, {
            title: 'Delete Transaction',
            confirmText: 'Delete',
            danger: true
        });
        if (!confirmed) {
            return;
        }

        Storage.deleteTransaction(this.selectedTransaction.id);
        this.closeModal(this.modalEditExpense);
        App.showToast('Transaction deleted');
        this.refresh();
    },

    /* Period Modal */
    openPeriodModal() {
        const spPeriod = document.getElementById('sp-calc-period');
        if (spPeriod) spPeriod.value = Storage.getTotalSpentPeriod();
        this.openModal(this.modalSetPeriod);
    },

    savePeriod() {
        const spPeriod = document.getElementById('sp-calc-period');
        if (spPeriod) {
            Storage.setTotalSpentPeriod(spPeriod.value);
            App.showToast('Calculation period updated!');
            this.closeModal(this.modalSetPeriod);
            this.refresh();
        }
    },

    /* Daily Budget Limit Modal */
    openDailyBudgetModal() {
        const etLimit = document.getElementById('et-daily-budget-limit');
        const limit = Storage.getSpendDailyTarget();
        if (etLimit) etLimit.value = limit > 0 ? limit : '';
        this.openModal(this.modalSetDailyBudget);
    },

    saveDailyLimit() {
        const etLimit = document.getElementById('et-daily-budget-limit');
        const limitStr = etLimit ? etLimit.value.trim() : '';
        const limit = limitStr ? parseFloat(limitStr) : 0;
        Storage.setSpendDailyTarget(limit);
        App.showToast('Daily budget limit updated!');
        this.closeModal(this.modalSetDailyBudget);
        this.refresh();
    },

    /* Manage Quick Expenses Modal */
    openManageQuickModal() {
        this.renderManageQuickList();
        const etName = document.getElementById('et-new-quick-name');
        const etPrice = document.getElementById('et-new-quick-price');
        if (etName) etName.value = '';
        if (etPrice) etPrice.value = '';
        this.openModal(this.modalManageQuick);
    },

    renderManageQuickList() {
        const listContainer = document.getElementById('manage-quick-items-list');
        const tvCount = document.getElementById('tv-manage-quick-count');
        const emptyText = document.getElementById('empty-manage-quick');
        if (!listContainer) return;

        const quicks = Storage.getQuickExpenses();
        const symbol = Storage.getCurrencySymbol();
        if (tvCount) tvCount.textContent = `(${quicks.length}/8 items)`;

        listContainer.innerHTML = '';
        if (quicks.length === 0) {
            if (emptyText) emptyText.classList.remove('hidden');
            return;
        }

        if (emptyText) emptyText.classList.add('hidden');
        quicks.forEach((item, index) => {
            const row = document.createElement('div');
            row.className = 'manage-quick-item-row';
            row.innerHTML = `
                <div class="manage-quick-item-info">
                    <span class="manage-quick-item-title">${this.escapeHTML(item.title)}</span>
                    <span class="manage-quick-item-price">${symbol} ${this.formatNumber(item.amount)}</span>
                </div>
                <div class="manage-quick-item-controls">
                    <button class="btn-reorder-quick" type="button" aria-label="Move ${this.escapeHTML(item.title)} up" ${index === 0 ? 'disabled' : ''}>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z"/></svg>
                    </button>
                    <button class="btn-reorder-quick" type="button" aria-label="Move ${this.escapeHTML(item.title)} down" ${index === quicks.length - 1 ? 'disabled' : ''}>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>
                    </button>
                <button class="btn-delete-quick" aria-label="Delete ${this.escapeHTML(item.title)}">
                    <svg viewBox="0 0 24 24"><path d="M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"/></svg>
                </button>
                </div>
            `;

            const reorderButtons = row.querySelectorAll('.btn-reorder-quick');
            reorderButtons[0].addEventListener('click', () => this.moveQuickExpense(index, -1));
            reorderButtons[1].addEventListener('click', () => this.moveQuickExpense(index, 1));

            row.querySelector('.btn-delete-quick').addEventListener('click', () => {
                Storage.deleteQuickExpense(item.id);
                this.renderManageQuickList();
                this.renderQuickExpenses();
            });

            listContainer.appendChild(row);
        });
    },

    moveQuickExpense(index, direction) {
        const quicks = Storage.getQuickExpenses();
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= quicks.length) return;

        [quicks[index], quicks[targetIndex]] = [quicks[targetIndex], quicks[index]];
        Storage.saveQuickExpenses(quicks);
        this.renderManageQuickList();
        this.renderQuickExpenses();
    },

    saveQuickProduct() {
        const etName = document.getElementById('et-new-quick-name');
        const etPrice = document.getElementById('et-new-quick-price');
        const spCat = document.getElementById('sp-new-quick-cat');

        const title = etName ? etName.value.trim() : '';
        const priceStr = etPrice ? etPrice.value.trim() : '';
        const category = spCat ? spCat.value : 'Food';

        if (!title || !priceStr || isNaN(priceStr) || parseFloat(priceStr) <= 0) {
            App.showToast('Please enter item name and price');
            return;
        }

        const success = Storage.addQuickExpense({
            title: title,
            amount: parseFloat(priceStr),
            category: category
        });

        if (!success) {
            App.alert('Maximum of 8 Quick Expenses reached. Remove an item to add a new one.', {
                title: 'Quick Expense Limit'
            });
            return;
        }

        if (etName) etName.value = '';
        if (etPrice) etPrice.value = '';
        App.showToast('Quick Expense saved!');
        this.renderManageQuickList();
        this.renderQuickExpenses();
    },

    /* Helpers */
    openModal(modalElement) {
        if (modalElement) modalElement.classList.remove('hidden');
    },

    closeModal(modalElement) {
        if (modalElement) modalElement.classList.add('hidden');
    },

    formatNumber(num) {
        return Number(num).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },

    escapeHTML(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    },

    getCategoryIcon(category) {
        const cat = (category || '').toLowerCase();
        if (cat.includes('food')) {
            return '<svg viewBox="0 0 24 24"><path d="M11,9H9V2H7V9H5V2H3V9C3,11.12 4.66,12.84 6.75,12.97V22H9.25V12.97C11.34,12.84 13,11.12 13,9V2H11V9M16,6V14H18.5V22H21V2C18.24,2 16,4.24 16,6Z"/></svg>';
        }
        if (cat.includes('trans')) {
            return '<svg viewBox="0 0 24 24"><path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.22.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/></svg>';
        }
        if (cat.includes('school') || cat.includes('supplies')) {
            return '<svg viewBox="0 0 24 24"><path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z"/></svg>';
        }
        if (cat.includes('load') || cat.includes('data')) {
            return '<svg viewBox="0 0 24 24"><path d="M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z"/></svg>';
        }
        if (cat.includes('entertain')) {
            return '<svg viewBox="0 0 24 24"><path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z"/></svg>';
        }
        return '<svg viewBox="0 0 24 24"><path d="M21.41 11.58l-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58.55 0 1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41 0-.55-.23-1.06-.59-1.42zM5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7z"/></svg>';
    }
};

window.Dashboard = Dashboard;
