const API_URL = window.location.origin;

function getUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

function setUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
    updateAuthLinks();
}

function logout() {
    localStorage.removeItem('user');
    window.location.href = '/';
}

function updateAuthLinks() {
    const authLinks = document.getElementById('authLinks');
    if (!authLinks) return;
    
    const user = getUser();
    const lang = localStorage.getItem('lang') || 'en';
    
    if (user) {
        const profileText = lang === 'en' ? 'Profile' : 'Profil';
        const logoutText = lang === 'en' ? 'Logout' : 'Wyloguj';
        const adminText = lang === 'en' ? 'Admin' : 'Admin';
        
        authLinks.innerHTML = `
            <a href="/profile.html">${profileText}</a>
            ${user.is_admin ? `<a href="/admin.html">${adminText}</a>` : ''}
            <a href="#" onclick="logout()">${logoutText}</a>
        `;
    } else {
        const loginText = lang === 'en' ? 'Login' : 'Zaloguj';
        const registerText = lang === 'en' ? 'Register' : 'Rejestracja';
        
        authLinks.innerHTML = `
            <a href="/login.html">${loginText}</a>
            <a href="/register.html">${registerText}</a>
        `;
    }
}

function performSearch() {
    const query = document.getElementById('searchInput').value.trim();
    if (query) {
        window.location.href = `/search.html?q=${encodeURIComponent(query)}`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    updateAuthLinks();
    
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
        searchInput.focus();
    }
});
