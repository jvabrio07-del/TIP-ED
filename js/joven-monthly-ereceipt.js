/* E-Receipt for a selected period in the Spending Analysis month (synced with TIP'ED Android). */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const money = value => `${Storage.getCurrencySymbol()} ${Number(value || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  let printTimer = null;
  let lastGeneratedData = null;

  const selectedPeriod = () => {
    const value = $('analysis-month')?.value || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    const [year, month] = value.split('-').map(Number);
    return {
      year,
      month,
      label: new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    };
  };

  const dateInputValue = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const formatRangeDate = date => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const selectedRange = () => {
    const { year, month, label: monthLabel } = selectedPeriod();
    const monthEnd = new Date(year, month, 0);
    const type = $('joven-receipt-period-type').value;
    let start;
    let end;
    let label;

    if (type === 'month') {
      start = new Date(year, month - 1, 1);
      end = monthEnd;
      label = monthLabel;
    } else if (type === 'custom') {
      const startValue = $('joven-receipt-start-date').value;
      const endValue = $('joven-receipt-end-date').value;
      if (!startValue || !endValue) return { error: 'Choose both a start date and an end date.' };
      const [startYear, startMonth, startDay] = startValue.split('-').map(Number);
      const [endYear, endMonth, endDay] = endValue.split('-').map(Number);
      start = new Date(startYear, startMonth - 1, startDay);
      end = new Date(endYear, endMonth - 1, endDay);
      if (startYear !== year || startMonth !== month || endYear !== year || endMonth !== month) {
        return { error: `Choose dates within ${monthLabel}.` };
      }
      if (start > end) return { error: 'The start date must be on or before the end date.' };
      label = `${formatRangeDate(start)} – ${formatRangeDate(end)}`;
    } else {
      const week = Number(type.slice(-1));
      const startDay = (week - 1) * 7 + 1;
      start = new Date(year, month - 1, startDay);
      end = new Date(year, month - 1, week === 4 ? monthEnd.getDate() : startDay + 6);
      label = `${formatRangeDate(start)} – ${formatRangeDate(end)}`;
    }
    return { start, end, label, type };
  };

  const expensesForRange = range => {
    const endExclusive = new Date(range.end.getFullYear(), range.end.getMonth(), range.end.getDate() + 1);
    return Storage.getTransactions()
      .filter(t => {
        if (t.isIncome || t.isOutsideTarget) return false;
        const date = new Date(Number(t.dateMillis));
        return !Number.isNaN(date.getTime()) && date >= range.start && date < endExclusive;
      })
      .sort((a, b) => Number(a.dateMillis) - Number(b.dateMillis));
  };

  // Group identical items by title|category and take Top 10 (matches Android AnalysisFragment.getGroupedReceiptItemsForMonth)
  const groupExpenses = (expenses, limit = 10) => {
    const map = new Map();
    expenses.forEach(item => {
      const title = (item.title || 'Expense').trim();
      const category = (item.category || 'Other').trim();
      const amount = Number(item.amount) || 0;
      const key = `${title.toLowerCase()}|${category.toLowerCase()}`;
      if (map.has(key)) {
        const existing = map.get(key);
        existing.qty += 1;
        existing.total += amount;
        existing.unitPrice = existing.total / existing.qty;
      } else {
        map.set(key, { title, category, unitPrice: amount, qty: 1, total: amount });
      }
    });
    const list = Array.from(map.values()).sort((a, b) => b.total - a.total);
    return limit > 0 ? list.slice(0, limit) : list;
  };

  const setText = (id, value) => {
    const node = $(id);
    if (node) node.textContent = String(value);
  };

  const clearPrintTimer = () => {
    if (printTimer) {
      clearTimeout(printTimer);
      printTimer = null;
    }
  };

  const resetStage = () => {
    clearPrintTimer();
    const dialog = document.querySelector('.joven-receipt-dialog');
    dialog?.classList.remove('is-printing-stage');
    $('joven-receipt-modal-header')?.classList.remove('hidden');
    $('joven-receipt-stage')?.classList.add('hidden');
    $('joven-receipt-paper')?.classList.remove('is-printing');
    $('joven-receipt-actions')?.classList.remove('is-visible');
  };

  const syncPeriodControls = () => {
    const isCustom = $('joven-receipt-period-type').value === 'custom';
    $('joven-receipt-custom-control').classList.toggle('hidden', !isCustom);
    setText('joven-receipt-period-error', '');
  };

  const configureDateLimits = () => {
    const { year, month } = selectedPeriod();
    const first = dateInputValue(new Date(year, month - 1, 1));
    const last = dateInputValue(new Date(year, month, 0));
    $('joven-receipt-start-date').min = first;
    $('joven-receipt-start-date').max = last;
    $('joven-receipt-end-date').min = first;
    $('joven-receipt-end-date').max = last;
    $('joven-receipt-end-date').dataset.monthMin = first;
  };

  const triggerThermalPrintAnimation = () => {
    clearPrintTimer();
    const paper = $('joven-receipt-paper');
    const actions = $('joven-receipt-actions');
    const scroll = $('joven-receipt-scroll');
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (scroll) scroll.scrollTop = 0;
    actions?.classList.remove('is-visible');
    paper?.classList.remove('is-printing');
    setText('joven-receipt-status', prefersReduced ? 'PRINT COMPLETE' : 'PRINTING RECEIPT...');

    if (prefersReduced) {
      actions?.classList.add('is-visible');
      return;
    }

    // Force reflow to restart animation cleanly
    if (paper) void paper.offsetWidth;
    paper?.classList.add('is-printing');

    printTimer = setTimeout(() => {
      setText('joven-receipt-status', 'PRINT COMPLETE');
      actions?.classList.add('is-visible');
      printTimer = null;
    }, 2200);
  };

  const generate = () => {
    const range = selectedRange();
    if (range.error) {
      setText('joven-receipt-period-error', range.error);
      (range.error.includes('start date') ? $('joven-receipt-start-date') : $('joven-receipt-end-date')).focus();
      return;
    }
    const expenses = expensesForRange(range);
    if (!expenses.length) {
      setText('joven-receipt-period-error', 'No expenses recorded for the selected period.');
      return;
    }
    setText('joven-receipt-period-error', '');
    lastGeneratedData = render(range, expenses);
    $('joven-receipt-modal-header')?.classList.add('hidden');
    $('joven-receipt-period-controls').classList.add('hidden');
    document.querySelector('.joven-receipt-dialog')?.classList.add('is-printing-stage');
    $('joven-receipt-stage').classList.remove('hidden');
    triggerThermalPrintAnimation();
  };

  const render = (range, expenses = expensesForRange(range)) => {
    const total = expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const categories = {};
    expenses.forEach(item => {
      const category = item.category || 'Other';
      categories[category] = (categories[category] || 0) + (Number(item.amount) || 0);
    });
    const groupedItems = groupExpenses(expenses, 10);

    const generated = Storage.formatDate(new Date());
    setText('joven-receipt-generated', generated);
    setText('joven-receipt-dates', range.label);
    setText('joven-receipt-user', Storage.getUserName() || 'TIP’ED User');
    setText('joven-receipt-total', money(total));
    const balance = Storage.getCurrentBalance();
    setText('joven-receipt-balance', money(balance));

    const itemsBox = $('joven-receipt-items');
    itemsBox.replaceChildren();
    if (!groupedItems.length) {
      const empty = document.createElement('p');
      empty.className = 'joven-receipt-empty';
      empty.textContent = 'No expenses recorded for this period.';
      itemsBox.append(empty);
    } else {
      groupedItems.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'joven-receipt-item';

        const top = document.createElement('div');
        top.className = 'joven-receipt-item-top';
        const title = document.createElement('span');
        title.className = 'joven-receipt-item-title';
        title.textContent = `${index + 1}. ${item.title} (${item.category})`;
        const amount = document.createElement('span');
        amount.className = 'joven-receipt-item-amount';
        amount.textContent = money(item.total);
        top.append(title, amount);

        const sub = document.createElement('div');
        sub.className = 'joven-receipt-item-sub';
        const priceEl = document.createElement('span');
        priceEl.textContent = `PRICE: ${money(item.unitPrice)}`;
        const qtyEl = document.createElement('span');
        qtyEl.textContent = `QTY: ${item.qty}`;
        const totalEl = document.createElement('strong');
        totalEl.textContent = `TOTAL: ${money(item.total)}`;
        sub.append(priceEl, qtyEl, totalEl);

        row.append(top, sub);
        itemsBox.append(row);
      });
    }

    const categoryBox = $('joven-receipt-categories');
    categoryBox.replaceChildren();
    const sortedCats = Object.entries(categories).sort((a, b) => b[1] - a[1]);
    if (!sortedCats.length) {
      const empty = document.createElement('p');
      empty.className = 'joven-receipt-empty';
      empty.textContent = 'No category breakdown available.';
      categoryBox.append(empty);
    } else {
      sortedCats.forEach(([name, amount]) => {
        const row = document.createElement('div');
        row.className = 'joven-receipt-category';
        const left = document.createElement('span');
        left.textContent = name;
        const right = document.createElement('strong');
        right.textContent = money(amount);
        row.append(left, right);
        categoryBox.append(row);
      });
    }

    return { expenses, groupedItems, total, categories, period: range, generated, balance };
  };

  const open = () => {
    lastGeneratedData = null;
    configureDateLimits();
    resetStage();
    $('joven-receipt-period-type').value = 'month';
    $('joven-receipt-start-date').value = '';
    $('joven-receipt-end-date').value = '';
    syncPeriodControls();
    $('joven-receipt-period-controls').classList.remove('hidden');
    $('joven-receipt-modal').classList.remove('hidden');
    document.body.classList.add('joven-receipt-open');
    $('joven-receipt-period-type')?.focus();
  };

  const close = () => {
    clearPrintTimer();
    $('joven-receipt-modal').classList.add('hidden');
    document.body.classList.remove('joven-receipt-open');
    $('analysis-e-receipt')?.focus();
  };

  const getReceiptData = () => {
    if (lastGeneratedData) return lastGeneratedData;
    const range = selectedRange();
    if (range.error) throw new Error(range.error);
    return render(range);
  };

  const buildReceiptCanvas = (data) => {
    const canvas = document.createElement('canvas');
    const width = 640;
    const padding = 36;
    const contentWidth = width - padding * 2;
    const receiptFont = '"MerchantCopy", "Courier New", monospace';
    const commands = [];
    let y = 32;

    const addText = (text, x, font, color, align = 'left', lineHeight = 24) => {
      commands.push({ type: 'text', text, x, y, font, color, align });
      y += lineHeight;
    };

    const wrapText = (text, font, maxWidth) => {
      const context = canvas.getContext('2d');
      context.font = font;
      const lines = [];
      let line = '';
      String(text).split(/\s+/).forEach(word => {
        const next = line ? `${line} ${word}` : word;
        if (line && context.measureText(next).width > maxWidth) {
          lines.push(line);
          line = word;
        } else {
          line = next;
        }
      });
      if (line) lines.push(line);
      return lines.length ? lines : [''];
    };

    const addWrapped = (text, x, font, color, maxWidth, lineHeight, align = 'left') => {
      const lines = wrapText(text, font, maxWidth);
      lines.forEach(line => addText(line, x, font, color, align, lineHeight));
      return lines.length;
    };

    const addRule = () => {
      y += 8;
      commands.push({ type: 'rule', y });
      y += 16;
    };

    const addPairRow = (leftText, rightText, font = `22px ${receiptFont}`, rightFont = font, lineHeight = 26) => {
      const amountWidth = 175;
      const leftWidth = contentWidth - amountWidth - 12;
      const lineCount = addWrapped(leftText, padding, font, '#2B2418', leftWidth, lineHeight);
      commands.push({
        type: 'text',
        text: rightText,
        x: width - padding,
        y: y - lineCount * lineHeight,
        font: rightFont,
        color: '#2B2418',
        align: 'right'
      });
    };

    // Header
    addText('TIP’ED', width / 2, 'bold 42px Georgia, serif', '#2B2418', 'center', 48);
    addText('Track, Identify, & Personalize Expense Diary', width / 2, `20px ${receiptFont}`, '#59503A', 'center', 24);
    addText('SPENDING ANALYSIS E-RECEIPT', width / 2, `bold 24px ${receiptFont}`, '#2B2418', 'center', 30);
    addRule();

    // Meta
    addWrapped(`Date Generated: ${data.generated}`, padding, `21px ${receiptFont}`, '#2B2418', contentWidth, 24);
    addWrapped(`Period Covered: ${data.period.label}`, padding, `21px ${receiptFont}`, '#2B2418', contentWidth, 24);
    addWrapped(`Name: ${Storage.getUserName() || 'TIP’ED User'}`, padding, `21px ${receiptFont}`, '#2B2418', contentWidth, 24);
    addRule();

    // Top 10 Expenses Header
    commands.push({ type: 'text', text: 'TOP 10 EXPENSES', x: padding, y, font: `bold 23px ${receiptFont}`, color: '#2B2418', align: 'left' });
    commands.push({ type: 'text', text: 'PRICE | QTY | TOTAL', x: width - padding, y: y + 3, font: `bold 18px ${receiptFont}`, color: '#6E6E73', align: 'right' });
    y += 30;

    if (data.groupedItems.length) {
      data.groupedItems.forEach((item, index) => {
        addPairRow(`${index + 1}. ${item.title} (${item.category})`, money(item.total), `22px ${receiptFont}`, `22px ${receiptFont}`, 24);
        commands.push({ type: 'text', text: `PRICE: ${money(item.unitPrice)}`, x: padding, y, font: `18px ${receiptFont}`, color: '#6E6E73', align: 'left' });
        commands.push({ type: 'text', text: `QTY: ${item.qty}`, x: width / 2, y, font: `18px ${receiptFont}`, color: '#6E6E73', align: 'center' });
        commands.push({ type: 'text', text: `TOTAL: ${money(item.total)}`, x: width - padding, y, font: `bold 18px ${receiptFont}`, color: '#2B2418', align: 'right' });
        y += 26;
      });
    } else {
      addText('No expenses recorded for this period.', padding, `20px ${receiptFont}`, '#6E6E73', 'left', 26);
    }

    addRule();
    addText('CATEGORY BREAKDOWN', width / 2, `bold 23px ${receiptFont}`, '#2B2418', 'center', 28);
    const categoryEntries = Object.entries(data.categories).sort((a, b) => b[1] - a[1]);
    if (categoryEntries.length) {
      categoryEntries.forEach(([name, amount]) => {
        addPairRow(name, money(amount), `22px ${receiptFont}`, `22px ${receiptFont}`, 25);
        y += 2;
      });
    } else {
      addText('No category breakdown available.', padding, `20px ${receiptFont}`, '#6E6E73', 'left', 26);
    }

    addRule();
    addPairRow('REMAINING BALANCE:', money(data.balance), `bold 23px ${receiptFont}`, `bold 23px ${receiptFont}`, 28);
    y += 4;
    addPairRow('TOTAL SPENT:', money(data.total), `bold 26px ${receiptFont}`, `bold 29px ${receiptFont}`, 32);
    addRule();

    addText('THANK YOU FOR USING TIP’ED', width / 2, `bold 23px ${receiptFont}`, '#2B2418', 'center', 26);
    addText('Keep track of your allowance responsibly!', width / 2, `19px ${receiptFont}`, '#6E6E73', 'center', 24);

    const height = Math.max(540, y + padding);
    const dpiScale = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 2)));
    canvas.width = width * dpiScale;
    canvas.height = height * dpiScale;
    const context = canvas.getContext('2d');
    context.scale(dpiScale, dpiScale);
    context.fillStyle = '#FAFAFA';
    context.fillRect(0, 0, width, height);

    commands.forEach(command => {
      if (command.type === 'rule') {
        context.beginPath();
        context.setLineDash([10, 8]);
        context.strokeStyle = '#8E7E56';
        context.lineWidth = 2.5;
        context.moveTo(padding, command.y);
        context.lineTo(width - padding, command.y);
        context.stroke();
        context.setLineDash([]);
        return;
      }
      context.fillStyle = command.color;
      context.font = command.font;
      context.textAlign = command.align;
      context.textBaseline = 'top';
      context.fillText(command.text, command.x, command.y);
    });

    return canvas;
  };

  const canvasToPngBlob = (canvas) => new Promise((resolve, reject) => {
    if (canvas.toBlob) {
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('Could not create receipt image.'));
      }, 'image/png');
      return;
    }
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const parts = dataUrl.split(',');
      const binary = atob(parts[1]);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      resolve(new Blob([bytes], { type: 'image/png' }));
    } catch (err) {
      reject(err);
    }
  });

  const copyTextFallback = async (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {
        // Fall through to execCommand fallback
      }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const copied = document.execCommand('copy');
      ta.remove();
      return copied;
    } catch (e) {
      return false;
    }
  };

  const savePng = async () => {
    const data = getReceiptData();
    const canvas = buildReceiptCanvas(data);
    const filename = `TIPED-EReceipt-${data.period.label.replace(/[^\w-]+/g, '-')}.png`;

    let href;
    let isObjectUrl = false;
    try {
      const blob = await canvasToPngBlob(canvas);
      href = URL.createObjectURL(blob);
      isObjectUrl = true;
    } catch (e) {
      href = canvas.toDataURL('image/png');
    }

    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      link.remove();
      if (isObjectUrl) URL.revokeObjectURL(href);
    }, 15000);

    if (window.App && typeof window.App.showToast === 'function') {
      App.showToast('E-Receipt PNG saved!');
    }
  };

  const share = async () => {
    const data = getReceiptData();
    const filename = `TIPED-EReceipt-${data.period.label.replace(/[^\w-]+/g, '-')}.png`;
    const lines = [
      'TIP’ED - SPENDING ANALYSIS E-RECEIPT',
      `Date Generated: ${data.generated}`,
      `Period Covered: ${data.period.label}`,
      `Name: ${Storage.getUserName() || 'TIP’ED User'}`,
      '',
      'TOP 10 EXPENSES',
      ...data.groupedItems.map((item, index) => `${index + 1}. ${item.title} (${item.category}) — PRICE: ${money(item.unitPrice)} | QTY: ${item.qty} | TOTAL: ${money(item.total)}`),
      '',
      'CATEGORY BREAKDOWN',
      ...Object.entries(data.categories).sort((a, b) => b[1] - a[1]).map(([name, amount]) => `${name}: ${money(amount)}`),
      '',
      `REMAINING BALANCE: ${money(data.balance)}`,
      `TOTAL SPENT: ${money(data.total)}`,
      '',
      'THANK YOU FOR USING TIP’ED',
      'Keep track of your allowance responsibly!'
    ];
    const text = lines.join('\n');

    // 1. Try native Web Share API (PNG image file if supported, otherwise text)
    if (navigator.share) {
      try {
        const canvas = buildReceiptCanvas(data);
        const blob = await canvasToPngBlob(canvas);
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: 'TIP’ED E-Receipt', text, files: [file] });
          return;
        }
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        // Fall through to text share
      }

      try {
        await navigator.share({ title: 'TIP’ED E-Receipt', text });
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        // Fall through to clipboard copy fallback
      }
    }

    // 2. Fallback: copy summary to clipboard
    const copied = await copyTextFallback(text);
    if (copied) {
      if (window.App && typeof window.App.showToast === 'function') {
        App.showToast('Receipt summary copied to clipboard!');
      }
    } else if (window.App && typeof window.App.alert === 'function') {
      await App.alert(text, { title: 'E-Receipt Summary' });
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    $('analysis-e-receipt')?.addEventListener('click', open);
    $('joven-receipt-period-type')?.addEventListener('change', syncPeriodControls);
    $('joven-receipt-start-date')?.addEventListener('change', () => {
      const endInput = $('joven-receipt-end-date');
      if (endInput) {
        endInput.min = $('joven-receipt-start-date').value || endInput.dataset.monthMin || '';
      }
      setText('joven-receipt-period-error', '');
    });
    $('joven-receipt-end-date')?.addEventListener('change', () => {
      setText('joven-receipt-period-error', '');
    });
    $('joven-receipt-generate')?.addEventListener('click', generate);
    $('joven-receipt-cancel')?.addEventListener('click', close);
    $('joven-receipt-close')?.addEventListener('click', close);
    $('joven-receipt-close-bottom')?.addEventListener('click', close);
    $('joven-receipt-modal')?.addEventListener('click', event => {
      if (event.target === $('joven-receipt-modal')) close();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !$('joven-receipt-modal')?.classList.contains('hidden')) close();
    });
    $('joven-receipt-save')?.addEventListener('click', () => savePng().catch(error => App.alert(error.message, { title: 'Save Failed' })));
    $('joven-receipt-share')?.addEventListener('click', share);
  });
})();
