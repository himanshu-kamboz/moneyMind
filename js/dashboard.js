import { getTransactions } from "./services/transactionService.js";
import { applyTheme, syncProfileUI } from "./services/profileService.js";

const currentTheme = applyTheme();
syncProfileUI();

const monthInput = document.querySelector('#dashboard-month');
const today = new Date();

document.querySelector('#newDate').textContent = today.toLocaleDateString("en-CA", {
    day: "numeric",
    month: "long",
    year: "numeric"
});

const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

function getInitialMonth(transactions) {
    const hasCurrentMonth = transactions.some(
        t => typeof t.date === 'string' && t.date.startsWith(currentMonth)
    );
    if (hasCurrentMonth || transactions.length === 0) {
        return currentMonth;
    }

    const latestDate = transactions
        .map(t => (typeof t.date === 'string' ? t.date : ''))
        .filter(d => /^\d{4}-\d{2}/.test(d))
        .sort()
        .pop();

    return latestDate ? latestDate.slice(0, 7) : currentMonth;
}

if (monthInput && !monthInput.value) {
    monthInput.value = getInitialMonth(getTransactions());
}

const currency = value => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
}).format(value);

const isLight = currentTheme === 'light';
const chartTheme = {
    text: isLight ? '#64748b' : '#8b98ad',
    labelStrong: isLight ? '#1e293b' : '#c2ccdc',
    grid: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.06)',
    surfaceBorder: isLight ? '#ffffff' : '#131923',
    tooltipBg: isLight ? '#0f172a' : '#192130',
    tooltipBorder: isLight ? '#1e293b' : '#2a364c',
    emerald: isLight ? '#169c60' : '#2cc57d',
    emeraldSoft: isLight ? 'rgba(22, 156, 96, 0.16)' : 'rgba(44, 197, 125, 0.20)',
    coral: isLight ? '#dc4848' : '#f06b6b',
    coralBar: isLight ? 'rgba(220, 72, 72, 0.72)' : 'rgba(240, 107, 107, 0.72)',
    sapphire: isLight ? '#2563eb' : '#4f8ef7',
    sapphireSoft: isLight ? 'rgba(37, 99, 235, 0.16)' : 'rgba(79, 142, 247, 0.20)',
    series: isLight
        ? ['#2563eb', '#169c60', '#c98617', '#dc4848', '#7c5dfa']
        : ['#4f8ef7', '#2cc57d', '#e2a93b', '#f06b6b', '#9b7bf7'],
    seriesAlpha: isLight
        ? [
            'rgba(37, 99, 235, 0.80)',
            'rgba(22, 156, 96, 0.80)',
            'rgba(201, 134, 23, 0.80)',
            'rgba(220, 72, 72, 0.80)',
            'rgba(124, 93, 250, 0.80)'
        ]
        : [
            'rgba(79, 142, 247, 0.78)',
            'rgba(44, 197, 125, 0.78)',
            'rgba(226, 169, 59, 0.78)',
            'rgba(240, 107, 107, 0.78)',
            'rgba(155, 123, 247, 0.78)'
        ]
};

let dailyCashflowChart;
let paymentMethodChart;
let savingsRateChart;
let weekdayRadarChart;

if (typeof Chart !== 'undefined') {
    Chart.defaults.color = chartTheme.text;
    Chart.defaults.font.family = 'DM Sans';
    Chart.defaults.plugins.legend.display = false;
    Chart.defaults.plugins.tooltip.backgroundColor = chartTheme.tooltipBg;
    Chart.defaults.plugins.tooltip.borderColor = chartTheme.tooltipBorder;
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    Chart.defaults.plugins.tooltip.padding = 12;
    Chart.defaults.plugins.tooltip.titleColor = '#ffffff';
    Chart.defaults.plugins.tooltip.bodyColor = '#cbd5e1';
}

function getMonthlyTransactions(transactions, month) {
    return transactions.filter(transaction =>
        typeof transaction.date === 'string' && transaction.date.startsWith(month)
    );
}

function parseLocalDate(dateStr) {
    const parts = String(dateStr).split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
}

function toggleChartEmpty(canvasId, emptyId, isEmpty) {
    const canvas = document.getElementById(canvasId);
    const emptyEl = document.getElementById(emptyId);
    if (canvas) canvas.style.visibility = isEmpty ? 'hidden' : 'visible';
    if (emptyEl) emptyEl.hidden = !isEmpty;
}

function updateSummaryCards(monthlyTransactions) {
    const monthlyIncome = monthlyTransactions
        .filter(item => item.type === 'income')
        .reduce((total, item) => total + (Number(item.amount) || 0), 0);

    const monthlyExpense = monthlyTransactions
        .filter(item => item.type === 'expense')
        .reduce((total, item) => total + (Number(item.amount) || 0), 0);

    const monthlyBalance = monthlyIncome - monthlyExpense;

    const displayIncome = document.querySelector('#monthlyIncome');
    const displayExpense = document.querySelector('#monthlyExpense');
    const displayBalance = document.querySelector('#monthlyBalance');

    if (displayIncome) displayIncome.textContent = currency(monthlyIncome);
    if (displayExpense) displayExpense.textContent = currency(monthlyExpense);
    if (displayBalance) {
        displayBalance.classList.toggle('negativeBalance', monthlyBalance < 0);
        displayBalance.textContent = currency(monthlyBalance);
    }

    const netSavingsEl = document.querySelector('#netSavings');
    if (netSavingsEl) {
        netSavingsEl.innerHTML = `${currency(monthlyBalance)}<span>Month net cash flow</span>`;
    }
}

function renderRecentTransactions(monthlyTransactions) {
    const tableBody = document.querySelector('#dashboardTableBody');
    if (!tableBody) return;

    tableBody.textContent = '';

    const sortedTransactions = [...monthlyTransactions].sort((a, b) => {
        const dateA = parseLocalDate(a.date)?.getTime() || 0;
        const dateB = parseLocalDate(b.date)?.getTime() || 0;
        return dateB - dateA;
    });

    const displayTransactions = sortedTransactions.slice(0, 7);

    if (displayTransactions.length === 0) {
        const emptyRow = document.createElement('tr');
        const emptyCell = document.createElement('td');
        emptyCell.colSpan = 4;
        emptyCell.className = 'table-empty-cell';
        emptyCell.textContent = 'No transactions found for this month.';
        emptyRow.appendChild(emptyCell);
        tableBody.appendChild(emptyRow);
        return;
    }

    displayTransactions.forEach(transaction => {
        const row = document.createElement('tr');

        const titleCell = document.createElement('td');
        titleCell.textContent = transaction.title || 'Untitled';

        const categoryCell = document.createElement('td');
        categoryCell.textContent = transaction.category || 'Other';

        const dateCell = document.createElement('td');
        dateCell.textContent = transaction.date || '';

        const amountCell = document.createElement('td');
        const amount = Number(transaction.amount) || 0;
        const isIncome = transaction.type === 'income';
        amountCell.className = isIncome ? 'transaction-amount-income' : 'transaction-amount-expense';
        amountCell.textContent = `${isIncome ? '+' : '-'}${currency(amount)}`;

        row.append(titleCell, categoryCell, dateCell, amountCell);
        tableBody.appendChild(row);
    });
}

function createDailyCashflowChart(monthlyTransactions, selectedMonth) {
    const [year, month] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();

    const labels = [];
    const dailyIncome = new Array(daysInMonth).fill(0);
    const dailyExpense = new Array(daysInMonth).fill(0);
    const runningBalance = [];

    monthlyTransactions.forEach(item => {
        const parsed = parseLocalDate(item.date);
        if (!parsed) return;
        const dayIndex = parsed.getDate() - 1;
        if (dayIndex < 0 || dayIndex >= daysInMonth) return;

        const amount = Number(item.amount) || 0;
        if (item.type === 'income') {
            dailyIncome[dayIndex] += amount;
        } else if (item.type === 'expense') {
            dailyExpense[dayIndex] += amount;
        }
    });

    let cumulative = 0;
    for (let i = 0; i < daysInMonth; i++) {
        labels.push(String(i + 1));
        cumulative += dailyIncome[i] - dailyExpense[i];
        runningBalance.push(cumulative);
    }

    const isEmpty = monthlyTransactions.length === 0;
    toggleChartEmpty('dailyCashflowChart', 'dailyCashflowEmpty', isEmpty);

    if (dailyCashflowChart) {
        dailyCashflowChart.destroy();
    }
    if (isEmpty || typeof Chart === 'undefined') return;

    const ctx = document.querySelector('#dailyCashflowChart').getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 230);
    gradient.addColorStop(0, chartTheme.emeraldSoft);
    gradient.addColorStop(1, 'rgba(44, 197, 125, 0.0)');

    dailyCashflowChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    type: 'line',
                    label: 'Running net balance',
                    data: runningBalance,
                    borderColor: chartTheme.emerald,
                    backgroundColor: gradient,
                    borderWidth: 2.5,
                    pointRadius: 0,
                    pointHoverRadius: 5,
                    pointBackgroundColor: chartTheme.emerald,
                    tension: 0.32,
                    fill: true,
                    order: 1
                },
                {
                    type: 'bar',
                    label: 'Daily spend',
                    data: dailyExpense,
                    backgroundColor: chartTheme.coralBar,
                    hoverBackgroundColor: chartTheme.coral,
                    borderRadius: 4,
                    barPercentage: 0.7,
                    order: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        title: items => {
                            const day = items[0]?.label || '';
                            const d = new Date(year, month - 1, Number(day));
                            return d.toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric'
                            });
                        },
                        label: context => `${context.dataset.label}: ${currency(context.raw)}`,
                        afterBody: items => {
                            const idx = items[0]?.dataIndex;
                            if (idx == null || dailyIncome[idx] <= 0) return [];
                            return [`Daily income: ${currency(dailyIncome[idx])}`];
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    border: { display: false },
                    ticks: {
                        maxTicksLimit: 10
                    }
                },
                y: {
                    grid: { color: chartTheme.grid },
                    border: { display: false },
                    ticks: {
                        callback: value => `₹${Number(value).toLocaleString('en-IN')}`
                    }
                }
            }
        }
    });
}

function createPaymentMethodChart(monthlyTransactions) {
    const expenses = monthlyTransactions.filter(item => item.type === 'expense');
    const totalsByMethod = {};

    expenses.forEach(item => {
        const method = item.paymentMethod?.trim() || 'Other';
        totalsByMethod[method] = (totalsByMethod[method] || 0) + (Number(item.amount) || 0);
    });

    const sorted = Object.entries(totalsByMethod).sort((a, b) => b[1] - a[1]);
    const labels = sorted.map(entry => entry[0]);
    const values = sorted.map(entry => entry[1]);
    const total = values.reduce((sum, val) => sum + val, 0);

    const topPill = document.querySelector('#topPaymentPill');
    if (topPill) {
        if (sorted.length > 0 && total > 0) {
            const topShare = Math.round((sorted[0][1] / total) * 100);
            topPill.textContent = `${sorted[0][0]} · ${topShare}%`;
        } else {
            topPill.textContent = 'No spend';
        }
    }

    const listEl = document.querySelector('#paymentMethodList');
    if (listEl) {
        listEl.textContent = '';
        sorted.forEach(([method, amount], index) => {
            const pct = total > 0 ? Math.round((amount / total) * 100) : 0;

            const row = document.createElement('div');
            row.className = 'payment-method-row';

            const name = document.createElement('span');
            name.className = 'payment-method-name';
            const dot = document.createElement('i');
            dot.className = 'payment-method-dot';
            dot.style.background = chartTheme.series[index % chartTheme.series.length];
            name.append(dot, document.createTextNode(method));

            const share = document.createElement('span');
            share.className = 'payment-method-share';
            share.textContent = `${pct}%`;

            const amt = document.createElement('span');
            amt.className = 'payment-method-amount';
            amt.textContent = currency(amount);

            row.append(name, share, amt);
            listEl.appendChild(row);
        });
    }

    const isEmpty = expenses.length === 0;
    toggleChartEmpty('paymentMethodChart', 'paymentMethodEmpty', isEmpty);

    if (paymentMethodChart) {
        paymentMethodChart.destroy();
    }
    if (isEmpty || typeof Chart === 'undefined') return;

    const ctx = document.querySelector('#paymentMethodChart').getContext('2d');
    paymentMethodChart = new Chart(ctx, {
        type: 'polarArea',
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: labels.map((_, idx) => chartTheme.seriesAlpha[idx % chartTheme.seriesAlpha.length]),
                borderColor: chartTheme.surfaceBorder,
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    grid: { color: chartTheme.grid },
                    ticks: { display: false },
                    angleLines: { color: chartTheme.grid }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: context => {
                            const pct = total > 0 ? Math.round((context.raw / total) * 100) : 0;
                            return `${context.label}: ${currency(context.raw)} (${pct}%)`;
                        }
                    }
                }
            }
        }
    });
}

function createSavingsRateChart(transactions, selectedMonth) {
    const [year, month] = selectedMonth.split('-').map(Number);

    const labels = [];
    const rates = [];
    const monthIncomes = [];
    const monthExpenses = [];

    for (let i = 5; i >= 0; i--) {
        const d = new Date(year, month - 1 - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        labels.push(d.toLocaleDateString('en-IN', { month: 'short' }));

        const items = getMonthlyTransactions(transactions, key);
        const income = items
            .filter(item => item.type === 'income')
            .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
        const expense = items
            .filter(item => item.type === 'expense')
            .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

        monthIncomes.push(income);
        monthExpenses.push(expense);

        if (income > 0) {
            const rawRate = ((income - expense) / income) * 100;
            rates.push(Math.max(-100, Math.round(rawRate * 10) / 10));
        } else {
            rates.push(null);
        }
    }

    const currentRate = rates[5];
    const prevRate = rates[4];

    const headlineEl = document.querySelector('#savingsRateHeadline');
    if (headlineEl) {
        const formatted = currentRate !== null ? `${currentRate}%` : '—';
        headlineEl.innerHTML = `${formatted}<span>Current savings rate</span>`;
    }

    const deltaEl = document.querySelector('#savingsRateDelta');
    if (deltaEl) {
        if (currentRate !== null && prevRate !== null) {
            const diff = Math.round((currentRate - prevRate) * 10) / 10;
            const sign = diff > 0 ? '+' : '';
            deltaEl.className = diff >= 0 ? 'trend-positive' : 'trend-negative';
            deltaEl.textContent = `${sign}${diff} pts vs last month`;
        } else if (currentRate !== null) {
            deltaEl.className = currentRate >= 0 ? 'trend-positive' : 'trend-negative';
            deltaEl.textContent = `${currentRate}% saved this month`;
        } else {
            deltaEl.className = 'trend-positive';
            deltaEl.textContent = 'No income logged';
        }
    }

    const isEmpty = rates.every(rate => rate === null);
    toggleChartEmpty('savingsRateChart', 'savingsRateEmpty', isEmpty);

    if (savingsRateChart) {
        savingsRateChart.destroy();
    }
    if (isEmpty || typeof Chart === 'undefined') return;

    const ctx = document.querySelector('#savingsRateChart').getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 220);
    gradient.addColorStop(0, chartTheme.emeraldSoft);
    gradient.addColorStop(1, 'rgba(44, 197, 125, 0.0)');

    savingsRateChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Savings rate',
                data: rates,
                borderColor: chartTheme.emerald,
                backgroundColor: gradient,
                borderWidth: 2.5,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: rates.map(r => (r !== null && r < 0 ? chartTheme.coral : chartTheme.emerald)),
                pointBorderColor: chartTheme.surfaceBorder,
                pointBorderWidth: 2,
                tension: 0.35,
                spanGaps: true,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: {
                    callbacks: {
                        label: context => {
                            const idx = context.dataIndex;
                            const net = monthIncomes[idx] - monthExpenses[idx];
                            return `Savings rate: ${context.raw}% (Net ${currency(net)})`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    border: { display: false }
                },
                y: {
                    suggestedMin: 0,
                    suggestedMax: 100,
                    grid: { color: chartTheme.grid },
                    border: { display: false },
                    ticks: {
                        callback: value => `${value}%`
                    }
                }
            }
        }
    });
}

function createWeekdayRadarChart(monthlyTransactions) {
    const expenses = monthlyTransactions.filter(item => item.type === 'expense');
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const totals = new Array(7).fill(0);
    const counts = new Array(7).fill(0);

    expenses.forEach(item => {
        const parsed = parseLocalDate(item.date);
        if (!parsed) return;
        const jsDay = parsed.getDay();
        const monFirstIdx = (jsDay + 6) % 7;
        totals[monFirstIdx] += Number(item.amount) || 0;
        counts[monFirstIdx] += 1;
    });

    const peakPill = document.querySelector('#peakSpendDay');
    if (peakPill) {
        const maxSpend = Math.max(...totals);
        if (maxSpend > 0) {
            const peakIdx = totals.indexOf(maxSpend);
            peakPill.textContent = `Peak: ${dayLabels[peakIdx]} (${currency(maxSpend)})`;
        } else {
            peakPill.textContent = 'Peak: —';
        }
    }

    const isEmpty = expenses.length === 0;
    toggleChartEmpty('weekdayRadarChart', 'weekdayRadarEmpty', isEmpty);

    if (weekdayRadarChart) {
        weekdayRadarChart.destroy();
    }
    if (isEmpty || typeof Chart === 'undefined') return;

    const ctx = document.querySelector('#weekdayRadarChart').getContext('2d');
    weekdayRadarChart = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: dayLabels,
            datasets: [{
                label: 'Spending',
                data: totals,
                borderColor: chartTheme.sapphire,
                backgroundColor: chartTheme.sapphireSoft,
                borderWidth: 2,
                pointBackgroundColor: chartTheme.sapphire,
                pointBorderColor: chartTheme.surfaceBorder,
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    beginAtZero: true,
                    grid: { color: chartTheme.grid },
                    angleLines: { color: chartTheme.grid },
                    pointLabels: {
                        color: chartTheme.labelStrong,
                        font: {
                            size: 11,
                            weight: '600'
                        }
                    },
                    ticks: { display: false }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: context => {
                            const idx = context.dataIndex;
                            const txWord = counts[idx] === 1 ? 'transaction' : 'transactions';
                            return `${currency(context.raw)} (${counts[idx]} ${txWord})`;
                        }
                    }
                }
            }
        }
    });
}

function updateDashboard() {
    const selectedMonth = monthInput ? monthInput.value : currentMonth;
    if (!selectedMonth) return;

    const transactions = getTransactions();
    const monthlyTransactions = getMonthlyTransactions(transactions, selectedMonth);

    updateSummaryCards(monthlyTransactions);
    renderRecentTransactions(monthlyTransactions);

    const chartRenderers = [
        () => createDailyCashflowChart(monthlyTransactions, selectedMonth),
        () => createPaymentMethodChart(monthlyTransactions),
        () => createSavingsRateChart(transactions, selectedMonth),
        () => createWeekdayRadarChart(monthlyTransactions)
    ];

    chartRenderers.forEach(renderChart => {
        try {
            renderChart();
        } catch (error) {
            console.error('Error rendering dashboard chart:', error);
        }
    });
}

if (monthInput) {
    monthInput.addEventListener('change', updateDashboard);
}

updateDashboard();
