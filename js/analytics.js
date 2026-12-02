import { getTransactions } from "./services/transactionService.js";
import { applyTheme, syncProfileUI } from "./services/profileService.js";

const currentTheme = applyTheme();
syncProfileUI();

const monthInput = document.querySelector('#dashboard-month');

let cashflowChart;
let categoryChart;
let performanceChart;
let expenseChart;

const currency = value => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
}).format(value);

const today = new Date();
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

if (monthInput) {
    monthInput.value = getInitialMonth(getTransactions());
}

const isLight = currentTheme === 'light';
const chartTheme = {
    text: isLight ? '#64748b' : '#8b98ad',
    grid: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.06)',
    surfaceBorder: isLight ? '#ffffff' : '#131923',
    tooltipBg: isLight ? '#0f172a' : '#192130',
    tooltipBorder: isLight ? '#1e293b' : '#2a364c',
    emerald: isLight ? '#169c60' : '#2cc57d',
    coral: isLight ? '#dc4848' : '#f06b6b',
    sapphire: isLight ? '#2563eb' : '#4f8ef7',
    series: isLight
        ? ['#2563eb', '#169c60', '#c98617', '#dc4848', '#7c5dfa', '#0891b2', '#9a6b3b', '#64748b']
        : ['#4f8ef7', '#2cc57d', '#e2a93b', '#f06b6b', '#9b7bf7', '#38bdf8', '#c88a55', '#94a3b8']
};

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

function toggleChartEmpty(canvasId, emptyId, isEmpty) {
    const canvas = document.getElementById(canvasId);
    const emptyEl = document.getElementById(emptyId);
    if (canvas) canvas.style.visibility = isEmpty ? 'hidden' : 'visible';
    if (emptyEl) emptyEl.hidden = !isEmpty;
}

function updateSummary(monthlyTransactions) {
    const income = monthlyTransactions
        .filter(item => item.type === 'income')
        .reduce((total, item) => total + (Number(item.amount) || 0), 0);

    const expenses = monthlyTransactions
        .filter(item => item.type === 'expense')
        .reduce((total, item) => total + (Number(item.amount) || 0), 0);

    const balance = income - expenses;

    document.querySelector('#monthlyIncome').textContent = currency(income);
    document.querySelector('#monthlyExpense').textContent = currency(expenses);

    const balanceEl = document.querySelector('#monthlyBalance');
    balanceEl.classList.toggle('negativeBalance', balance < 0);
    balanceEl.textContent = currency(balance);

    document.querySelector('#netSavings').innerHTML = `
        ${currency(balance)}
        <span>Net savings</span>
    `;
}

function createCashflowChart(monthlyData) {
    const income = monthlyData
        .filter(item => item.type === 'income')
        .reduce((total, item) => total + (Number(item.amount) || 0), 0);

    const expenses = monthlyData
        .filter(item => item.type === 'expense')
        .reduce((total, item) => total + (Number(item.amount) || 0), 0);

    const net = income - expenses;
    const isEmpty = monthlyData.length === 0;
    toggleChartEmpty('cashflowChart', 'cashflowEmpty', isEmpty);

    if (cashflowChart) {
        cashflowChart.destroy();
    }
    if (isEmpty || typeof Chart === 'undefined') return;

    const ctx = document.querySelector('#cashflowChart').getContext('2d');

    cashflowChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Income', 'Expenses', 'Net savings'],
            datasets: [{
                label: 'Amount',
                data: [income, expenses, net],
                backgroundColor: [
                    chartTheme.emerald,
                    chartTheme.coral,
                    net >= 0 ? chartTheme.sapphire : chartTheme.coral
                ],
                borderRadius: 8,
                barThickness: 44
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: {
                    callbacks: {
                        label: context => `${context.label}: ${currency(context.raw)}`
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    border: { display: false }
                },
                y: {
                    beginAtZero: true,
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

function createCategoryChart(monthlyData) {
    const expenses = monthlyData.filter(item => item.type === 'expense');
    const categories = {};

    expenses.forEach(item => {
        const category = item.category || 'Other';
        categories[category] = (categories[category] || 0) + (Number(item.amount) || 0);
    });

    const sorted = Object.entries(categories).sort((a, b) => b[1] - a[1]);
    const labels = sorted.map(item => item[0]);
    const values = sorted.map(item => item[1]);
    const total = values.reduce((sum, value) => sum + value, 0);

    document.querySelector('#categoryTotal').textContent = currency(total);

    const categoryList = document.querySelector('#categoryList');
    categoryList.textContent = '';

    labels.forEach((label, index) => {
        const amount = values[index];
        const percentage = total > 0 ? (amount / total) * 100 : 0;
        const color = chartTheme.series[index % chartTheme.series.length];

        const row = document.createElement('div');
        row.className = 'category-row';

        const name = document.createElement('span');
        name.className = 'category-name';
        const dot = document.createElement('i');
        dot.className = 'category-dot';
        dot.style.background = color;
        name.append(dot, document.createTextNode(label));

        const amountSpan = document.createElement('span');
        amountSpan.className = 'category-amount';
        amountSpan.textContent = currency(amount);

        const track = document.createElement('span');
        track.className = 'category-track';
        const fill = document.createElement('i');
        fill.className = 'category-fill';
        fill.style.width = `${percentage}%`;
        fill.style.background = color;
        track.appendChild(fill);

        row.append(name, amountSpan, track);
        categoryList.appendChild(row);
    });

    const isEmpty = expenses.length === 0;
    toggleChartEmpty('categoryChart', 'categoryEmpty', isEmpty);

    if (categoryChart) {
        categoryChart.destroy();
    }
    if (isEmpty || typeof Chart === 'undefined') return;

    const ctx = document.querySelector('#categoryChart').getContext('2d');

    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: labels.map((_, index) => chartTheme.series[index % chartTheme.series.length]),
                borderColor: chartTheme.surfaceBorder,
                borderWidth: 4,
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '76%',
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: context => `${context.label}: ${currency(context.raw)}`
                    }
                }
            }
        }
    });
}

function createPerformanceChart(transactions, selectedMonth) {
    const [year, month] = selectedMonth.split('-').map(Number);

    const labels = [];
    const incomeData = [];
    const expenseData = [];

    for (let i = 5; i >= 0; i--) {
        const date = new Date(year, month - 1 - i, 1);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

        labels.push(date.toLocaleDateString('en-IN', { month: 'short' }));

        const monthTransactions = getMonthlyTransactions(transactions, monthKey);

        const income = monthTransactions
            .filter(item => item.type === 'income')
            .reduce((total, item) => total + (Number(item.amount) || 0), 0);

        const expenses = monthTransactions
            .filter(item => item.type === 'expense')
            .reduce((total, item) => total + (Number(item.amount) || 0), 0);

        incomeData.push(income);
        expenseData.push(expenses);
    }

    const isEmpty = incomeData.every(v => v === 0) && expenseData.every(v => v === 0);
    toggleChartEmpty('performanceChart', 'performanceEmpty', isEmpty);

    if (performanceChart) {
        performanceChart.destroy();
    }
    if (isEmpty || typeof Chart === 'undefined') return;

    const ctx = document.querySelector('#performanceChart').getContext('2d');

    performanceChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: 'Income',
                    data: incomeData,
                    backgroundColor: chartTheme.emerald,
                    borderRadius: 5,
                    barPercentage: 0.65
                },
                {
                    label: 'Expenses',
                    data: expenseData,
                    backgroundColor: chartTheme.coral,
                    borderRadius: 5,
                    barPercentage: 0.65
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    align: 'end',
                    labels: {
                        usePointStyle: true,
                        boxWidth: 7,
                        padding: 15
                    }
                },
                tooltip: {
                    callbacks: {
                        label: context => `${context.dataset.label}: ${currency(context.raw)}`
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    border: { display: false }
                },
                y: {
                    beginAtZero: true,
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

function createExpenseChart(monthlyData) {
    const expenses = monthlyData.filter(item => item.type === 'expense');
    const categories = {};

    expenses.forEach(item => {
        const category = item.category || 'Other';
        categories[category] = (categories[category] || 0) + (Number(item.amount) || 0);
    });

    const sortedCategories = Object.entries(categories).sort((a, b) => b[1] - a[1]);
    const labels = sortedCategories.map(item => item[0]);
    const values = sortedCategories.map(item => item[1]);

    const isEmpty = expenses.length === 0;
    toggleChartEmpty('expenseChart', 'expenseEmpty', isEmpty);

    if (expenseChart) {
        expenseChart.destroy();
    }
    if (isEmpty || typeof Chart === 'undefined') return;

    const ctx = document.querySelector('#expenseChart').getContext('2d');

    expenseChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Expenses',
                data: values,
                backgroundColor: chartTheme.sapphire,
                borderRadius: 6,
                barThickness: 16
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: context => currency(context.raw)
                    }
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    grid: { color: chartTheme.grid },
                    border: { display: false },
                    ticks: {
                        callback: value => `₹${Number(value).toLocaleString('en-IN')}`
                    }
                },
                y: {
                    grid: { display: false },
                    border: { display: false }
                }
            }
        }
    });
}

function updateAnalytics() {
    const selectedMonth = monthInput ? monthInput.value : currentMonth;
    if (!selectedMonth) return;

    const transactions = getTransactions();
    const monthlyTransactions = getMonthlyTransactions(transactions, selectedMonth);

    updateSummary(monthlyTransactions);
    createCashflowChart(monthlyTransactions);
    createCategoryChart(monthlyTransactions);
    createPerformanceChart(transactions, selectedMonth);
    createExpenseChart(monthlyTransactions);
}

if (monthInput) {
    monthInput.addEventListener('change', updateAnalytics);
}

updateAnalytics();
