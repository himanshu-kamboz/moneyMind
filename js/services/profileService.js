const PROFILE_KEY = 'userProfile';
const THEME_KEY = 'moneyMindTheme';
const THEME_MODE_PREF_KEY = 'moneyMindThemePref';

export function getSavedTheme() {
    const pref = localStorage.getItem(THEME_MODE_PREF_KEY) || 'manual';
    if (pref === 'system' && window.matchMedia) {
        return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    return localStorage.getItem(THEME_KEY) || 'dark';
}

export function getThemePreference() {
    return localStorage.getItem(THEME_MODE_PREF_KEY) || 'manual';
}

export function setTheme(theme, pref = 'manual') {
    localStorage.setItem(THEME_KEY, theme);
    localStorage.setItem(THEME_MODE_PREF_KEY, pref);
    applyTheme();
}

export function applyTheme() {
    const theme = getSavedTheme();
    document.documentElement.dataset.theme = theme;

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
        metaTheme.setAttribute('content', theme === 'light' ? '#F3F5F9' : '#0B0F17');
    }
    return theme;
}

export function getUserProfile() {
    try {
        const raw = localStorage.getItem(PROFILE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch (error) {
        console.error('Failed to read user profile:', error);
        return null;
    }
}

export function saveUserProfile(profile) {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function getInitials(fullName) {
    if (!fullName || !fullName.trim()) return 'MM';
    return fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0])
        .join('')
        .toUpperCase();
}

export function applyAvatarElement(el, profile) {
    if (!el) return;
    el.textContent = '';
    if (profile?.avatarUrl) {
        const img = document.createElement('img');
        img.src = profile.avatarUrl;
        img.alt = profile.fullName || 'Profile avatar';
        img.className = 'avatar-image';
        el.appendChild(img);
    } else {
        el.textContent = getInitials(profile?.fullName);
    }
}

export function syncProfileUI() {
    const profile = getUserProfile();
    const displayName = profile?.fullName?.trim() || 'Alex Morgan';

    const sidebarName = document.querySelector('#sidebarName');
    const sidebarAvatar = document.querySelector('#sidebarAvatar');
    const helloUser = document.querySelector('.helloUser');

    if (sidebarName) sidebarName.textContent = displayName;
    applyAvatarElement(sidebarAvatar, profile || { fullName: displayName });
    if (helloUser) helloUser.textContent = `Welcome, ${displayName}`;
}

export function showToast(message, variant = 'success') {
    let container = document.querySelector('.toast-stack');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-stack';
        container.setAttribute('aria-live', 'polite');
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `app-toast app-toast-${variant}`;
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('is-visible'));

    setTimeout(() => {
        toast.classList.remove('is-visible');
        setTimeout(() => toast.remove(), 220);
    }, 3200);
}
