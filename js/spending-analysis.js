/* Spending Analysis - integrated with TIP'ED Storage */
(function () {
  const $ = (id) => document.getElementById(id);
  const money = (value) => `${Storage.getCurrencySymbol()}${Number(value || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const monthKey = (millis) => {
    const d = new Date(Number(millis));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };
  function render() {
    const monthInput = $('analysis-month');
    if (!monthInput) return;
    const selectedMonth = monthInput.value || monthKey(Date.now());
    const [year, month] = selectedMonth.split('-').map(Number);
    const transactions = Storage.getTransactions().filter(t => monthKey(t.dateMillis) === selectedMonth);
    const targetExpenses = transactions.filter(t => !t.isIncome && !t.isOutsideTarget);
    const expenses = targetExpenses.reduce((s, t) => s + Number(t.amount || 0), 0);
    $('analysis-expenses').textContent = money(expenses);
    $('analysis-month-label').textContent = new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    renderWeekly(targetExpenses);
    renderCategories(targetExpenses, expenses);
  }

  function renderWeekly(expenses) {
    const chart = $('analysis-weekly-chart');
    chart.innerHTML = '';
    const totals = [0, 0, 0, 0];
    expenses.forEach(t => {
      const day = new Date(Number(t.dateMillis)).getDate();
      totals[Math.min(Math.floor((day - 1) / 7), 3)] += Number(t.amount || 0);
    });
    const max = Math.max(...totals, 1);
    totals.forEach((amount, i) => {
      const item = document.createElement('div');
      item.className = 'analysis-week-column';
      const value = document.createElement('small');
      value.textContent = `${Storage.getCurrencySymbol()}${Math.round(amount).toLocaleString('en-PH')}`;
      const barWrap = document.createElement('div');
      barWrap.className = 'analysis-week-bar-wrap';
      const bar = document.createElement('div');
      bar.className = 'analysis-week-bar';
      bar.style.height = `${amount ? Math.max(amount / max * 100, 3) : 0}%`;
      bar.title = money(amount);
      const label = document.createElement('span');
      label.textContent = `Week ${i + 1}`;
      barWrap.appendChild(bar);
      item.append(value, barWrap, label);
      chart.appendChild(item);
    });
  }

  function getCategoryIconSvg(category) {
    const cat = String(category || '').toLowerCase();
    if (cat.includes('food')) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11,9H9V2H7V9H5V2H3V9C3,11.12 4.66,12.84 6.75,12.97V22H9.25V12.97C11.34,12.84 13,11.12 13,9V2H11V9M16,6V14H18.5V22H21V2C18.24,2 16,4.24 16,6Z"/></svg>';
    }
    if (cat.includes('trans')) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.92,6.01C18.72,5.42 18.16,5 17.5,5H6.5C5.84,5 5.28,5.42 5.08,6.01L3,12V20C3,20.55 3.45,21 4,21H5C5.55,21 6,20.55 6,20V19H18V20C18,20.55 18.45,21 19,21H20C20.55,21 21,20.55 21,20V12L18.92,6.01M6.5,16C5.67,16 5,15.33 5,14.5C5,13.67 5.67,13 6.5,13C7.33,13 8,13.67 8,14.5C8,15.33 7.33,16 6.5,16M17.5,16C16.67,16 16,15.33 16,14.5C16,13.67 16.67,13 17.5,13C18.33,13 19,13.67 19,14.5C19,15.33 18.33,16 17.5,16M5,11L6.5,6.5H17.5L19,11H5Z"/></svg>';
    }
    if (cat.includes('school') || cat.includes('supplies')) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12,3L1,9L12,15L21,10.09V17H23V9M5,13.18V17.18L12,21L19,17.18V13.18L12,17L5,13.18Z"/></svg>';
    }
    if (cat.includes('load') || cat.includes('data')) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17,1.01L7,1C5.9,1 5,1.9 5,3V21C5,22.1 5.9,23 7,23H17C18.1,23 19,22.1 19,21V3C19,1.9 18.1,1.01 17,1.01M17,19H7V5H17V19M12,18C12.83,18 13.5,17.33 13.5,16.5C13.5,15.67 12.83,15 12,15C11.17,15 10.5,15.67 10.5,16.5C10.5,17.33 11.17,18 12,18Z"/></svg>';
    }
    if (cat.includes('entertain')) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18,3V5H16V3H8V5H6V3H4V21H6V19H8V21H16V19H18V21H20V3H18M8,17H6V15H8V17M8,13H6V11H8V13M8,9H6V7H8V9M18,17H16V15H18V17M18,13H16V11H18V13M18,9H16V7H18V9Z"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,17A1.5,1.5 0 0,1 10.5,15.5A1.5,1.5 0 0,1 12,14A1.5,1.5 0 0,1 13.5,15.5A1.5,1.5 0 0,1 12,17M13,12H11V7H13V12Z"/></svg>';
  }

  function renderCategories(expenses, total) {
    const container = $('analysis-category-breakdown');
    container.innerHTML = '';
    if (!expenses.length) {
      const empty = document.createElement('p');
      empty.className = 'analysis-empty';
      empty.textContent = 'No expenses recorded for this month.';
      container.appendChild(empty);
      return;
    }
    const totals = {};
    expenses.forEach(t => {
      const category = t.category || 'Other';
      totals[category] = (totals[category] || 0) + Number(t.amount || 0);
    });
    Object.entries(totals).sort((a, b) => b[1] - a[1]).forEach(([category, amount]) => {
      const percent = total ? Math.round(amount / total * 100) : 0;
      const row = document.createElement('div');
      row.className = 'analysis-category-row';
      const top = document.createElement('div');
      top.className = 'analysis-category-top';
      const icon = document.createElement('span');
      icon.className = 'analysis-category-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = getCategoryIconSvg(category);
      const name = document.createElement('span'); name.className = 'analysis-category-name'; name.textContent = category;
      const value = document.createElement('span'); value.className = 'analysis-category-value'; value.textContent = money(amount);
      const track = document.createElement('div'); track.className = 'analysis-category-track';
      const fill = document.createElement('div'); fill.className = 'analysis-category-fill'; fill.style.width = `${percent}%`;
      top.append(icon, name, value); track.appendChild(fill); row.append(top, track); container.appendChild(row);
    });
  }

  function shiftMonth(offset) {
    const input = $('analysis-month');
    if (!input) return;
    const [year, month] = (input.value || monthKey(Date.now())).split('-').map(Number);
    const date = new Date(year, month - 1 + offset, 1);
    input.value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    render();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const input = $('analysis-month');
    if (input) {
      input.value = monthKey(Date.now());
      input.addEventListener('change', render);
      $('analysis-month-prev').addEventListener('click', () => shiftMonth(-1));
      $('analysis-month-next').addEventListener('click', () => shiftMonth(1));
      render();
    }
  });
  window.SpendingAnalysis = { refresh: render };
})();
