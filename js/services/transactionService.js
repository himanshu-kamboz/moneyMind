const STORAGE_KEY = 'transactions';

export function getTransactions() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error('Failed to read transactions:', error);
        return [];
    }
}

export function saveTransactions(transactions) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

export function addTransaction(transaction) {
    const transactions = getTransactions();
    transactions.push(transaction);
    saveTransactions(transactions);
    return transaction;
}

export function updateTransaction(updatedTransaction) {
    const transactions = getTransactions();
    const index = transactions.findIndex(item => String(item.id) === String(updatedTransaction.id));
    if (index === -1) return false;
    transactions[index] = { ...transactions[index], ...updatedTransaction };
    saveTransactions(transactions);
    return true;
}

export function deleteTransaction(id) {
    const transactions = getTransactions();
    const filtered = transactions.filter(item => String(item.id) !== String(id));
    saveTransactions(filtered);
    return filtered.length !== transactions.length;
}

export function clearTransactions() {
    localStorage.removeItem(STORAGE_KEY);
}
