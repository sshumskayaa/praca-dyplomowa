async function checkAdminAccess() {
    const user = getUser();
    
    if (!user || !user.is_admin) {
        window.location.href = '/';
        return false;
    }
    
    return true;
}

async function loadStats() {
    const user = getUser();
    
    try {
        const response = await fetch(`${API_URL}/api/users/admin/stats/?user_id=${user.id}`);
        const stats = await response.json();
        
        const lang = localStorage.getItem('lang') || 'en';
        const statsDiv = document.getElementById('stats');
        
        statsDiv.innerHTML = `
            <div class="stat-card">
                <h3>${stats.total_users}</h3>
                <p>${lang === 'en' ? 'Total Users' : 'Użytkownicy'}</p>
            </div>
            <div class="stat-card">
                <h3>${stats.total_locations}</h3>
                <p>${lang === 'en' ? 'Locations' : 'Lokalizacje'}</p>
            </div>
            <div class="stat-card">
                <h3>${stats.total_comments}</h3>
                <p>${lang === 'en' ? 'Comments' : 'Komentarze'}</p>
            </div>
            <div class="stat-card">
                <h3>${stats.total_favorites}</h3>
                <p>${lang === 'en' ? 'Favorites' : 'Ulubione'}</p>
            </div>
            <div class="stat-card">
                <h3>${stats.blocked_users}</h3>
                <p>${lang === 'en' ? 'Blocked' : 'Zablokowani'}</p>
            </div>
        `;
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadUsers() {
    const user = getUser();
    
    try {
        const response = await fetch(`${API_URL}/api/users/admin/users/?user_id=${user.id}`);
        const data = await response.json();
        
        const lang = localStorage.getItem('lang') || 'en';
        const usersDiv = document.getElementById('usersTable');
        
        usersDiv.innerHTML = `
            <div class="data-table">
                <table>
                    <thead>
                        <tr>
                            <th>${lang === 'en' ? 'Nickname' : 'Nick'}</th>
                            <th>${lang === 'en' ? 'Email' : 'E-mail'}</th>
                            <th>${lang === 'en' ? 'Favorites' : 'Ulubione'}</th>
                            <th>${lang === 'en' ? 'Comments' : 'Komentarze'}</th>
                            <th>${lang === 'en' ? 'Status' : 'Status'}</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.users.map(u => `
                            <tr onclick="showUserDetail(${u.id})">
                                <td>${u.nickname}</td>
                                <td>${u.email}</td>
                                <td>${u.favorites_count}</td>
                                <td>${u.comments_count}</td>
                                <td>${u.is_blocked ? '🔒' : '✅'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

async function showUserDetail(userId) {
    const user = getUser();
    
    try {
        const response = await fetch(`${API_URL}/api/users/admin/users/${userId}/?user_id=${user.id}`);
        const targetUser = await response.json();
        
        const lang = localStorage.getItem('lang') || 'en';
        const modalBody = document.getElementById('modalBody');
        
        modalBody.innerHTML = `
            <h2>${targetUser.nickname}</h2>
            <p><strong>${lang === 'en' ? 'Email' : 'E-mail'}:</strong> ${targetUser.email}</p>
            <p><strong>${lang === 'en' ? 'Status' : 'Status'}:</strong> ${targetUser.is_blocked ? (lang === 'en' ? 'Blocked' : 'Zablokowany') : (lang === 'en' ? 'Active' : 'Aktywny')}</p>
            
            <h3>${lang === 'en' ? 'Favorites' : 'Ulubione'} (${targetUser.favorites.length})</h3>
            ${targetUser.favorites.map(f => `<p>• ${f.name}</p>`).join('') || `<p>${lang === 'en' ? 'No favorites' : 'Brak ulubionych'}</p>`}
            
            <h3>${lang === 'en' ? 'Comments' : 'Komentarze'} (${targetUser.comments.length})</h3>
            ${targetUser.comments.map(c => `<div class="comment"><strong>${c.location_name}</strong><p>${c.text}</p></div>`).join('') || `<p>${lang === 'en' ? 'No comments' : 'Brak komentarzy'}</p>`}
            
            <button class="btn-action btn-block" onclick="blockUser(${userId})">
                ${targetUser.is_blocked ? (lang === 'en' ? 'Unblock' : 'Odblokuj') : (lang === 'en' ? 'Block' : 'Zablokuj')}
            </button>
        `;
        
        openModal();
    } catch (error) {
        console.error('Error loading user details:', error);
    }
}

async function blockUser(userId) {
    const user = getUser();
    
    try {
        const response = await fetch(`${API_URL}/api/users/admin/users/${userId}/block/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.id })
        });
        
        if (response.ok) {
            closeModal();
            loadUsers();
            loadStats();
        }
    } catch (error) {
        console.error('Error blocking user:', error);
    }
}

async function loadLocations(query = '') {
    const user = getUser();
    if (!user) return;

    try {
        let url = `${API_URL}/api/users/admin/locations/?user_id=${user.id}`;
        if (query) {
            url += `&q=${encodeURIComponent(query)}`;
        }

        const response = await fetch(url);
        const data = await response.json();

        const lang = localStorage.getItem('lang') || 'en';
        const locationsDiv = document.getElementById('locationsTable');

        if (!data.locations || data.locations.length === 0) {
            locationsDiv.innerHTML = `
                <p style="padding:1rem;">
                    ${lang === 'en' ? 'No locations found' : 'Brak lokalizacji'}
                </p>
            `;
            return;
        }

        locationsDiv.innerHTML = `
            <div class="data-table">
                <table>
                    <thead>
                        <tr>
                            <th>${lang === 'en' ? 'Name' : 'Nazwa'}</th>
                            <th>${lang === 'en' ? 'Description' : 'Opis'}</th>
                            <th>${lang === 'en' ? 'Location' : 'Lokalizacja'}</th>
                            <th>${lang === 'en' ? 'Actions' : 'Akcje'}</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.locations.map(loc => `
                            <tr>
                                <td>${loc.name}</td>
                                <td>${loc.text}</td>
                                <td>${loc.district || ''}</td>
                                <td>
                                    <button class="btn-action btn-edit"
                                            onclick="editLocation(${loc.id})">
                                        ${lang === 'en' ? 'Edit' : 'Edytuj'}
                                    </button>
                                    <button class="btn-action btn-delete"
                                            onclick="deleteLocation(${loc.id})">
                                        ${lang === 'en' ? 'Delete' : 'Usuń'}
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    } catch (error) {
        console.error('Error loading locations:', error);
    }
}


function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    event.target.classList.add('active');
    document.getElementById(tab + 'Tab').classList.add('active');
    
    if (tab === 'users' && !document.getElementById('usersTable').innerHTML) {
        loadUsers();
    } else if (tab === 'locations' && !document.getElementById('locationsTable').innerHTML) {
        loadLocations();
    }
}

function showAddLocationModal() {
    const lang = localStorage.getItem('lang') || 'en';
    const modalBody = document.getElementById('modalBody');

    modalBody.innerHTML = `
        <h2>${lang === 'en' ? 'Add Location' : 'Dodaj lokalizację'}</h2>

        <form onsubmit="createLocation(event)">

            <div class="form-group">
                <label>Name</label>
                <input id="locationName" required>
            </div>

            <div class="form-group">
                <label>Description</label>
                <textarea id="locationText" required></textarea>
            </div>

            <div class="form-group">
                <label>District</label>
                <input id="locationDistrict">
            </div>

            <h3>Fragments</h3>
            <div id="fragmentsContainer"></div>

            <button type="button" class="btn-primary" onclick="addFragment()">➕ Add fragment</button>

            <br><br>
            <button type="submit" class="btn-primary">Create</button>
        </form>
    `;

    openModal();
}

async function createLocation(event) {
    event.preventDefault();
    const user = getUser();

    const fragments = Array.from(
        document.querySelectorAll('.fragment-row')
    )
    .map(row => ({
        page: Number(row.querySelector('.frag-page').value),
        bbox: row.querySelector('.frag-bbox').value.trim()
    }))
    .filter(f => !isNaN(f.page) && f.bbox);

    const payload = {
        user_id: user.id,
        name: document.getElementById('locationName').value,
        text: document.getElementById('locationText').value,
        district: document.getElementById('locationDistrict').value,
        fragments: fragments
    };

    const res = await fetch(
        `${API_URL}/api/users/admin/locations/add/`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }
    );

    if (res.ok) {
        closeModal();
        loadLocations();
    } else {
        alert('Error creating location');
    }
}

async function addLocation(event) {
    event.preventDefault();
    const user = getUser();

    const locationData = {
        user_id: user.id,
        name: document.getElementById('locationName').value,
        text: document.getElementById('locationDescription').value,
        district: document.getElementById('locationAddress').value
    };

    try {
        const response = await fetch(`${API_URL}/api/users/admin/locations/add/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(locationData)
        });

        if (response.ok) {
            closeModal();
            loadLocations();
            loadStats();
        }
    } catch (error) {
        console.error('Error adding location:', error);
    }
}

async function editLocation(locationId) {
    const user = getUser();

    const response = await fetch(`${API_URL}/api/locations/${locationId}/`);
    const location = await response.json();

    const lang = localStorage.getItem('lang') || 'en';
    const modalBody = document.getElementById('modalBody');

    const fragments = [];

    (location.pages || []).forEach(p => {
        (p.bboxes || []).forEach(b => {
            fragments.push({
                page: p.logical_page,
                bbox: b
            });
        });
    });

    modalBody.innerHTML = `
        <h2>${lang === 'en' ? 'Edit Location' : 'Edytuj lokalizację'}</h2>

        <form onsubmit="updateLocation(event, ${locationId})">

            <div class="form-group">
                <label>Name</label>
                <input id="locationName" value="${location.name}" required>
            </div>

            <div class="form-group">
                <label>Description</label>
                <textarea id="locationText" required>${location.text}</textarea>
            </div>

            <div class="form-group">
                <label>District</label>
                <input id="locationDistrict" value="${location.district || ''}">
            </div>

            <h3>Fragments</h3>
            <div id="fragmentsContainer"></div>

            <button type="button" class="btn-primary" onclick="addFragment()">➕ Add fragment</button>

            <br><br>
            <button type="submit" class="btn-primary">Save</button>
        </form>
    `;

    openModal();

    fragments.forEach(f => addFragment(f.page, f.bbox));
}

function addFragment(page = '', bbox = '') {
    const container = document.getElementById('fragmentsContainer');

    const row = document.createElement('div');
    row.className = 'fragment-row';
    row.style.display = 'flex';
    row.style.gap = '10px';
    row.style.marginBottom = '8px';

    row.innerHTML = `
        <input type="number" class="frag-page" placeholder="Page" value="${page}" required>
        <input type="text" class="frag-bbox" placeholder="x1 y1 x2 y2" value="${bbox}" required>
        <button type="button" class="btn-primary" onclick="this.parentElement.remove()">✕</button>
    `;

    container.appendChild(row);
}


async function updateLocation(event, locationId) {
    event.preventDefault();
    const user = getUser();

    const fragments = Array.from(
        document.querySelectorAll('.fragment-row')
    ).map(row => ({
        page: parseInt(row.querySelector('.frag-page').value),
        bbox: row.querySelector('.frag-bbox').value.trim()
    }));

    const payload = {
        user_id: user.id,
        name: document.getElementById('locationName').value,
        text: document.getElementById('locationText').value,
        district: document.getElementById('locationDistrict').value,
        fragments: fragments
    };

    const res = await fetch(
        `${API_URL}/api/users/admin/locations/${locationId}/edit/`,
        {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }
    );

    if (res.ok) {
        closeModal();
        loadLocations();
    } else {
        alert('Error saving location');
    }
}


async function deleteLocation(locationId) {
    const user = getUser();
    const lang = localStorage.getItem('lang') || 'en';
    
    if (!confirm(lang === 'en' ? 'Are you sure you want to delete this location?' : 'Czy na pewno chcesz usunąć tę lokalizację?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/users/admin/locations/${locationId}/delete/`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.id })
        });
        
        if (response.ok) {
            loadLocations();
            loadStats();
        }
    } catch (error) {
        console.error('Error deleting location:', error);
    }
}

function openModal() {
    document.getElementById('modal').classList.add('active');
}

function closeModal() {
    document.getElementById('modal').classList.remove('active');
}

function setupAdminLocationSearch() {
    const input = document.getElementById('adminLocationSearch');
    if (!input) return;

    input.addEventListener('input', () => {
        const query = input.value.trim();
        loadLocations(query);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    setupAdminLocationSearch();
});


document.addEventListener('DOMContentLoaded', async () => {
    if (await checkAdminAccess()) {
        loadStats();
        loadUsers();
    }
});
