function switchLanguage() {
    const currentLang = localStorage.getItem('lang') || 'en';
    const newLang = currentLang === 'en' ? 'pl' : 'en';
    localStorage.setItem('lang', newLang);
    applyLanguage(newLang);
    updateAuthLinks();
}

function applyLanguage(lang) {
    document.querySelectorAll('[data-' + lang + ']').forEach(el => {
        el.textContent = el.getAttribute('data-' + lang);
    });
    
    document.querySelectorAll('[data-placeholder-' + lang + ']').forEach(el => {
        el.placeholder = el.getAttribute('data-placeholder-' + lang);
    });
    
    const langSwitch = document.querySelector('.lang-switch');
    if (langSwitch) {
        langSwitch.innerHTML = lang === 'en' ? '<span class="lang-en">PL</span>' : '<span class="lang-pl">EN</span>';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const savedLang = localStorage.getItem('lang') || 'en';
    applyLanguage(savedLang);
});
