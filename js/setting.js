import {
    getTransactions,
    saveTransactions,
    clearTransactions
} from "./services/transactionService.js";
import {
    applyTheme,
    getSavedTheme,
    getThemePreference,
    setTheme,
    getUserProfile,
    saveUserProfile,
    applyAvatarElement,
    syncProfileUI,
    showToast
} from "./services/profileService.js";

applyTheme();
syncProfileUI();

/* Profile Settings */
const profileSection = document.querySelector('#profile');
if (profileSection) {
    const fullNameInput = document.querySelector('#profileFullName');
    const emailInput = document.querySelector('#profileEmail');
    const usernameInput = document.querySelector('#profileUsername');
    const editButton = document.querySelector('#profileEditBtn');
    const profileNameEl = document.querySelector('#settingsProfileName');
    const settingsAvatarEl = document.querySelector('#settingsAvatar');
    const changePhotoBtn = document.querySelector('#changePhotoBtn');
    const avatarFileInput = document.querySelector('#avatarFileInput');

    const defaultProfile = {
        fullName: fullNameInput?.value || 'Rohan Mehta',
        email: emailInput?.value || 'rohan.mehta@example.com',
        username: usernameInput?.value || 'rohanmehta'
    };

    function getActiveProfile() {
        return getUserProfile() || defaultProfile;
    }

    function renderProfile() {
        const profile = getActiveProfile();
        if (fullNameInput) fullNameInput.value = profile.fullName || '';
        if (emailInput) emailInput.value = profile.email || '';
        if (usernameInput) usernameInput.value = profile.username || '';
        if (profileNameEl) profileNameEl.textContent = profile.fullName || 'User';
        applyAvatarElement(settingsAvatarEl, profile);
        syncProfileUI();
    }

    function setEditing(editing) {
        [fullNameInput, emailInput, usernameInput].forEach(input => {
            if (input) input.readOnly = !editing;
        });
        if (editButton) {
            editButton.textContent = editing ? 'Save Profile' : 'Edit Profile';
        }
        if (editing) fullNameInput?.focus();
    }

    editButton?.addEventListener('click', () => {
        const isEditing = editButton.textContent.trim() === 'Save Profile';
        if (!isEditing) {
            setEditing(true);
            return;
        }

        const fullName = fullNameInput.value.trim();
        const email = emailInput.value.trim();
        const username = usernameInput.value.trim();

        if (!fullName || !email || !username) {
            showToast('Please fill in all profile fields.', 'error');
            return;
        }
        if (!emailInput.checkValidity()) {
            showToast('Please enter a valid email address.', 'error');
            return;
        }

        const current = getActiveProfile();
        saveUserProfile({
            ...current,
            fullName,
            email,
            username
        });
        renderProfile();
        setEditing(false);
        showToast('Profile updated successfully.');
    });

    changePhotoBtn?.addEventListener('click', () => avatarFileInput?.click());

    avatarFileInput?.addEventListener('change', () => {
        const file = avatarFileInput.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            showToast('Please select an image file.', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const size = 128;
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                const minSide = Math.min(img.width, img.height);
                const sx = (img.width - minSide) / 2;
                const sy = (img.height - minSide) / 2;
                ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

                const avatarUrl = canvas.toDataURL('image/jpeg', 0.82);
                const current = getActiveProfile();
                saveUserProfile({ ...current, avatarUrl });
                renderProfile();
                showToast('Profile photo updated.');
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
        avatarFileInput.value = '';
    });

    renderProfile();
    setEditing(false);
}

/* Appearance Settings */
const modeRadios = document.querySelectorAll('input[name="color-mode"]');
const themePrefSelect = document.querySelector('#themePreference');

function syncAppearanceControls() {
    const activeTheme = localStorage.getItem('moneyMindTheme') || getSavedTheme();
    const pref = getThemePreference();

    modeRadios.forEach(radio => {
        radio.checked = radio.value === activeTheme;
        radio.disabled = pref === 'system';
    });
    if (themePrefSelect) themePrefSelect.value = pref;
}

modeRadios.forEach(radio => {
    radio.addEventListener('change', () => {
        if (!radio.checked) return;
        const pref = themePrefSelect?.value || 'manual';
        setTheme(radio.value, pref);
        showToast(`Switched to ${radio.value} mode.`, 'info');
    });
});

themePrefSelect?.addEventListener('change', () => {
    const pref = themePrefSelect.value;
    const selectedRadio = Array.from(modeRadios).find(r => r.checked);
    const theme = selectedRadio?.value || 'dark';
    setTheme(theme, pref);
    syncAppearanceControls();
    showToast('Theme preference updated.', 'info');
});

syncAppearanceControls();

/* Data Management */
const exportDataBtn = document.querySelector('#exportDataBtn');
const importDataBtn = document.querySelector('#importDataBtn');
const importFileInput = document.querySelector('#importFileInput');
const loadSampleBtn = document.querySelector('#loadSampleBtn');
const clearDataBtn = document.querySelector('#clearDataBtn');
const deleteAccountBtn = document.querySelector('#deleteAccountBtn');

const clearDataDialog = document.querySelector('#clearDataDialog');
const cancelClearBtn = document.querySelector('#cancelClearBtn');
const confirmClearBtn = document.querySelector('#confirmClearBtn');

const deleteAccountDialog = document.querySelector('#deleteAccountDialog');
const cancelDeleteBtn = document.querySelector('#cancelDeleteBtn');
const confirmDeleteBtn = document.querySelector('#confirmDeleteBtn');

exportDataBtn?.addEventListener('click', () => {
    const payload = {
        exportedAt: new Date().toISOString(),
        profile: getUserProfile(),
        transactions: getTransactions()
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `moneymind-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Financial data exported.');
});

importDataBtn?.addEventListener('click', () => importFileInput?.click());

importFileInput?.addEventListener('change', async () => {
    const file = importFileInput.files?.[0];
    if (!file) return;

    try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const importedList = Array.isArray(parsed) ? parsed : parsed?.transactions;

        if (!Array.isArray(importedList)) {
            showToast('Invalid backup file format.', 'error');
            return;
        }

        const validItems = importedList.filter(item =>
            item &&
            typeof item.title === 'string' &&
            Number.isFinite(Number(item.amount)) &&
            typeof item.date === 'string' &&
            (item.type === 'income' || item.type === 'expense')
        );

        const existing = getTransactions();
        const existingIds = new Set(existing.map(item => String(item.id)));
        const merged = [...existing];

        validItems.forEach((item, index) => {
            const normalizedId = item.id ?? (Date.now() + index);
            if (!existingIds.has(String(normalizedId))) {
                merged.push({ ...item, id: normalizedId, amount: Number(item.amount) });
                existingIds.add(String(normalizedId));
            }
        });

        saveTransactions(merged);
        showToast(`Imported ${merged.length - existing.length} transactions.`);
    } catch {
        showToast('Could not parse the selected JSON file.', 'error');
    } finally {
        importFileInput.value = '';
    }
});

function buildSampleTransactions() {
    const now = new Date();
    const samples = [];
    let nextId = Date.now();

    const expenseTemplates = [
        { title: 'Apartment rent', amount: 18000, category: 'Housing', paymentMethod: 'Bank transfer', day: 2 },
        { title: 'Weekly groceries', amount: 3450, category: 'Food & dining', paymentMethod: 'Card', day: 5 },
        { title: 'Metro & cab rides', amount: 1480, category: 'Transport', paymentMethod: 'Card', day: 8 },
        { title: 'Cafe & dinner out', amount: 1920, category: 'Food & dining', paymentMethod: 'Cash', day: 12 },
        { title: 'Pharmacy & checkup', amount: 1650, category: 'Health', paymentMethod: 'Card', day: 16 },
        { title: 'Clothing & home', amount: 3200, category: 'Shopping', paymentMethod: 'Card', day: 20 },
        { title: 'Electricity & Wi-Fi', amount: 2150, category: 'Housing', paymentMethod: 'Bank transfer', day: 24 }
    ];

    for (let offset = 5; offset >= 0; offset--) {
        const refDate = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        const y = refDate.getFullYear();
        const m = String(refDate.getMonth() + 1).padStart(2, '0');
        const maxDay = new Date(y, refDate.getMonth() + 1, 0).getDate();
        const limitDay = offset === 0 ? Math.min(now.getDate(), maxDay) : maxDay;

        samples.push({
            id: nextId++,
            title: 'Monthly salary',
            amount: 72000 + (5 - offset) * 1500,
            category: 'Salary',
            date: `${y}-${m}-01`,
            paymentMethod: 'Bank transfer',
            description: 'Primary monthly payroll',
            type: 'income'
        });

        if (offset % 2 === 0) {
            samples.push({
                id: nextId++,
                title: 'Freelance UI sprint',
                amount: 12500,
                category: 'Freelance',
                date: `${y}-${m}-${String(Math.min(14, limitDay)).padStart(2, '0')}`,
                paymentMethod: 'Bank transfer',
                description: 'Client milestone payout',
                type: 'income'
            });
        }

        expenseTemplates.forEach((tpl, idx) => {
            if (tpl.day > limitDay) return;
            const variance = ((offset + idx) % 3 - 1) * 250;
            samples.push({
                id: nextId++,
                title: tpl.title,
                amount: Math.max(400, tpl.amount + variance),
                category: tpl.category,
                date: `${y}-${m}-${String(tpl.day).padStart(2, '0')}`,
                paymentMethod: tpl.paymentMethod,
                description: '',
                type: 'expense'
            });
        });
    }

    return samples;
}

loadSampleBtn?.addEventListener('click', () => {
    const existing = getTransactions();
    const samples = buildSampleTransactions();
    saveTransactions([...existing, ...samples]);
    showToast(`Added ${samples.length} sample transactions across 6 months.`);
});

clearDataBtn?.addEventListener('click', () => {
    if (clearDataDialog?.showModal) {
        clearDataDialog.showModal();
    } else {
        clearTransactions();
        showToast('All transactions cleared.', 'info');
    }
});

cancelClearBtn?.addEventListener('click', () => clearDataDialog?.close());

confirmClearBtn?.addEventListener('click', () => {
    clearTransactions();
    clearDataDialog?.close();
    showToast('All transactions cleared.', 'info');
});

deleteAccountBtn?.addEventListener('click', () => {
    if (deleteAccountDialog?.showModal) {
        deleteAccountDialog.showModal();
    }
});

cancelDeleteBtn?.addEventListener('click', () => deleteAccountDialog?.close());

confirmDeleteBtn?.addEventListener('click', () => {
    clearTransactions();
    localStorage.removeItem('userProfile');
    localStorage.removeItem('moneyMindAccount');
    localStorage.removeItem('moneyMindAccounts');
    localStorage.removeItem('moneyMindRememberEmail');
    deleteAccountDialog?.close();
    window.location.href = '../index.html';
});
