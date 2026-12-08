const AUTH_ACCOUNTS_KEY = 'moneyMindAccounts';
const AUTH_ACCOUNT_KEY = 'moneyMindAccount';
const REMEMBER_EMAIL_KEY = 'moneyMindRememberEmail';
const PROFILE_KEY = 'userProfile';
const THEME_KEY = 'moneyMindTheme';
const THEME_PREF_KEY = 'moneyMindThemePref';

(function applyInitialTheme() {
    const pref = localStorage.getItem(THEME_PREF_KEY) || 'manual';
    let theme = localStorage.getItem(THEME_KEY) || 'dark';
    if (pref === 'system' && window.matchMedia) {
        theme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    document.documentElement.dataset.theme = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
        metaTheme.setAttribute('content', theme === 'light' ? '#F3F5F9' : '#0B0F17');
    }
})();

const authShell = document.querySelector('#authShell');
const authStage = document.querySelector('#authStage');
const authHeaderCopy = document.querySelector('#authHeaderCopy');
const authEyebrow = document.querySelector('#authEyebrow');
const loginTitle = document.querySelector('#login-title');
const authIntro = document.querySelector('#authIntro');
const visualLabel = document.querySelector('#visualLabel');
const visualIndex = document.querySelector('#visualIndex');

const tabLogin = document.querySelector('#tabLogin');
const tabRegister = document.querySelector('#tabRegister');
const goToRegisterBtn = document.querySelector('#goToRegisterBtn');
const goToLoginBtn = document.querySelector('#goToLoginBtn');

const loginForm = document.querySelector('#loginForm');
const loginEmailInput = document.querySelector('#loginEmail');
const loginPasswordInput = document.querySelector('#loginPassword');
const rememberCheckbox = document.querySelector('#remember');
const forgotPasswordBtn = document.querySelector('#forgotPasswordBtn');
const loginFeedback = document.querySelector('#loginFeedback');

const registerForm = document.querySelector('#registerForm');
const registerFullNameInput = document.querySelector('#registerFullName');
const registerEmailInput = document.querySelector('#registerEmail');
const registerPasswordInput = document.querySelector('#registerPassword');
const registerConfirmInput = document.querySelector('#registerConfirmPassword');
const registerFeedback = document.querySelector('#registerFeedback');
const passwordStrength = document.querySelector('#passwordStrength');
const passwordStrengthText = document.querySelector('#passwordStrengthText');

let currentMode = 'login';
let isTransitioning = false;

function showFeedback(el, message, type = 'error') {
    if (!el) return;
    el.textContent = message;
    el.className = `auth-feedback is-${type}`;
    el.hidden = false;
    if (authStage) {
        authStage.style.height = 'auto';
    }
}

function clearFeedback(el) {
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
}

function getStoredAccounts() {
    const accounts = [];
    try {
        const listRaw = localStorage.getItem(AUTH_ACCOUNTS_KEY);
        if (listRaw) {
            const parsed = JSON.parse(listRaw);
            if (Array.isArray(parsed)) accounts.push(...parsed);
        }
        const legacyRaw = localStorage.getItem(AUTH_ACCOUNT_KEY);
        if (legacyRaw) {
            const legacy = JSON.parse(legacyRaw);
            if (legacy?.email && !accounts.some(acc => acc.email.toLowerCase() === legacy.email.toLowerCase())) {
                accounts.push(legacy);
            }
        }
    } catch {
        return [];
    }
    return accounts;
}

function saveRegisteredAccount(account) {
    const accounts = getStoredAccounts().filter(
        acc => acc.email.toLowerCase() !== account.email.toLowerCase()
    );
    accounts.push(account);
    localStorage.setItem(AUTH_ACCOUNTS_KEY, JSON.stringify(accounts));
    localStorage.setItem(AUTH_ACCOUNT_KEY, JSON.stringify(account));
}

function updateHeaderCopy(mode) {
    if (mode === 'register') {
        if (authEyebrow) authEyebrow.textContent = 'Start your ledger';
        if (loginTitle) loginTitle.textContent = 'Create account';
        if (authIntro) authIntro.textContent = 'Set up your personal MoneyMind workspace in seconds.';
        if (visualLabel) visualLabel.textContent = 'Built for calmer money habits';
        if (visualIndex) visualIndex.textContent = '02 / 02';
    } else {
        if (authEyebrow) authEyebrow.textContent = 'Your money, in focus';
        if (loginTitle) loginTitle.textContent = 'Welcome back';
        if (authIntro) authIntro.textContent = 'Sign in to your personal finance space.';
        if (visualLabel) visualLabel.textContent = 'Clarity for every next step';
        if (visualIndex) visualIndex.textContent = '01 / 02';
    }
}

function switchAuthMode(targetMode, { immediate = false } = {}) {
    if (targetMode === currentMode || isTransitioning) return;

    const toRegister = targetMode === 'register';
    const outgoing = toRegister ? loginForm : registerForm;
    const incoming = toRegister ? registerForm : loginForm;
    if (!outgoing || !incoming) return;

    currentMode = targetMode;
    clearFeedback(loginFeedback);
    clearFeedback(registerFeedback);

    if (authShell) authShell.dataset.mode = targetMode;

    tabLogin?.classList.toggle('is-active', !toRegister);
    tabLogin?.setAttribute('aria-selected', String(!toRegister));
    tabRegister?.classList.toggle('is-active', toRegister);
    tabRegister?.setAttribute('aria-selected', String(toRegister));

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (immediate || reducedMotion || !authStage) {
        outgoing.hidden = true;
        outgoing.classList.remove('is-active', 'is-leaving-left', 'is-leaving-right');
        incoming.hidden = false;
        incoming.classList.add('is-active');
        updateHeaderCopy(targetMode);
        return;
    }

    isTransitioning = true;
    const startHeight = outgoing.offsetHeight;
    authStage.style.height = `${startHeight}px`;

    if (authHeaderCopy) {
        authHeaderCopy.classList.add('is-switching');
        setTimeout(() => {
            updateHeaderCopy(targetMode);
            authHeaderCopy.classList.remove('is-switching');
        }, 160);
    } else {
        updateHeaderCopy(targetMode);
    }

    outgoing.classList.remove('is-active');
    outgoing.classList.add(toRegister ? 'is-leaving-left' : 'is-leaving-right');

    incoming.hidden = false;
    incoming.classList.remove('is-leaving-left', 'is-leaving-right', 'is-active');
    incoming.classList.add(toRegister ? 'is-entering-right' : 'is-entering-left');

    const endHeight = incoming.offsetHeight;

    requestAnimationFrame(() => {
        authStage.style.height = `${endHeight}px`;
        incoming.classList.remove('is-entering-right', 'is-entering-left');
        incoming.classList.add('is-active');
    });

    setTimeout(() => {
        outgoing.hidden = true;
        outgoing.classList.remove('is-leaving-left', 'is-leaving-right');
        authStage.style.height = 'auto';
        isTransitioning = false;

        if (toRegister) {
            registerFullNameInput?.focus();
        } else {
            loginEmailInput?.focus();
        }
    }, 370);
}

/* Password Visibility Toggles */
document.querySelectorAll('.password-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
        const targetId = btn.dataset.target;
        const input = document.getElementById(targetId);
        if (!input) return;

        const isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(isHidden));
        btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    });
});

/* Password Strength Meter */
function evaluatePasswordStrength(value) {
    if (!value) return { level: 0, label: 'Use at least 6 characters' };
    let score = 0;
    if (value.length >= 6) score += 1;
    if (value.length >= 8 && /[A-Z]/.test(value) && /[0-9]/.test(value)) score += 1;
    if (/[^A-Za-z0-9]/.test(value) || value.length >= 10) score += 1;

    if (value.length < 6) return { level: 1, label: 'Too short (min. 6 characters)' };
    if (score <= 1) return { level: 1, label: 'Weak — add numbers or uppercase' };
    if (score === 2) return { level: 2, label: 'Good password' };
    return { level: 3, label: 'Strong password' };
}

registerPasswordInput?.addEventListener('input', () => {
    const { level, label } = evaluatePasswordStrength(registerPasswordInput.value);
    if (passwordStrength) passwordStrength.dataset.level = String(level);
    if (passwordStrengthText) passwordStrengthText.textContent = label;
});

/* Tab & Prompt Listeners */
tabLogin?.addEventListener('click', () => switchAuthMode('login'));
tabRegister?.addEventListener('click', () => switchAuthMode('register'));
goToRegisterBtn?.addEventListener('click', () => switchAuthMode('register'));
goToLoginBtn?.addEventListener('click', () => switchAuthMode('login'));

/* Remembered Email */
const rememberedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY);
if (rememberedEmail && loginEmailInput) {
    loginEmailInput.value = rememberedEmail;
    if (rememberCheckbox) rememberCheckbox.checked = true;
}

/* Direct Register Route Support (?mode=register or #register) */
if (window.location.hash === '#register' || new URLSearchParams(window.location.search).get('mode') === 'register') {
    switchAuthMode('register', { immediate: true });
}

forgotPasswordBtn?.addEventListener('click', () => {
    const accounts = getStoredAccounts();
    if (accounts.length > 0) {
        const latest = accounts[accounts.length - 1];
        showFeedback(
            loginFeedback,
            `Saved account on this device: ${latest.email}. You can also register a new account anytime.`,
            'info'
        );
    } else {
        showFeedback(
            loginFeedback,
            'Demo credentials: admin@gmail.com / admin123 — or switch to Register to create your own account.',
            'info'
        );
    }
});

/* Sign In Submit */
loginForm?.addEventListener('submit', event => {
    event.preventDefault();
    clearFeedback(loginFeedback);

    const email = loginEmailInput.value.trim();
    const password = loginPasswordInput.value;

    if (!email || !loginEmailInput.checkValidity()) {
        showFeedback(loginFeedback, 'Please enter a valid email address.');
        loginEmailInput.focus();
        return;
    }

    if (!password || password.length < 4) {
        showFeedback(loginFeedback, 'Please enter your password (at least 4 characters).');
        loginPasswordInput.focus();
        return;
    }

    const accounts = getStoredAccounts();
    const matchedAccount = accounts.find(
        acc => acc.email.toLowerCase() === email.toLowerCase() && acc.password === password
    );
    const matchesDemo = email.toLowerCase() === 'admin@gmail.com' && password === 'admin123';

    if (!matchedAccount && !matchesDemo) {
        showFeedback(loginFeedback, 'Incorrect email or password. Try admin@gmail.com / admin123 or register a new account.');
        return;
    }

    if (rememberCheckbox?.checked) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email);
    } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
    }

    const activeProfile = matchedAccount
        ? {
            fullName: matchedAccount.fullName,
            email: matchedAccount.email,
            username: matchedAccount.username || matchedAccount.email.split('@')[0]
        }
        : {
            fullName: 'Rohan Mehta',
            email,
            username: 'rohanmehta'
        };

    const existingProfile = localStorage.getItem(PROFILE_KEY);
    if (!existingProfile || matchedAccount) {
        localStorage.setItem(PROFILE_KEY, JSON.stringify(activeProfile));
    }

    showFeedback(loginFeedback, 'Signed in! Opening your dashboard…', 'success');
    setTimeout(() => {
        window.location.href = './pages/dashboard.html';
    }, 320);
});

/* Register Submit */
registerForm?.addEventListener('submit', event => {
    event.preventDefault();
    clearFeedback(registerFeedback);

    const fullName = registerFullNameInput.value.trim();
    const email = registerEmailInput.value.trim();
    const password = registerPasswordInput.value;
    const confirmPassword = registerConfirmInput.value;

    if (!fullName || fullName.length < 2) {
        showFeedback(registerFeedback, 'Please enter your full name.');
        registerFullNameInput.focus();
        return;
    }

    if (!email || !registerEmailInput.checkValidity()) {
        showFeedback(registerFeedback, 'Please enter a valid email address.');
        registerEmailInput.focus();
        return;
    }

    if (password.length < 6) {
        showFeedback(registerFeedback, 'Password must be at least 6 characters long.');
        registerPasswordInput.focus();
        return;
    }

    if (password !== confirmPassword) {
        showFeedback(registerFeedback, 'Passwords do not match. Please re-enter.');
        registerConfirmInput.focus();
        return;
    }

    const existingAccounts = getStoredAccounts();
    if (existingAccounts.some(acc => acc.email.toLowerCase() === email.toLowerCase())) {
        showFeedback(registerFeedback, 'An account with this email already exists. Try signing in instead.');
        return;
    }

    const username = email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '') || 'user';
    const newAccount = {
        fullName,
        email,
        password,
        username,
        createdAt: new Date().toISOString()
    };

    saveRegisteredAccount(newAccount);
    localStorage.setItem(PROFILE_KEY, JSON.stringify({
        fullName,
        email,
        username
    }));
    localStorage.setItem(REMEMBER_EMAIL_KEY, email);

    showFeedback(registerFeedback, 'Account created! Launching your dashboard…', 'success');
    setTimeout(() => {
        window.location.href = './pages/dashboard.html';
    }, 420);
});
