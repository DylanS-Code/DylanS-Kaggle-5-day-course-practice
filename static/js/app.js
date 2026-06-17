// Global State
let allUpdates = [];
let filteredUpdates = [];
let activeCategory = 'all';

// DOM Elements
const updatesGrid = document.getElementById('updatesGrid');
const refreshBtn = document.getElementById('refreshBtn');
const refreshIcon = document.getElementById('refreshIcon');
const lastUpdatedText = document.getElementById('lastUpdated');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const categoryFilters = document.getElementById('categoryFilters');
const sortOrderSelect = document.getElementById('sortOrder');
const resultsCount = document.getElementById('resultsCount');

// Share Drawer Elements
const shareDrawer = document.getElementById('shareDrawer');
const shareDrawerOverlay = document.getElementById('shareDrawerOverlay');
const closeDrawerBtn = document.getElementById('closeDrawerBtn');
const previewBadge = document.getElementById('previewBadge');
const previewDate = document.getElementById('previewDate');
const previewTextContent = document.getElementById('previewTextContent');
const tweetTextarea = document.getElementById('tweetTextarea');
const tweetBtn = document.getElementById('tweetBtn');
const charCountLabel = document.getElementById('charCountLabel');
const progressCircle = document.querySelector('.progress-ring__circle');
const hashtagPills = document.querySelectorAll('.hashtag-pill');

// Progress Ring Configuration
const circleRadius = progressCircle.r.baseVal.value;
const circleCircumference = circleRadius * 2 * Math.PI;

// Initialize Progress Ring
progressCircle.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
progressCircle.style.strokeDashoffset = circleCircumference;

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    fetchUpdates();
    setupFilters();
    setupSearch();
    setupDrawer();
    setupHashtags();
});

// Fetch Updates from backend API
async function fetchUpdates(forceRefresh = false) {
    try {
        setLoadingState(true);
        const url = forceRefresh ? '/api/updates?refresh=true' : '/api/updates';
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Server returned status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.status === 'error') {
            throw new Error(data.message);
        }
        
        allUpdates = data.updates || [];
        
        // Show success/warning toast
        if (forceRefresh) {
            if (data.status === 'warning') {
                showToast(data.message, 'warning');
            } else {
                showToast('Release notes successfully refreshed!', 'success');
            }
        }
        
        // Update Timestamp
        const now = new Date();
        lastUpdatedText.textContent = `Last updated: ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        
        // Render
        filterAndSortUpdates();
        
    } catch (error) {
        console.error('Error fetching updates:', error);
        showToast(`Error: ${error.message}`, 'error');
        if (allUpdates.length === 0) {
            showEmptyState('Error loading feed', 'Could not retrieve data from the release notes server.');
        }
    } finally {
        setLoadingState(false);
    }
}

// Set Loading & Spinner State
function setLoadingState(isLoading) {
    if (isLoading) {
        refreshBtn.disabled = true;
        refreshIcon.classList.add('spinning');
        // If grid is empty, show skeletons
        if (allUpdates.length === 0) {
            showSkeletons();
        }
    } else {
        refreshBtn.disabled = false;
        refreshIcon.classList.remove('spinning');
    }
}

// Show Skeletons during load
function showSkeletons() {
    updatesGrid.innerHTML = `
        <div class="skeleton-card card">
            <div class="skeleton-header">
                <div class="skeleton-pill"></div>
                <div class="skeleton-date"></div>
            </div>
            <div class="skeleton-body">
                <div class="skeleton-line full"></div>
                <div class="skeleton-line partial-80"></div>
                <div class="skeleton-line partial-60"></div>
            </div>
            <div class="skeleton-footer"><div class="skeleton-btn"></div></div>
        </div>
        <div class="skeleton-card card">
            <div class="skeleton-header">
                <div class="skeleton-pill"></div>
                <div class="skeleton-date"></div>
            </div>
            <div class="skeleton-body">
                <div class="skeleton-line full"></div>
                <div class="skeleton-line partial-80"></div>
                <div class="skeleton-line partial-60"></div>
            </div>
            <div class="skeleton-footer"><div class="skeleton-btn"></div></div>
        </div>
    `;
}

// Setup Filters functionality
function setupFilters() {
    refreshBtn.addEventListener('click', () => fetchUpdates(true));
    
    // Category click
    categoryFilters.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;
        
        // Set active state
        document.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
        pill.classList.add('active');
        
        activeCategory = pill.dataset.category;
        filterAndSortUpdates();
    });
    
    // Sort change
    sortOrderSelect.addEventListener('change', filterAndSortUpdates);
}

// Setup Search box functionality
function setupSearch() {
    searchInput.addEventListener('input', () => {
        if (searchInput.value.trim() !== '') {
            clearSearchBtn.style.display = 'block';
        } else {
            clearSearchBtn.style.display = 'none';
        }
        filterAndSortUpdates();
    });
    
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        clearSearchBtn.style.display = 'none';
        searchInput.focus();
        filterAndSortUpdates();
    });
}

// Filter and Sort Main Logic
function filterAndSortUpdates() {
    const query = searchInput.value.toLowerCase().trim();
    
    filteredUpdates = allUpdates.filter(update => {
        // Filter by Category
        if (activeCategory !== 'all' && update.type !== activeCategory) {
            return false;
        }
        
        // Filter by Search Query
        if (query) {
            const inText = update.text.toLowerCase().includes(query);
            const inDate = update.date.toLowerCase().includes(query);
            const inType = update.type.toLowerCase().includes(query);
            return inText || inDate || inType;
        }
        
        return true;
    });
    
    // Sort
    const order = sortOrderSelect.value;
    filteredUpdates.sort((a, b) => {
        const dateA = new Date(a.updated || a.date);
        const dateB = new Date(b.updated || b.date);
        return order === 'desc' ? dateB - dateA : dateA - dateB;
    });
    
    // Render Results count
    resultsCount.textContent = `Showing ${filteredUpdates.length} update${filteredUpdates.length !== 1 ? 's' : ''}`;
    
    renderUpdates(filteredUpdates);
}

// Render parsed updates list to the grid
function renderUpdates(updates) {
    if (updates.length === 0) {
        showEmptyState('No updates found', 'Try adjusting your search criteria or selecting a different category.');
        return;
    }
    
    updatesGrid.innerHTML = '';
    
    updates.forEach(update => {
        const card = document.createElement('article');
        card.className = 'update-card card';
        card.id = `card-${update.id}`;
        
        // Type Badge styling class
        let badgeClass = 'badge-general';
        const typeLower = update.type.toLowerCase();
        if (typeLower.includes('feature')) badgeClass = 'badge-feature';
        else if (typeLower.includes('announcement')) badgeClass = 'badge-announcement';
        else if (typeLower.includes('issue')) badgeClass = 'badge-issue';
        else if (typeLower.includes('breaking')) badgeClass = 'badge-breaking';
        
        card.innerHTML = `
            <div class="card-header">
                <div class="badge-wrapper">
                    <span class="update-badge ${badgeClass}">${update.type}</span>
                </div>
                <time class="update-date" datetime="${update.updated}">
                    <i class="fa-regular fa-calendar-days"></i>
                    ${update.date}
                </time>
            </div>
            
            <div class="card-content">
                ${update.html}
            </div>
            
            <div class="card-actions">
                <button class="btn btn-share" data-id="${update.id}">
                    <i class="fa-brands fa-x-twitter"></i>
                    <span>Share on X</span>
                </button>
            </div>
        `;
        
        // Add Event Listener to share button
        const shareBtn = card.querySelector('.btn-share');
        shareBtn.addEventListener('click', () => openComposer(update));
        
        updatesGrid.appendChild(card);
    });
}

// Show Empty State Screen
function showEmptyState(title, description) {
    updatesGrid.innerHTML = `
        <div class="empty-state card" style="grid-column: 1 / -1;">
            <div class="empty-icon">
                <i class="fa-solid fa-folder-open"></i>
            </div>
            <h3>${title}</h3>
            <p>${description}</p>
        </div>
    `;
}

// Setup Tweet Drawer
function setupDrawer() {
    closeDrawerBtn.addEventListener('click', closeComposer);
    shareDrawerOverlay.addEventListener('click', closeComposer);
    
    // Textarea input count
    tweetTextarea.addEventListener('input', updateCharCount);
    
    // Open Twitter intent on click
    tweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        const encodedText = encodeURIComponent(text);
        const url = `https://twitter.com/intent/tweet?text=${encodedText}`;
        window.open(url, '_blank', 'noopener,noreferrer');
        closeComposer();
        showToast('Redirected to X composer!', 'success');
    });
}

// Open Composer Drawer & Pre-fill fields
function openComposer(update) {
    previewBadge.className = 'preview-badge';
    // Style badge in preview
    const typeLower = update.type.toLowerCase();
    if (typeLower.includes('feature')) previewBadge.style.color = 'var(--color-feature)';
    else if (typeLower.includes('announcement')) previewBadge.style.color = 'var(--color-announcement)';
    else if (typeLower.includes('issue')) previewBadge.style.color = 'var(--color-issue)';
    else if (typeLower.includes('breaking')) previewBadge.style.color = 'var(--color-breaking)';
    else previewBadge.style.color = 'var(--text-secondary)';
    
    previewBadge.textContent = update.type;
    previewDate.textContent = update.date;
    previewTextContent.textContent = update.text;
    
    // Pre-populate tweet composition
    const formattedDate = update.date;
    const updateType = update.type;
    
    // Simple text formatting: remove double spaces, line breaks, truncate text body
    let cleanText = update.text
        .replace(/\s+/g, ' ')
        .trim();
        
    // Generate text template
    const prefix = `📢 BigQuery Update | ${updateType} (${formattedDate}):\n`;
    const tagString = `\n\n#BigQuery #GCP #GoogleCloud`;
    
    // Max available space in tweet for body content
    const maxBodyLen = 280 - prefix.length - tagString.length - 4; // safety gap
    if (cleanText.length > maxBodyLen) {
        cleanText = cleanText.substring(0, maxBodyLen - 3) + '...';
    }
    
    tweetTextarea.value = `${prefix}${cleanText}${tagString}`;
    
    // Sync hashtag pills active states
    hashtagPills.forEach(pill => {
        const tag = pill.dataset.tag;
        if (tweetTextarea.value.includes(tag)) {
            pill.classList.add('active');
        } else {
            pill.classList.remove('active');
        }
    });
    
    updateCharCount();
    
    // Show drawer
    shareDrawerOverlay.classList.add('active');
    shareDrawer.classList.add('active');
    document.body.style.overflow = 'hidden'; // Lock background scrolling
}

// Close Composer Drawer
function closeComposer() {
    shareDrawerOverlay.classList.remove('active');
    shareDrawer.classList.remove('active');
    document.body.style.overflow = '';
}

// Handle Hashtags clicking inside Drawer
function setupHashtags() {
    hashtagPills.forEach(pill => {
        pill.addEventListener('click', () => {
            const tag = pill.dataset.tag;
            let currentText = tweetTextarea.value;
            
            if (pill.classList.contains('active')) {
                // Remove Hashtag
                pill.classList.remove('active');
                // Regex matches tag with optional surrounding spaces
                const regex = new RegExp(`\\s*${tag}\\b`, 'g');
                currentText = currentText.replace(regex, '').trim();
            } else {
                // Add Hashtag
                pill.classList.add('active');
                if (currentText.trim() === '') {
                    currentText = tag;
                } else {
                    currentText = `${currentText} ${tag}`;
                }
            }
            
            tweetTextarea.value = currentText;
            updateCharCount();
        });
    });
}

// Update Character counts & progress circle indicators
function updateCharCount() {
    const len = tweetTextarea.value.length;
    const limit = 280;
    const remaining = limit - len;
    
    charCountLabel.textContent = remaining;
    
    // Color warnings
    if (remaining < 0) {
        charCountLabel.className = 'char-count warning';
        tweetBtn.disabled = true;
        progressCircle.style.stroke = 'var(--color-breaking)';
    } else if (remaining <= 30) {
        charCountLabel.className = 'char-count warning';
        tweetBtn.disabled = false;
        progressCircle.style.stroke = 'var(--color-issue)';
    } else {
        charCountLabel.className = 'char-count';
        tweetBtn.disabled = len === 0;
        progressCircle.style.stroke = 'var(--primary)';
    }
    
    // Calculate progress ring
    const percentage = Math.min((len / limit) * 100, 100);
    const strokeOffset = circleCircumference - (percentage / 100) * circleCircumference;
    progressCircle.style.strokeDashoffset = strokeOffset;
}

// Show Smooth Toast Notification
function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toastContainer');
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'fa-solid fa-circle-check';
    if (type === 'error') icon = 'fa-solid fa-circle-exclamation';
    if (type === 'warning') icon = 'fa-solid fa-triangle-exclamation';
    
    toast.innerHTML = `
        <i class="toast-icon ${icon}"></i>
        <span class="toast-msg">${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Slide out after 3.5s
    setTimeout(() => {
        toast.classList.add('toast-out');
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 3500);
}
