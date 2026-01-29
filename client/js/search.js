async function loadSearchResults() {
    const urlParams = new URLSearchParams(window.location.search);
    const query = urlParams.get('q') || '';
    
    document.getElementById('searchInput').value = query;
    
    try {
        let searchUrl = `${API_URL}/api/locations/search/`;
        if (query) searchUrl += `?q=${encodeURIComponent(query)}`;
        
        const response = await fetch(searchUrl);
        const data = await response.json();
        
        const resultsDiv = document.getElementById('results');
        const lang = localStorage.getItem('lang') || 'en';
        
        if (data.results.length === 0) {
            resultsDiv.innerHTML = `<p style="text-align: center; padding: 3rem;" data-en="No results found" data-pl="Nie znaleziono wyników">${lang === 'en' ? 'No results found' : 'Nie znaleziono wyników'}</p>`;
            return;
        }
        
        resultsDiv.innerHTML = data.results.map(location => {
            return `
                <div class="result-card" onclick="window.location.href='/detail.html?id=${location.id}'">
                    <h3>${location.name}</h3>
                    <p>${location.text}</p>
                </div>
            `;
        }).join('');
        
        applyLanguage(lang);
    } catch (error) {
        console.error('Error loading search results:', error);
    }
}

function performSearch() {
    const query = document.getElementById('searchInput').value.trim();
    window.location.href = `/search.html?q=${encodeURIComponent(query)}`;
}

async function liveSearch() {
    const query = document.getElementById('searchInput').value.trim();
    const resultsDiv = document.getElementById('results');
    const lang = localStorage.getItem('lang') || 'en';
    
    try {
        let searchUrl = `${API_URL}/api/locations/search/`;
        if (query) {
            searchUrl += `?q=${encodeURIComponent(query)}`;
        }
        
        const response = await fetch(searchUrl);
        const data = await response.json();
        console.log('RAW DATA:', data);

        
        if (data.results.length === 0) {
            resultsDiv.innerHTML = `<p style="text-align: center; padding: 3rem;" data-en="No results found" data-pl="Nie znaleziono wyników">${lang === 'en' ? 'No results found' : 'Nie znaleziono wyników'}</p>`;
            return;
        }
        
        resultsDiv.innerHTML = data.results.map(location => {
            return `
                <div class="result-card" onclick="window.location.href='/detail.html?id=${location.id}'">
                    <h3>${location.name}</h3>
                    <p>${location.text}</p>
                </div>
            `;
        }).join('');
        
        applyLanguage(lang);
    } catch (error) {
        console.error('Error during live search:', error);
    }
}

function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    
    if (searchInput) {
        searchInput.addEventListener('input', liveSearch);
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadSearchResults();
    setupSearch();
});
