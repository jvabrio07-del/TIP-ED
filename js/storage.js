/* Storage Manager */

const TIPED_PREFS_KEY = 'tiped_web_preferences';
const TIPED_TRANS_KEY = 'tiped_web_transactions';
const TIPED_QUICK_KEY = 'tiped_web_quick_expenses';
const TIPED_SAVINGS_KEY = 'tiped_web_savings';
const TIPED_SAVINGS_SIMULATION_KEY = 'tiped_web_savings_simulation';

const DEFAULT_PREFERENCES = {
    onboarding_complete: false,
    user_name: 'Jayvee DeAnn Mae',
    currency: 'Philippines (PHP)',
    funding_source: 'Parents / Guardian',
    receive_frequency: 'Weekly',
    theme_mode: 0, // 0: System, 1: Light, 2: Dark
    is_demo_mode: false,
    has_seen_tutorial: false,
    total_spent_period: 'Week',
    spend_daily_target: 200.00
};

const DEFAULT_QUICK_EXPENSES = [
    { id: 1, title: 'Chickenjoy w/ Drinks', amount: 99.00, category: 'Food', count: 5 },
    { id: 2, title: 'Trycicle (HP > UCN)', amount: 15.00, category: 'Transportation', count: 8 },
    { id: 3, title: 'Sunscreen', amount: 32.00, category: 'Other', count: 2 },
    { id: 4, title: 'Jeep Fare', amount: 13.00, category: 'Transportation', count: 4 },
    { id: 5, title: 'Load ₱50', amount: 50.00, category: 'Load/Data', count: 3 }
];

const Storage = {
    /* Preferences */
    getAll() {
        try {
            const data = localStorage.getItem(TIPED_PREFS_KEY);
            return data ? { ...DEFAULT_PREFERENCES, ...JSON.parse(data) } : { ...DEFAULT_PREFERENCES };
        } catch (e) {
            console.error('Error reading preferences:', e);
            return { ...DEFAULT_PREFERENCES };
        }
    },

    saveAll(prefs) {
        try {
            localStorage.setItem(TIPED_PREFS_KEY, JSON.stringify(prefs));
        } catch (e) {
            console.error('Error saving preferences:', e);
        }
    },

    get(key, defaultValue = null) {
        const all = this.getAll();
        return all[key] !== undefined ? all[key] : (defaultValue !== null ? defaultValue : DEFAULT_PREFERENCES[key]);
    },

    set(key, value) {
        const all = this.getAll();
        all[key] = value;
        this.saveAll(all);
    },

    isOnboardingCompleted() {
        return Boolean(this.get('onboarding_complete', false));
    },

    setOnboardingCompleted(completed) {
        this.set('onboarding_complete', Boolean(completed));
    },

    getUserName() {
        return this.get('user_name', 'Jayvee DeAnn Mae');
    },

    setUserName(name) {
        this.set('user_name', name);
    },

    getCurrency() {
        return this.get('currency', 'Philippines (PHP)');
    },

    setCurrency(currency) {
        this.set('currency', currency);
    },

    getCurrencySymbol() {
        const curr = this.getCurrency();
        if (curr.includes('PHP') || curr.includes('Philippines')) return '₱';
        if (curr.includes('USD')) return '$';
        if (curr.includes('EUR')) return '€';
        return '₱';
    },

    getFundingSource() {
        return this.get('funding_source', 'Parents / Guardian');
    },

    setFundingSource(source) {
        this.set('funding_source', source);
    },

    getReceiveFrequency() {
        return this.get('receive_frequency', 'Weekly');
    },

    setReceiveFrequency(freq) {
        this.set('receive_frequency', freq);
    },

    getThemeMode() {
        return parseInt(this.get('theme_mode', 0), 10);
    },

    setThemeMode(mode) {
        this.set('theme_mode', parseInt(mode, 10));
    },

    isDemoMode() {
        return Boolean(this.get('is_demo_mode', false));
    },

    setDemoMode(isDemo) {
        this.set('is_demo_mode', Boolean(isDemo));
    },

    hasSeenTutorial() {
        return Boolean(this.get('has_seen_tutorial', false));
    },

    setHasSeenTutorial(seen) {
        this.set('has_seen_tutorial', Boolean(seen));
    },

    getTotalSpentPeriod() {
        return this.get('total_spent_period', 'Week');
    },

    setTotalSpentPeriod(period) {
        this.set('total_spent_period', period);
    },

    getSpendDailyTarget() {
        return parseFloat(this.get('spend_daily_target', 200.00)) || 0;
    },

    setSpendDailyTarget(target) {
        this.set('spend_daily_target', parseFloat(target) || 0);
    },

    /* Transactions */
    getTransactions() {
        try {
            const data = localStorage.getItem(TIPED_TRANS_KEY);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error('Error reading transactions:', e);
            return [];
        }
    },

    saveTransactions(list) {
        try {
            localStorage.setItem(TIPED_TRANS_KEY, JSON.stringify(list));
        } catch (e) {
            console.error('Error saving transactions:', e);
        }
    },

    addTransaction(trans) {
        const list = this.getTransactions();
        const newTrans = {
            id: trans.id || Date.now(),
            title: trans.title || 'Expense',
            amount: parseFloat(trans.amount) || 0,
            category: trans.category || 'Other',
            dateMillis: trans.dateMillis || Date.now(),
            timestampStr: trans.timestampStr || this.formatDate(new Date()),
            notes: trans.notes || '',
            isIncome: Boolean(trans.isIncome),
            isOutsideTarget: Boolean(trans.isOutsideTarget)
        };
        list.unshift(newTrans);
        this.saveTransactions(list);
        return newTrans;
    },

    updateTransaction(updatedTrans) {
        const list = this.getTransactions();
        const index = list.findIndex(t => t.id === updatedTrans.id);
        if (index !== -1) {
            list[index] = { ...list[index], ...updatedTrans, updatedAtMillis: Date.now() };
            this.saveTransactions(list);
            return true;
        }
        return false;
    },

    deleteTransaction(id) {
        let list = this.getTransactions();
        list = list.filter(t => t.id !== id);
        this.saveTransactions(list);
    },

    getSavingsBalance() {
        const data = this.getSavingsData();
        const totalAdded = data.entries.reduce((sum, entry) =>
            sum + (entry.type === 'deposit' ? Number(entry.amount) : 0), 0);
        const totalWithdrawn = data.entries.reduce((sum, entry) =>
            sum + (entry.type === 'withdrawal' ? Number(entry.amount) : 0), 0);
        return Math.max(0, totalAdded - totalWithdrawn);
    },

    getCurrentBalance() {
        const list = this.getTransactions();
        const transBalance = list.reduce((acc, t) => {
            const val = parseFloat(t.amount) || 0;
            return acc + (t.isIncome ? val : -val);
        }, 0);
        return transBalance - this.getSavingsBalance();
    },

    getTotalSpentToday() {
        const list = this.getTransactions();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const startMillis = today.getTime();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const endMillis = tomorrow.getTime();

        return list.reduce((acc, t) => {
            if (!t.isIncome && !t.isOutsideTarget && t.dateMillis >= startMillis && t.dateMillis < endMillis) {
                return acc + (parseFloat(t.amount) || 0);
            }
            return acc;
        }, 0);
    },

    getTotalSpentForPeriod(period = 'Week') {
        const list = this.getTransactions();
        const now = new Date();
        const normalizedPeriod = String(period || 'Week').trim().toLowerCase();
        let startMillis = 0;
        let endMillis = Infinity;

        if (normalizedPeriod === 'day') {
            const d = new Date(now);
            d.setHours(0, 0, 0, 0);
            startMillis = d.getTime();
            const nextDay = new Date(d);
            nextDay.setDate(nextDay.getDate() + 1);
            endMillis = nextDay.getTime();
        } else if (normalizedPeriod === 'biweek') {
            startMillis = now.getTime() - (14 * 24 * 60 * 60 * 1000);
            const endOfToday = new Date(now);
            endOfToday.setHours(23, 59, 59, 999);
            endMillis = endOfToday.getTime() + 1;
        } else if (normalizedPeriod === 'monthly') {
            const m = new Date(now.getFullYear(), now.getMonth(), 1);
            startMillis = m.getTime();
            const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
            endMillis = nextMonth.getTime();
        } else {
            // Default "Week" (Sunday 00:00 through Saturday 23:59:59.999)
            const w = new Date(now);
            const day = w.getDay(); // 0 is Sunday
            w.setDate(w.getDate() - day);
            w.setHours(0, 0, 0, 0);
            startMillis = w.getTime();
            const nextWeek = new Date(w);
            nextWeek.setDate(nextWeek.getDate() + 7);
            endMillis = nextWeek.getTime();
        }

        return list.reduce((acc, t) => {
            if (!t.isIncome && !t.isOutsideTarget && t.dateMillis >= startMillis && t.dateMillis < endMillis) {
                return acc + (parseFloat(t.amount) || 0);
            }
            return acc;
        }, 0);
    },

    getRecentTransactions(limit = 5) {
        const list = this.getTransactions();
        list.sort((a, b) => b.dateMillis - a.dateMillis);
        return list.slice(0, limit);
    },

    /* Personal savings */
    getSavingsData() {
        const defaults = { goalName: 'Personal Savings Goal', goalAmount: 0, entries: [] };
        try {
            const data = localStorage.getItem(TIPED_SAVINGS_KEY);
            if (!data) return defaults;

            const saved = JSON.parse(data);
            const goalAmount = Number(saved.goalAmount);
            return {
                goalName: typeof saved.goalName === 'string' && saved.goalName.trim() ? saved.goalName.trim() : defaults.goalName,
                goalAmount: Number.isFinite(goalAmount) && goalAmount >= 0 ? goalAmount : defaults.goalAmount,
                entries: Array.isArray(saved.entries) ? saved.entries.filter(entry =>
                    entry && (entry.type === 'deposit' || entry.type === 'withdrawal') &&
                    Number.isFinite(Number(entry.amount)) && Number(entry.amount) > 0 &&
                    Number.isFinite(Number(entry.dateMillis))
                ) : []
            };
        } catch (e) {
            console.error('Error reading personal savings:', e);
            return defaults;
        }
    },

    saveSavingsData(data) {
        try {
            localStorage.setItem(TIPED_SAVINGS_KEY, JSON.stringify(data));
        } catch (e) {
            console.error('Error saving personal savings:', e);
        }
    },

    getSavingsSimulation() {
        const defaults = { contribution: 0, frequency: 'weekly' };
        try {
            const data = localStorage.getItem(TIPED_SAVINGS_SIMULATION_KEY);
            if (!data) return defaults;

            const saved = JSON.parse(data);
            const contribution = Number(saved.contribution);
            return {
                contribution: Number.isFinite(contribution) && contribution >= 0
                    ? contribution
                    : defaults.contribution,
                frequency: saved.frequency === 'monthly' ? 'monthly' : defaults.frequency
            };
        } catch (e) {
            console.error('Error reading savings simulation:', e);
            return defaults;
        }
    },

    saveSavingsSimulation(data) {
        try {
            localStorage.setItem(TIPED_SAVINGS_SIMULATION_KEY, JSON.stringify({
                contribution: Number(data.contribution),
                frequency: data.frequency === 'monthly' ? 'monthly' : 'weekly'
            }));
        } catch (e) {
            console.error('Error saving savings simulation:', e);
        }
    },

    resetSavingsSimulation() {
        try {
            localStorage.removeItem(TIPED_SAVINGS_SIMULATION_KEY);
        } catch (e) {
            console.error('Error resetting savings simulation:', e);
        }
    },

    /* Quick Expenses */
    getQuickExpenses() {
        try {
            const data = localStorage.getItem(TIPED_QUICK_KEY);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error('Error reading quick expenses:', e);
            return [];
        }
    },

    saveQuickExpenses(list) {
        try {
            localStorage.setItem(TIPED_QUICK_KEY, JSON.stringify(list));
        } catch (e) {
            console.error('Error saving quick expenses:', e);
        }
    },

    addQuickExpense(item) {
        const list = this.getQuickExpenses();
        if (list.length >= 8) return false;
        const newItem = {
            id: item.id || Date.now(),
            title: item.title,
            amount: parseFloat(item.amount) || 0,
            category: item.category || 'Other',
            count: 0
        };
        list.push(newItem);
        this.saveQuickExpenses(list);
        return true;
    },

    deleteQuickExpense(id) {
        let list = this.getQuickExpenses();
        list = list.filter(item => item.id !== id);
        this.saveQuickExpenses(list);
    },

    incrementQuickExpenseCount(title) {
        const list = this.getQuickExpenses();
        const found = list.find(q => q.title === title);
        if (found) {
            found.count = (found.count || 0) + 1;
            this.saveQuickExpenses(list);
        }
    },

    /* Date helper */
    formatDate(date) {
        const d = new Date(date);
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const yyyy = d.getFullYear();
        let hours = d.getHours();
        const minutes = String(d.getMinutes()).padStart(2, '0');
        const ampm = hours >= 12 ? 'pm' : 'am';
        hours = hours % 12;
        hours = hours ? hours : 12;
        const formattedHours = String(hours).padStart(2, '0');
        return `${mm}/${dd}/${yyyy}, ${formattedHours}:${minutes}${ampm}`;
    },

    /* Demo Data Seed */
    seedDemoData() {
        this.saveQuickExpenses([...DEFAULT_QUICK_EXPENSES]);

        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();

        const makeTime = (day, hour, min) => {
            return new Date(year, month, day, hour, min, 0).getTime();
        };

        const demoTransactions = [
            { id: 101, title: 'Monthly Allowance', amount: 3500.00, category: 'Income', dateMillis: makeTime(1, 9, 0), timestampStr: this.formatDate(makeTime(1, 9, 0)), notes: 'Monthly budget allowance', isIncome: true, isOutsideTarget: false },
            { id: 102, title: 'Chickenjoy w/ Drinks', amount: 120.00, category: 'Food', dateMillis: makeTime(2, 12, 30), timestampStr: this.formatDate(makeTime(2, 12, 30)), notes: 'Lunch with friends', isIncome: false, isOutsideTarget: false },
            { id: 103, title: 'Trycicle (HP > UCN)', amount: 15.00, category: 'Transportation', dateMillis: makeTime(4, 8, 15), timestampStr: this.formatDate(makeTime(4, 8, 15)), notes: '', isIncome: false, isOutsideTarget: false },
            { id: 104, title: 'School Notebooks & Pens', amount: 180.00, category: 'School Supplies', dateMillis: makeTime(6, 15, 45), timestampStr: this.formatDate(makeTime(6, 15, 45)), notes: 'Supplies for midterm', isIncome: false, isOutsideTarget: false },
            { id: 105, title: 'Burger & Drinks', amount: 150.00, category: 'Food', dateMillis: makeTime(9, 13, 10), timestampStr: this.formatDate(makeTime(9, 13, 10)), notes: 'Snack', isIncome: false, isOutsideTarget: false },
            { id: 106, title: 'Load ₱100', amount: 100.00, category: 'Load/Data', dateMillis: makeTime(11, 10, 0), timestampStr: this.formatDate(makeTime(11, 10, 0)), notes: 'Mobile data promo', isIncome: false, isOutsideTarget: false },
            { id: 107, title: 'Trycicle (HP > UCN)', amount: 15.00, category: 'Transportation', dateMillis: makeTime(13, 17, 20), timestampStr: this.formatDate(makeTime(13, 17, 20)), notes: '', isIncome: false, isOutsideTarget: false },
            { id: 108, title: 'Pizza Slice & Soda', amount: 220.00, category: 'Food', dateMillis: makeTime(16, 12, 0), timestampStr: this.formatDate(makeTime(16, 12, 0)), notes: 'Dinner', isIncome: false, isOutsideTarget: false },
            { id: 109, title: 'Jeep Fare', amount: 26.00, category: 'Transportation', dateMillis: makeTime(18, 7, 45), timestampStr: this.formatDate(makeTime(18, 7, 45)), notes: '', isIncome: false, isOutsideTarget: false },
            { id: 110, title: 'Movie Ticket', amount: 280.00, category: 'Entertainment', dateMillis: makeTime(20, 19, 30), timestampStr: this.formatDate(makeTime(20, 19, 30)), notes: 'Weekend movie', isIncome: false, isOutsideTarget: false },
            { id: 111, title: 'Pencil Case & Highlighter', amount: 110.00, category: 'School Supplies', dateMillis: makeTime(23, 14, 0), timestampStr: this.formatDate(makeTime(23, 14, 0)), notes: '', isIncome: false, isOutsideTarget: false },
            { id: 112, title: 'Coffee & Snack', amount: 135.00, category: 'Food', dateMillis: makeTime(25, 11, 15), timestampStr: this.formatDate(makeTime(25, 11, 15)), notes: '', isIncome: false, isOutsideTarget: false },
            { id: 113, title: 'Trycicle (HP > UCN)', amount: 15.00, category: 'Transportation', dateMillis: makeTime(27, 18, 0), timestampStr: this.formatDate(makeTime(27, 18, 0)), notes: '', isIncome: false, isOutsideTarget: false }
        ];

        this.saveTransactions(demoTransactions);
    },

    clearAllData() {
        localStorage.removeItem(TIPED_PREFS_KEY);
        localStorage.removeItem(TIPED_TRANS_KEY);
        localStorage.removeItem(TIPED_QUICK_KEY);
        localStorage.removeItem(TIPED_SAVINGS_KEY);
        localStorage.removeItem(TIPED_SAVINGS_SIMULATION_KEY);
    }
};

window.Storage = Storage;
