import {
    getTransactions,
    addTransaction,
    updateTransaction,
    deleteTransaction
} from "./services/transactionService.js";
import { applyTheme, syncProfileUI, showToast } from "./services/profileService.js";

applyTheme();
syncProfileUI();

const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Other'];
const EXPENSE_CATEGORIES = ['Housing', 'Food & dining', 'Transport', 'Shopping', 'Health', 'Other'];

const currency = value => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
}).format(value);

function getTodayISO() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

const incomeDateInput = document.getElementById('income-date');
const expenseDateInput = document.getElementById('expense-date');
if (incomeDateInput && !incomeDateInput.value) incomeDateInput.value = getTodayISO();
if (expenseDateInput && !expenseDateInput.value) expenseDateInput.value = getTodayISO();

const jumpToIncomeBtn = document.querySelector('#jumpToIncomeBtn');
const jumpToExpenseBtn = document.querySelector('#jumpToExpenseBtn');

jumpToIncomeBtn?.addEventListener('click', () => {
    document.querySelector('#incomeCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    document.querySelector('#income-title')?.focus();
});

jumpToExpenseBtn?.addEventListener('click', () => {
    document.querySelector('#expenseCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    document.querySelector('#expense-title')?.focus();
});

const incomeForm = document.querySelector('.income-form');
const cancelIncome = document.querySelector('#cancelIncome');

cancelIncome?.addEventListener('click', () => {
    incomeForm?.reset();
    if (incomeDateInput) incomeDateInput.value = getTodayISO();
});

incomeForm?.addEventListener('submit', event => {
    event.preventDefault();

    const title = document.getElementById('income-title').value.trim();
    const amount = parseFloat(document.getElementById('income-amount').value);
    const category = document.getElementById('income-category').value;
    const date = document.getElementById('income-date').value;
    const paymentMethod = document.getElementById('income-payment-method').value;
    const description = document.getElementById('income-description').value.trim();

    if (!title || !Number.isFinite(amount) || amount <= 0 || !category || !date || !paymentMethod) {
        showToast('Please fill out all required income fields.', 'error');
        return;
    }

    addTransaction({
        id: Date.now() + Math.floor(Math.random() * 1000),
        title,
        amount,
        category,
        date,
        paymentMethod,
        description,
        type: 'income'
    });

    incomeForm.reset();
    if (incomeDateInput) incomeDateInput.value = getTodayISO();
    renderTransactions();
    showToast('Income added successfully.');
});

const expenseForm = document.querySelector('.expense-form');
const cancelExpense = document.querySelector('#cancelExpense');

cancelExpense?.addEventListener('click', () => {
    expenseForm?.reset();
    if (expenseDateInput) expenseDateInput.value = getTodayISO();
});

expenseForm?.addEventListener('submit', event => {
    event.preventDefault();

    const title = document.getElementById('expense-title').value.trim();
    const amount = parseFloat(document.getElementById('expense-amount').value);
    const category = document.getElementById('expense-category').value;
    const date = document.getElementById('expense-date').value;
    const paymentMethod = document.getElementById('expense-payment-method').value;
    const description = document.getElementById('expense-description').value.trim();

    if (!title || !Number.isFinite(amount) || amount <= 0 || !category || !date || !paymentMethod) {
        showToast('Please fill out all required expense fields.', 'error');
        return;
    }

    addTransaction({
        id: Date.now() + Math.floor(Math.random() * 1000),
        title,
        amount,
        category,
        date,
        paymentMethod,
        description,
        type: 'expense'
    });

    expenseForm.reset();
    if (expenseDateInput) expenseDateInput.value = getTodayISO();
    renderTransactions();
    showToast('Expense added successfully.');
});

const filterSearch = document.querySelector('#filterSearch');
const filterCategory = document.querySelector('#filterCategory');
const filterFrom = document.querySelector('#filterFrom');
const filterTo = document.querySelector('#filterTo');
const filterType = document.querySelector('#filterType');
const resetFiltersBtn = document.querySelector('#resetFiltersBtn');
const showMoreBtn = document.querySelector('#showMoreBtn');

let showAllTransactions = false;
const TRANSACTIONS_PER_PAGE = 7;

function getFilteredTransactions() {
    const query = (filterSearch?.value || '').trim().toLowerCase();
    const category = filterCategory?.value || 'all';
    const fromDate = filterFrom?.value || '';
    const toDate = filterTo?.value || '';
    const type = filterType?.value || 'all';

    return getTransactions()
        .filter(item => {
            if (type !== 'all' && item.type !== type) return false;
            if (category !== 'all' && item.category !== category) return false;
            if (fromDate && item.date < fromDate) return false;
            if (toDate && item.date > toDate) return false;
            if (query) {
                const haystack = `${item.title || ''} ${item.category || ''} ${item.description || ''} ${item.paymentMethod || ''}`.toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        })
        .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (Number(b.id) - Number(a.id)));
}

const editSection = document.querySelector('#edit-preview');
const editForm = document.querySelector('#editTransactionForm');
const editIdInput = document.querySelector('#edit-transaction-id');
const editTitleInput = document.querySelector('#edit-transaction-title');
const editAmountInput = document.querySelector('#edit-amount');
const editTypeSelect = document.querySelector('#edit-type');
const editCategorySelect = document.querySelector('#edit-category');
const editDateInput = document.querySelector('#edit-date');
const editPaymentMethodSelect = document.querySelector('#edit-payment-method');
const editDescriptionInput = document.querySelector('#edit-description');
const editFormKicker = document.querySelector('#editFormKicker');
const cancelEditBtn = document.querySelector('#cancelEditBtn');

function populateEditCategories(type, selectedCategory = '') {
    if (!editCategorySelect) return;
    const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    editCategorySelect.textContent = '';

    list.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        if (cat === selectedCategory) option.selected = true;
        editCategorySelect.appendChild(option);
    });

    if (selectedCategory && !list.includes(selectedCategory)) {
        const extra = document.createElement('option');
        extra.value = selectedCategory;
        extra.textContent = selectedCategory;
        extra.selected = true;
        editCategorySelect.appendChild(extra);
    }
}

function openEditTransaction(transaction) {
    if (!editSection || !transaction) return;

    editIdInput.value = transaction.id;
    editTitleInput.value = transaction.title || '';
    editAmountInput.value = transaction.amount || '';
    editTypeSelect.value = transaction.type === 'income' ? 'income' : 'expense';
    populateEditCategories(editTypeSelect.value, transaction.category);
    editDateInput.value = transaction.date || getTodayISO();
    editPaymentMethodSelect.value = transaction.paymentMethod || 'Other';
    editDescriptionInput.value = transaction.description || '';

    if (editFormKicker) {
        editFormKicker.textContent = `Editing ${transaction.type === 'income' ? 'income' : 'expense'}`;
        editFormKicker.className = `form-kicker ${transaction.type === 'expense' ? 'expense-kicker' : ''}`;
    }

    editSection.hidden = false;
    editSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    editTitleInput.focus();
}

function closeEditTransaction() {
    if (!editSection) return;
    editSection.hidden = true;
    editForm?.reset();
}

editTypeSelect?.addEventListener('change', () => {
    populateEditCategories(editTypeSelect.value, editCategorySelect.value);
});

cancelEditBtn?.addEventListener('click', closeEditTransaction);

editForm?.addEventListener('submit', event => {
    event.preventDefault();

    const id = editIdInput.value;
    const title = editTitleInput.value.trim();
    const amount = parseFloat(editAmountInput.value);
    const type = editTypeSelect.value;
    const category = editCategorySelect.value;
    const date = editDateInput.value;
    const paymentMethod = editPaymentMethodSelect.value;
    const description = editDescriptionInput.value.trim();

    if (!id || !title || !Number.isFinite(amount) || amount <= 0 || !category || !date || !paymentMethod) {
        showToast('Please fill out all required fields.', 'error');
        return;
    }

    const updated = updateTransaction({
        id,
        title,
        amount,
        type,
        category,
        date,
        paymentMethod,
        description
    });

    if (updated) {
        closeEditTransaction();
        renderTransactions();
        showToast('Transaction updated.');
    } else {
        showToast('Could not find that transaction.', 'error');
    }
});

function renderTransactions() {
    const tableBody = document.querySelector('#transactionTableBody');
    if (!tableBody) return;

    const filtered = getFilteredTransactions();
    const visibleItems = showAllTransactions
        ? filtered
        : filtered.slice(0, TRANSACTIONS_PER_PAGE);

    tableBody.textContent = '';

    if (visibleItems.length === 0) {
        const emptyRow = document.createElement('tr');
        const emptyCell = document.createElement('td');
        emptyCell.colSpan = 6;
        emptyCell.className = 'table-empty-cell';
        emptyCell.textContent = getTransactions().length === 0
            ? 'No transactions recorded yet. Add your first income or expense below.'
            : 'No transactions match your current filters.';
        emptyRow.appendChild(emptyCell);
        tableBody.appendChild(emptyRow);
    } else {
        visibleItems.forEach(transaction => {
            const row = document.createElement('tr');

            const dateCell = document.createElement('td');
            dateCell.dataset.label = 'Date';
            dateCell.textContent = transaction.date || '';

            const descCell = document.createElement('td');
            descCell.dataset.label = 'Description';
            const descWrap = document.createElement('div');
            const titleStrong = document.createTextNode(transaction.title || 'Untitled');
            descWrap.appendChild(titleStrong);
            if (transaction.description || transaction.paymentMethod) {
                const sub = document.createElement('span');
                sub.className = 'transaction-note-sub';
                const parts = [transaction.paymentMethod, transaction.description].filter(Boolean);
                sub.textContent = parts.join(' · ');
                descWrap.appendChild(sub);
            }
            descCell.appendChild(descWrap);

            const categoryCell = document.createElement('td');
            categoryCell.dataset.label = 'Category';
            categoryCell.textContent = transaction.category || 'Other';

            const typeCell = document.createElement('td');
            typeCell.dataset.label = 'Type';
            const typePill = document.createElement('span');
            const isIncome = transaction.type === 'income';
            typePill.className = `type-pill ${isIncome ? 'type-pill-income' : 'type-pill-expense'}`;
            typePill.textContent = isIncome ? 'Income' : 'Expense';
            typeCell.appendChild(typePill);

            const amountCell = document.createElement('td');
            amountCell.dataset.label = 'Amount';
            amountCell.className = isIncome ? 'transaction-amount-income' : 'transaction-amount-expense';
            amountCell.textContent = `${isIncome ? '+' : '-'}${currency(Number(transaction.amount) || 0)}`;

            const actionCell = document.createElement('td');
            actionCell.dataset.label = 'Actions';

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'text-action';
            editBtn.textContent = 'Edit';
            editBtn.addEventListener('click', () => openEditTransaction(transaction));

            const deleteBtn = document.createElement('button');
            deleteBtn.type = 'button';
            deleteBtn.className = 'text-action delete-action';
            deleteBtn.textContent = 'Delete';
            deleteBtn.addEventListener('click', () => {
                if (deleteTransaction(transaction.id)) {
                    if (String(editIdInput?.value) === String(transaction.id)) {
                        closeEditTransaction();
                    }
                    renderTransactions();
                    showToast('Transaction deleted.', 'info');
                }
            });

            actionCell.append(editBtn, deleteBtn);
            row.append(dateCell, descCell, categoryCell, typeCell, amountCell, actionCell);
            tableBody.appendChild(row);
        });
    }

    if (showMoreBtn) {
        if (filtered.length > TRANSACTIONS_PER_PAGE) {
            showMoreBtn.style.display = 'inline-flex';
            showMoreBtn.textContent = showAllTransactions ? 'Show Less' : `Show All (${filtered.length})`;
        } else {
            showMoreBtn.style.display = 'none';
        }
    }
}

showMoreBtn?.addEventListener('click', () => {
    showAllTransactions = !showAllTransactions;
    renderTransactions();
});

[filterSearch, filterCategory, filterFrom, filterTo, filterType].forEach(control => {
    control?.addEventListener('input', () => {
        showAllTransactions = false;
        renderTransactions();
    });
    control?.addEventListener('change', () => {
        showAllTransactions = false;
        renderTransactions();
    });
});

resetFiltersBtn?.addEventListener('click', () => {
    if (filterSearch) filterSearch.value = '';
    if (filterCategory) filterCategory.value = 'all';
    if (filterFrom) filterFrom.value = '';
    if (filterTo) filterTo.value = '';
    if (filterType) filterType.value = 'all';
    showAllTransactions = false;
    renderTransactions();
});

renderTransactions();
