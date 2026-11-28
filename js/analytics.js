import { getTransactions } from "./services/transactionService.js";

const monthInput = document.querySelector('#dashboard-month');

const transactions = getTransactions() || [];

let cashflowChart;
let categoryChart;
let performanceChart;
let expenseChart;

const currency = value => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    }).format(value);
};

const savedProfile = JSON.parse(
    localStorage.getItem('userProfile')
);

if (savedProfile) {

    const name = document.querySelector('#sidebarName');
    const avatar = document.querySelector('#sidebarAvatar');

    const initials = savedProfile.fullName
        .trim()
        .split(/\s+/)
        .map(word => word[0])
        .join('')
        .toUpperCase();

    if (name) name.textContent = savedProfile.fullName;

    if (avatar) avatar.textContent = initials;
}

const today = new Date();

const currentMonth =
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

monthInput.value = currentMonth;

Chart.defaults.color = '#929b94';

Chart.defaults.font.family = 'DM Sans';

Chart.defaults.plugins.legend.display = false;

Chart.defaults.plugins.tooltip.backgroundColor = '#171b18';

Chart.defaults.plugins.tooltip.borderColor = '#303832';

Chart.defaults.plugins.tooltip.borderWidth = 1;

Chart.defaults.plugins.tooltip.padding = 12;

Chart.defaults.plugins.tooltip.titleColor = '#ffffff';

Chart.defaults.plugins.tooltip.bodyColor = '#b7c1b9';

function getMonthlyTransactions(month) {

    return transactions.filter(transaction => {

        return transaction.date.startsWith(month);

    });

}

function updateSummary(monthlyTransactions) {

    const income = monthlyTransactions

        .filter(item => item.type === 'income')

        .reduce((total, item) => total + Number(item.amount), 0);


    const expenses = monthlyTransactions

        .filter(item => item.type === 'expense')

        .reduce((total, item) => total + Number(item.amount), 0);


    const balance = income - expenses;


    document.querySelector('#monthlyIncome').textContent =
        currency(income);

    document.querySelector('#monthlyExpense').textContent =
        currency(expenses);

    document.querySelector('#monthlyBalance').textContent =
        currency(balance);

    document.querySelector('#netSavings').innerHTML = `
        ${currency(balance)}
        <span>Net savings</span>
    `;

}

function createCashflowChart(month) {

    const monthlyData = getMonthlyTransactions(month);

    const income = monthlyData

        .filter(item => item.type === 'income')

        .reduce((total, item) => total + Number(item.amount), 0);


    const expenses = monthlyData

        .filter(item => item.type === 'expense')

        .reduce((total, item) => total + Number(item.amount), 0);


    if (cashflowChart) {

        cashflowChart.destroy();

    }


    const ctx = document
        .querySelector('#cashflowChart')
        .getContext('2d');


    cashflowChart = new Chart(ctx, {

        type: 'line',

        data: {

            labels: ['Income', 'Expenses'],

            datasets: [

                {
                    label: 'Income',

                    data: [income, null],

                    borderColor: '#81e3a1',

                    backgroundColor: 'rgba(129, 227, 161, 0.12)',

                    borderWidth: 3,

                    pointRadius: 5,

                    pointBackgroundColor: '#81e3a1',

                    tension: 0.4,

                    fill: true
                },

                {
                    label: 'Expenses',

                    data: [null, expenses],

                    borderColor: '#82918a',

                    backgroundColor: 'rgba(130, 145, 138, 0.08)',

                    borderWidth: 3,

                    pointRadius: 5,

                    pointBackgroundColor: '#82918a',

                    tension: 0.4,

                    fill: true
                }

            ]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: 'index'
            },

            plugins: {

                tooltip: {

                    callbacks: {

                        label: context => {

                            return `${context.dataset.label}: ${currency(context.raw)}`;

                        }

                    }

                }

            },

            scales: {

                x: {

                    grid: {
                        display: false
                    },

                    border: {
                        display: false
                    }

                },

                y: {

                    beginAtZero: true,

                    grid: {
                        color: 'rgba(255,255,255,0.055)'
                    },

                    border: {
                        display: false
                    },

                    ticks: {

                        callback: value => {

                            return `₹${Number(value).toLocaleString('en-IN')}`;

                        }

                    }

                }

            }

        }

    });

}

function createCategoryChart(month) {

    const expenses = getMonthlyTransactions(month)

        .filter(item => item.type === 'expense');


    const categories = {};


    expenses.forEach(item => {

        const category = item.category || 'Other';

        categories[category] =

            (categories[category] || 0) + Number(item.amount);

    });


    const labels = Object.keys(categories);

    const values = Object.values(categories);


    const total = values.reduce((sum, value) => sum + value, 0);


    document.querySelector('#categoryTotal').textContent =
        currency(total);


    const colors = [

        '#81e3a1',

        '#72ad8c',

        '#8297aa',

        '#d9bd79',

        '#a99abb',

        '#df927e',

        '#6eafbd',

        '#a4b28a'

    ];


    const categoryList = document.querySelector('#categoryList');

    categoryList.innerHTML = '';


    labels.forEach((label, index) => {

        const amount = values[index];

        const percentage = total > 0
            ? (amount / total) * 100
            : 0;


        const row = document.createElement('div');

        row.className = 'category-row';


        row.innerHTML = `

            <span class="category-name">

                <i class="category-dot"
                   style="background:${colors[index % colors.length]}"></i>

                ${label}

            </span>

            <span class="category-amount">
                ${currency(amount)}
            </span>

            <span class="category-track">

                <i class="category-fill"
                   style="
                       width:${percentage}%;
                       background:${colors[index % colors.length]};
                   "></i>

            </span>

        `;


        categoryList.appendChild(row);

    });


    if (categoryChart) {

        categoryChart.destroy();

    }


    const ctx = document
        .querySelector('#categoryChart')
        .getContext('2d');


    categoryChart = new Chart(ctx, {

        type: 'doughnut',

        data: {

            labels: labels,

            datasets: [{

                data: values,

                backgroundColor: labels.map(
                    (_, index) => colors[index % colors.length]
                ),

                borderColor: '#121513',

                borderWidth: 4,

                hoverOffset: 8

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            cutout: '76%',

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {

                    callbacks: {

                        label: context => {

                            return `${context.label}: ${currency(context.raw)}`;

                        }

                    }

                }

            }

        }

    });

}

function createPerformanceChart(selectedMonth) {

    const [year, month] = selectedMonth.split('-').map(Number);


    const labels = [];

    const incomeData = [];

    const expenseData = [];

    for (let i = 5; i >= 0; i--) {

        const date = new Date(year, month - 1 - i, 1);

        const monthKey =

            `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;


        labels.push(

            date.toLocaleDateString('en-IN', {
                month: 'short'
            })

        );


        const monthTransactions = getMonthlyTransactions(monthKey);


        const income = monthTransactions

            .filter(item => item.type === 'income')

            .reduce((total, item) => total + Number(item.amount), 0);


        const expenses = monthTransactions

            .filter(item => item.type === 'expense')

            .reduce((total, item) => total + Number(item.amount), 0);


        incomeData.push(income);

        expenseData.push(expenses);

    }


    if (performanceChart) {

        performanceChart.destroy();

    }


    const ctx = document
        .querySelector('#performanceChart')
        .getContext('2d');


    performanceChart = new Chart(ctx, {

        type: 'bar',

        data: {

            labels: labels,

            datasets: [

                {

                    label: 'Income',

                    data: incomeData,

                    backgroundColor: '#81e3a1',

                    borderRadius: 5,

                    barPercentage: 0.65

                },

                {

                    label: 'Expenses',

                    data: expenseData,

                    backgroundColor: '#82918a',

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

                        label: context => {

                            return `${context.dataset.label}: ${currency(context.raw)}`;

                        }

                    }

                }

            },

            scales: {

                x: {

                    grid: {
                        display: false
                    },

                    border: {
                        display: false
                    }

                },

                y: {

                    beginAtZero: true,

                    grid: {
                        color: 'rgba(255,255,255,0.055)'
                    },

                    border: {
                        display: false
                    },

                    ticks: {

                        callback: value => {

                            return `₹${Number(value).toLocaleString('en-IN')}`;

                        }

                    }

                }

            }

        }

    });

}

function createExpenseChart(month) {

    const expenses = getMonthlyTransactions(month)

        .filter(item => item.type === 'expense');


    const categories = {};


    expenses.forEach(item => {

        const category = item.category || 'Other';

        categories[category] =

            (categories[category] || 0) + Number(item.amount);

    });


    const sortedCategories = Object.entries(categories)

        .sort((a, b) => b[1] - a[1]);


    const labels = sortedCategories.map(item => item[0]);

    const values = sortedCategories.map(item => item[1]);


    if (expenseChart) {

        expenseChart.destroy();

    }


    const ctx = document
        .querySelector('#expenseChart')
        .getContext('2d');


    expenseChart = new Chart(ctx, {

        type: 'bar',

        data: {

            labels: labels,

            datasets: [{

                label: 'Expenses',

                data: values,

                backgroundColor: '#81e3a1',

                borderRadius: 6,

                barThickness: 16

            }]

        },

        options: {

            indexAxis: 'y',

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {

                    callbacks: {

                        label: context => {

                            return currency(context.raw);

                        }

                    }

                }

            },

            scales: {

                x: {

                    beginAtZero: true,

                    grid: {

                        color: 'rgba(255,255,255,0.055)'

                    },

                    border: {
                        display: false
                    },

                    ticks: {

                        callback: value => {

                            return `₹${Number(value).toLocaleString('en-IN')}`;

                        }

                    }

                },

                y: {

                    grid: {
                        display: false
                    },

                    border: {
                        display: false
                    }

                }

            }

        }

    });

}

function updateAnalytics() {

    const selectedMonth = monthInput.value;

    if (!selectedMonth) return;


    const monthlyTransactions = getMonthlyTransactions(selectedMonth);


    updateSummary(monthlyTransactions);


    createCashflowChart(selectedMonth);

    createCategoryChart(selectedMonth);

    createPerformanceChart(selectedMonth);

    createExpenseChart(selectedMonth);

}

monthInput.addEventListener('change', function () {

    updateAnalytics();

});

updateAnalytics();