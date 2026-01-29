async function loadProfile() {
    const user = getUser();
    
    if (!user) {
        window.location.href = '/login.html';
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/users/profile/${user.id}/`);
        const profile = await response.json();
        
        const lang = localStorage.getItem('lang') || 'en';
        const profileDiv = document.getElementById('profileContent');
        
        profileDiv.innerHTML = `
            <div class="profile-header">
                <h2>${profile.nickname}</h2>
                <p>${profile.email}</p>
                <p>${lang === 'en' ? 'Member since' : 'Członek od'}: ${new Date(profile.created_at).toLocaleDateString()}</p>
            </div>
            
            <div class="detail-section">
                <h3>${lang === 'en' ? 'Favorites' : 'Ulubione'} (${profile.favorites.length})</h3>
                <div class="favorites-grid">
                    ${profile.favorites.length === 0 ? 
                        `<p>${lang === 'en' ? 'No favorites yet' : 'Brak ulubionych'}</p>` :
                        profile.favorites.map(fav => `
                            <div class="result-card" onclick="window.location.href='/detail.html?id=${fav.id}'">
                                <h3>${fav.name}</h3>
                                <p>${fav.text}</p>
                            </div>
                        `).join('')
                    }
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

document.addEventListener('DOMContentLoaded', loadProfile);
