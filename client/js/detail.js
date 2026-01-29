let currentLocation = null;
let currentPageIndex = 0;

async function loadLocationDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');

    if (!id) {
        window.location.href = '/';
        return;
    }

    const user = typeof getUser === 'function' ? getUser() : null;
    const userId = user ? user.id : '';

    try {
        const response = await fetch(`${API_URL}/api/locations/${id}/?user_id=${userId}`);
        const location = await response.json();

        currentLocation = location;
        currentPageIndex = 0;

        const lang = localStorage.getItem('lang') || 'en';
        const detailDiv = document.getElementById('locationDetail');

        const favoriteBtn = user ? `
            <button class="favorite-btn ${location.is_favorite ? 'active' : ''}" onclick="toggleFavorite()">
                ${location.is_favorite ? '❤️ ' : '🤍 '}
                ${lang === 'en'
                    ? (location.is_favorite ? 'Remove from Favorites' : 'Add to Favorites')
                    : (location.is_favorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych')}
            </button>
        ` : '';

        const pdfBlock = `
            <div class="detail-section pdf-section">
                <h3>${lang === 'en'
                    ? 'Historical Document Page'
                    : 'Strona z dokumentu historycznego'}</h3>

                <div class="pdf-navigation">
                    <button id="prevPageBtn" onclick="prevPdfPage()">⬅</button>
                    <span id="pageIndicator"></span>
                    <button id="nextPageBtn" onclick="nextPdfPage()">➡</button>
                </div>

                <div id="pdfPageContainer"
                     style="text-align:center;background:#f5f5f5;padding:20px;border-radius:8px;">
                </div>
            </div>
        `;

        detailDiv.innerHTML = `
            <div class="detail-section">
                <h3>${location.name}</h3>
                ${favoriteBtn}
            </div>

            ${pdfBlock}

            <div class="detail-section">
                <h3>${lang === 'en' ? 'Description' : 'Opis'}</h3>
                <p>${location.text}</p>
            </div>

                        <div class="detail-section comments-section">
                <h3>${lang === 'en' ? 'Comments' : 'Komentarze'}</h3>
                ${user ? `
                    <form class="comment-form" onsubmit="addComment(event)">
                        <textarea id="commentText" placeholder="${lang === 'en' ? 'Write a comment...' : 'Napisz komentarz...'}" required></textarea>
                        <button type="submit" class="btn-primary">${lang === 'en' ? 'Add Comment' : 'Dodaj komentarz'}</button>
                    </form>
                ` : `<p>${lang === 'en' ? 'Please login to comment' : 'Zaloguj się, aby komentować'}</p>`}

                <div id="comments">
                    ${location.comments.map(c => {
                        const availableEmojis = ['👍', '❤️', '😊', '😮', '🎉', '🙏'];
                        const reactionsHtml = availableEmojis.map(emoji => {
                            const count = c.reactions && c.reactions[emoji] ? c.reactions[emoji] : 0;
                            const isActive = c.user_reactions && c.user_reactions.includes(emoji);
                            const activeClass = isActive ? 'active' : '';
                            return `
                                <button class="reaction-btn ${activeClass}"
                                        onclick="toggleReaction(${c.id}, '${emoji}')"
                                        ${!user ? 'disabled' : ''}>
                                    ${emoji} ${count > 0 ? count : ''}
                                </button>
                            `;
                        }).join('');

                        return `
                            <div class="comment">
                                <div class="comment-author">${c.user}</div>
                                <div class="comment-text">${c.text}</div>
                                <div class="comment-date">${new Date(c.created_at).toLocaleString()}</div>
                                <div class="comment-reactions">
                                    ${reactionsHtml}
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;

        if (location.pages && location.pages.length > 0) {
            loadCurrentPage();
        } else {
            document.getElementById('pdfPageContainer').innerHTML =
                `<p style="color:#888;text-align:center;">
                    ${lang === 'en'
                        ? 'No page references available'
                        : 'Brak odniesień do stron'}
                 </p>`;
        }

    } catch (error) {
        console.error('Error loading location:', error);
    }
}

function loadCurrentPage() {
    if (!currentLocation || !currentLocation.pages.length) return;
    loadPdfPage(currentLocation.pages[currentPageIndex]);
    updatePdfNavigation();
}

async function loadPdfPage(pageData) {
    if (!pageData) return;

    const pdfPage = pageData.pdf_page;
    const pdfContainer = document.getElementById('pdfPageContainer');
    const lang = localStorage.getItem('lang') || 'en';

    if (!pdfContainer || !pdfPage) {
        pdfContainer.innerHTML = `
            <p style="color:#888;text-align:center;">
                ${lang === 'en'
                    ? 'Historical document unavailable'
                    : 'Dokument historyczny niedostępny'}
            </p>`;
        return;
    }

    pdfContainer.innerHTML = `
        <p style="color:#666;">
            ${lang === 'en' ? 'Loading page…' : 'Ładowanie strony…'}
        </p>`;

    try {
        const response = await fetch(
            `${API_URL}/api/locations/pdf-page/?page=${pdfPage}`
        );
        const blob = await response.blob();
        const imageUrl = URL.createObjectURL(blob);

        const bboxes = pageData.bboxes || [];
        pdfContainer.innerHTML = '';

        if (bboxes.length > 0) {
            for (let i = 0; i < bboxes.length; i++) {
                const bbox = bboxes[i];
                const bboxArray = bbox.split(' ');

                const canvas = await cropImageByBBox(
                    imageUrl,
                    bboxArray,
                    30
                );

                const label = document.createElement('div');
                label.textContent = `Fragment ${i + 1}`;
                label.style.fontSize = '0.85em';
                label.style.color = '#666';
                label.style.margin = '10px 0 6px';

                canvas.style.display = 'block';
                canvas.style.maxWidth = '100%';
                canvas.style.border = '1px solid #ddd';
                canvas.style.borderRadius = '4px';
                canvas.style.marginBottom = '20px';

                pdfContainer.appendChild(label);
                pdfContainer.appendChild(canvas);
            }
        } else {
            const img = document.createElement('img');
            img.src = imageUrl;
            img.style.width = '100%';
            img.style.border = '1px solid #ddd';
            img.style.borderRadius = '4px';
            pdfContainer.appendChild(img);
        }

        const fullPageBtn = document.createElement('button');
        fullPageBtn.textContent =
            lang === 'en' ? 'Load full page' : 'Pokaż całą stronę';

        fullPageBtn.style.marginTop = '10px';
        fullPageBtn.style.padding = '6px 12px';
        fullPageBtn.style.cursor = 'pointer';

        fullPageBtn.onclick = () => openPdfModal(imageUrl);

        pdfContainer.appendChild(fullPageBtn);

    } catch (err) {
        console.error(err);
        pdfContainer.innerHTML = `
            <p style="color:#888;text-align:center;">
                ${lang === 'en'
                    ? 'Failed to load document'
                    : 'Nie udało się załadować dokumentu'}
            </p>`;
    }
}

function openPdfModal(imageUrl) {
    const modal = document.getElementById('pdfModal');
    const img = document.getElementById('pdfModalImage');

    img.src = imageUrl;
    modal.style.display = 'block';
}

function closePdfModal() {
    const modal = document.getElementById('pdfModal');
    const img = document.getElementById('pdfModalImage');

    img.src = '';
    modal.style.display = 'none';
}

function updatePdfNavigation() {
    const indicator = document.getElementById('pageIndicator');
    const prevBtn = document.getElementById('prevPageBtn');
    const nextBtn = document.getElementById('nextPageBtn');

    if (!indicator || !currentLocation) return;

    const total = currentLocation.pages.length;
    const page = currentLocation.pages[currentPageIndex];

    indicator.textContent =
        `Page ${page.logical_page} (${currentPageIndex + 1}/${total})`;

    prevBtn.disabled = currentPageIndex === 0;
    nextBtn.disabled = currentPageIndex === total - 1;
}

function prevPdfPage() {
    if (currentPageIndex > 0) {
        currentPageIndex--;
        loadCurrentPage();
    }
}

function nextPdfPage() {
    if (currentPageIndex < currentLocation.pages.length - 1) {
        currentPageIndex++;
        loadCurrentPage();
    }
}

function cropImageByBBox(imageUrl, bbox, padding = 20) {
    return new Promise((resolve) => {
        const img = new Image();

        img.onload = () => {
            let [x1, y1, x2, y2] = bbox.map(Number);

            x1 -= padding;
            y1 -= padding;
            x2 += padding;
            y2 += padding;

            x1 = Math.max(0, x1);
            y1 = Math.max(0, y1);
            x2 = Math.min(img.width, x2);
            y2 = Math.min(img.height, y2);

            const sw = x2 - x1;
            const sh = y2 - y1;

            if (sw <= 0 || sh <= 0) {
                console.warn('Invalid bbox after clamp, showing full page');
                const fallback = document.createElement('canvas');
                fallback.width = img.width;
                fallback.height = img.height;
                fallback.getContext('2d').drawImage(img, 0, 0);
                resolve(fallback);
                return;
            }

            const canvas = document.createElement('canvas');
            canvas.width = sw;
            canvas.height = sh;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(
                img,
                x1, y1, sw, sh,
                0, 0, sw, sh
            );

            resolve(canvas);
        };

        img.src = imageUrl;
    });
}

async function addComment(event) {
    event.preventDefault();

    const user = getUser();
    if (!user) return;

    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    const text = document.getElementById('commentText').value.trim();

    if (!text) return;

    try {
        const response = await fetch(`${API_URL}/api/locations/${id}/comment/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.id, text: text })
        });

        if (response.ok) {
            document.getElementById('commentText').value = '';
            loadLocationDetail();
        }
    } catch (error) {
        console.error('Error adding comment:', error);
    }
}

async function toggleReaction(commentId, emoji) {
    const user = getUser();
    if (!user) return;

    try {
        const response = await fetch(`${API_URL}/api/locations/comment/${commentId}/reaction/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.id, emoji: emoji })
        });

        if (response.ok) {
            loadLocationDetail();
        }
    } catch (error) {
        console.error('Error toggling reaction:', error);
    }
}

async function toggleFavorite() {
    const user = getUser();
    if (!user) return;

    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');

    const isFavorite = currentLocation.is_favorite;
    const method = isFavorite ? 'DELETE' : 'POST';

    try {
        const response = await fetch(`${API_URL}/api/locations/${id}/favorite/`, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.id })
        });

        if (response.ok) {
            currentLocation.is_favorite = !isFavorite;
            loadLocationDetail();
        }
    } catch (error) {
        console.error('Error toggling favorite:', error);
    }
}

document.addEventListener('DOMContentLoaded', loadLocationDetail);
document.addEventListener('DOMContentLoaded', () => {
    const closeBtn = document.getElementById('closePdfModal');
    if (closeBtn) {
        closeBtn.addEventListener('click', closePdfModal);
    }
});