/* Expense History Controller */

const History = {
    selectedCategory: 'all',

    init() {
        this.monthInput = document.getElementById('expense-month');
        this.transactionList = document.getElementById('history-transaction-list');
        this.balance = document.getElementById('history-balance');

        if (this.monthInput && !this.monthInput.value) {
            const now = new Date();
            this.monthInput.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        }

        const categoryList = document.getElementById('history-category-list');
        if (categoryList && !this.eventsBound) {
            categoryList.addEventListener('click', event => {
                const button = event.target.closest('[data-filter]');
                if (!button) return;

                this.selectedCategory = button.dataset.filter;
                categoryList.querySelectorAll('[data-filter]').forEach(chip => {
                    const selected = chip === button;
                    chip.classList.toggle('is-selected', selected);
                    chip.setAttribute('aria-pressed', String(selected));
                });
                this.refresh();
            });

            if (this.monthInput) {
                this.monthInput.addEventListener('change', () => this.refresh());
            }
            this.eventsBound = true;
        }

        this.refresh();
    },

    refresh() {
        if (!this.transactionList) {
            this.transactionList = document.getElementById('history-transaction-list');
        }
        if (!this.transactionList) return;

        const symbol = Storage.getCurrencySymbol();
        const currentBalance = Storage.getCurrentBalance();
        if (this.balance) {
            this.balance.textContent = `${symbol} ${Dashboard.formatNumber(currentBalance)}`;
        }

        const selectedMonth = this.monthInput ? this.monthInput.value : '';
        const transactions = Storage.getTransactions()
            .filter(transaction => {
                const date = new Date(Number(transaction.dateMillis));
                if (Number.isNaN(date.getTime())) return false;

                if (selectedMonth) {
                    const month = `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                    if (month !== selectedMonth) return false;
                }

                return this.matchesCategory(transaction.category);
            })
            .sort((a, b) => Number(b.dateMillis) - Number(a.dateMillis));

        this.transactionList.replaceChildren();
        if (!transactions.length) {
            const emptyState = document.createElement('p');
            emptyState.className = 'history-empty-state';
            emptyState.textContent = 'No recorded transactions found for this selection';
            this.transactionList.appendChild(emptyState);
            return;
        }

        transactions.forEach(transaction => {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'history-transaction-row';
            const transactionType = transaction.isIncome ? 'income' : 'expense';
            const amountPrefix = transaction.isIncome ? '+' : '−';
            row.setAttribute('aria-label', `Edit ${transaction.title || transactionType}, ${symbol} ${Dashboard.formatNumber(transaction.amount)}`);

            const info = document.createElement('span');
            info.className = 'trans-info-box';

            const title = document.createElement('span');
            title.className = 'trans-title';
            title.textContent = `${transaction.isIncome ? 'Income' : (transaction.category || 'Other')}: ${transaction.title || transactionType}`;

            const date = new Date(Number(transaction.dateMillis));
            const timestamp = document.createElement('span');
            timestamp.className = 'trans-timestamp';
            timestamp.textContent = `${transaction.timestampStr || date.toLocaleString()}${transaction.updatedAtMillis ? ' · Updated' : ''}`;

            const amount = document.createElement('span');
            amount.className = `trans-amount ${transaction.isIncome ? 'income' : 'expense'}`;
            amount.textContent = `${amountPrefix} ${symbol} ${Dashboard.formatNumber(transaction.amount)}`;

            info.append(title, timestamp);
            row.append(info, amount);
            row.addEventListener('click', () => Dashboard.openEditExpenseModal(transaction));
            this.transactionList.appendChild(row);
        });
    },

    showNewExpense() {
        this.monthInput = this.monthInput || document.getElementById('expense-month');
        this.selectedCategory = 'all';

        if (this.monthInput) {
            const now = new Date();
            this.monthInput.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        }

        const categoryList = document.getElementById('history-category-list');
        if (categoryList) {
            categoryList.querySelectorAll('[data-filter]').forEach(chip => {
                const selected = chip.dataset.filter === 'all';
                chip.classList.toggle('is-selected', selected);
                chip.setAttribute('aria-pressed', String(selected));
            });
        }
        this.refresh();
    },

    matchesCategory(category) {
        if (this.selectedCategory === 'all') return true;
        const normalizedCategory = (category || '').trim().toLowerCase();
        const categoryMap = {
            income: ['income'],
            food: ['food'],
            transportation: ['transportation'],
            school: ['school supplies'],
            load: ['load/data'],
            entertainment: ['entertainment'],
            others: ['other', 'others']
        };
        return (categoryMap[this.selectedCategory] || []).includes(normalizedCategory);
    }
};

window.History = History;
