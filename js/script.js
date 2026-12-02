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

const authForm = document.querySelector('#authForm');
const loginTitle = document.querySelector('#login-title');
const authIntro = document.querySelector('#authIntro');
const fullNameField = document.querySelector('#fullNameField');
const fullNameInput = document.querySelector('#fullName');
const emailInput = document.querySelector('#email');
const passwordInput = document.querySelector('#password');
const rememberCheckbox = document.querySelector('#remember');
const loginOptions = document.querySelector('#loginOptions');
const forgotPasswordBtn = document.querySelector('#forgotPasswordBtn');
const authFeedback = document.querySelector('#authFeedback');
const authSubmitBtn = document.querySelector('#authSubmitBtn');
const authPromptText = document.querySelector('#authPromptText');
const toggleAuthModeBtn = document.querySelector('#toggleAuthMode');

let isSignUpMode = false;

function showFeedback(message, type = 'error') {
    if (!authFeedback) return;
    authFeedback.textContent = message;
    authFeedback.className = `auth-feedback ${type === 'info' ? 'is-info' : 'is-error'}`;
    authFeedback.hidden = false;
}

function clearFeedback() {
    if (!authFeedback) return;
    authFeedback.hidden = true;
    authFeedback.textContent = '';
}

function getStoredAccount() {
    try {
        const raw = localStorage.getItem(AUTH_ACCOUNT_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function setAuthMode(signUp) {
    isSignUpMode = signUp;
    clearFeedback();

    if (fullNameField) fullNameField.hidden = !signUp;
    if (loginOptions) loginOptions.hidden = signUp;

    if (signUp) {
        if (loginTitle) loginTitle.textContent = 'Create account';
        if (authIntro) authIntro.textContent = 'Set up your personal MoneyMind workspace.';
        if (authSubmitBtn) authSubmitBtn.innerHTML = 'Create Account <span aria-hidden="true">→</span>';
        if (authPromptText) authPromptText.textContent = 'Already have an account?';
        if (toggleAuthModeBtn) toggleAuthModeBtn.textContent = 'Sign In';
        if (passwordInput) passwordInput.setAttribute('autocomplete', 'new-password');
        fullNameInput?.focus();
    } else {
        if (loginTitle) loginTitle.textContent = 'Welcome back';
        if (authIntro) authIntro.textContent = 'Sign in to your personal finance space.';
        if (authSubmitBtn) authSubmitBtn.innerHTML = 'Sign In <span aria-hidden="true">→</span>';
        if (authPromptText) authPromptText.textContent = "Don't have an account?";
        if (toggleAuthModeBtn) toggleAuthModeBtn.textContent = 'Sign Up';
        if (passwordInput) passwordInput.setAttribute('autocomplete', 'current-password');
        emailInput?.focus();
    }
}

const rememberedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY);
if (rememberedEmail && emailInput) {
    emailInput.value = rememberedEmail;
    if (rememberCheckbox) rememberCheckbox.checked = true;
}

toggleAuthModeBtn?.addEventListener('click', () => {
    setAuthMode(!isSignUpMode);
});

forgotPasswordBtn?.addEventListener('click', () => {
    const account = getStoredAccount();
    if (account) {
        showFeedback(`Hint: Your saved account email is ${account.email}. You can also sign up with a new account anytime.`, 'info');
    } else {
        showFeedback('Demo credentials: admin@gmail.com / admin123 — or click Sign Up to create your own account.', 'info');
    }
});

authForm?.addEventListener('submit', event => {
    event.preventDefault();
    clearFeedback();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !emailInput.checkValidity()) {
        showFeedback('Please enter a valid email address.');
        emailInput.focus();
        return;
    }

    if (!password || password.length < 4) {
        showFeedback('Password must be at least 4 characters long.');
        passwordInput.focus();
        return;
    }

    if (isSignUpMode) {
        const fullName = fullNameInput.value.trim();
        if (!fullName) {
            showFeedback('Please enter your full name.');
            fullNameInput.focus();
            return;
        }

        const username = email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '') || 'user';
        localStorage.setItem(AUTH_ACCOUNT_KEY, JSON.stringify({
            fullName,
            email,
            password
        }));
        localStorage.setItem(PROFILE_KEY, JSON.stringify({
            fullName,
            email,
            username
        }));
        localStorage.setItem(REMEMBER_EMAIL_KEY, email);
        window.location.href = './pages/dashboard.html';
        return;
    }

    const savedAccount = getStoredAccount();
    const matchesDemo = email.toLowerCase() === 'admin@gmail.com' && password === 'admin123';
    const matchesSaved = savedAccount &&
        email.toLowerCase() === savedAccount.email.toLowerCase() &&
        password === savedAccount.password;

    if (matchesSaved || matchesDemo) {
        if (rememberCheckbox?.checked) {
            localStorage.setItem(REMEMBER_EMAIL_KEY, email);
        } else {
            localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }

        if (!localStorage.getItem(PROFILE_KEY)) {
            const defaultName = matchesSaved ? savedAccount.fullName : 'Alex Morgan';
            localStorage.setItem(PROFILE_KEY, JSON.stringify({
                fullName: defaultName,
                email,
                username: email.split('@')[0]
            }));
        }

        window.location.href = './pages/dashboard.html';
    } else {
        showFeedback('Incorrect email or password. Try admin@gmail.com / admin123 or create a new account.');
    }
});
