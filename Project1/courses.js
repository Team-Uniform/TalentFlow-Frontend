// ── DATA ──
let courses = [];

function getAccessToken() {
    return localStorage.getItem('access') || localStorage.getItem('access_token');
}

async function fetchCourses() {
    try {
        const token = getAccessToken();
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
        const response = await fetch('https://truemind.onrender.com/api/v1/courses/', { headers });
        if (!response.ok) throw new Error('Failed to fetch courses');
        
        const data = await response.json();
        const apiCourses = data.results || data;
        
        courses = apiCourses.map(c => {
            let thumbUrl = c.thumbnail || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=400&q=80';
            if (thumbUrl.startsWith('/')) {
                thumbUrl = 'https://truemind.onrender.com' + thumbUrl;
            }
            return {
                id: c.id,
                title: c.title,
                status: c.status || 'published',
                lessons: c.duration_hours || 0,
                thumb: thumbUrl,
                alt: c.title.split(' ')[0],
                is_enrolled: c.is_enrolled || false
            };
        });
        renderCourses();
    } catch (error) {
        console.error('Error fetching courses:', error);
    }
}

let currentFilter = 'all';
let currentSearch = '';
let isSortedAsc = true;

// ── INIT ──
document.addEventListener('DOMContentLoaded', () => {
    initFilters();
    initSearch();
    initSort();
    initAddModal();
    initMobileMenu();
    fetchCourses();
});

// ── FILTER ──
function initFilters() {
    const buttons = document.querySelectorAll('.filter-btn');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderCourses();
        });
    });
}

// ── SEARCH ──
function initSearch() {
    const input = document.querySelector('.search-wrap input');
    input.addEventListener('input', (e) => {
        currentSearch = e.target.value.toLowerCase().trim();
        renderCourses();
    });
}

// ── SORT ──
function initSort() {
    const btn = document.querySelector('.sort-btn');
    const arrow = btn.querySelector('svg path');
    btn.addEventListener('click', () => {
        isSortedAsc = !isSortedAsc;
        arrow.style.transform = isSortedAsc ? 'rotate(0deg)' : 'rotate(180deg)';
        renderCourses();
    });
}

// ── RENDER ──
function renderCourses() {
    const grid = document.querySelector('.course-grid');
    let filtered = courses.filter(c => {
        const matchesFilter = currentFilter === 'all' || c.status === currentFilter;
        const matchesSearch = c.title.toLowerCase().includes(currentSearch);
        return matchesFilter && matchesSearch;
    });

    filtered.sort((a, b) => {
        const cmp = a.title.localeCompare(b.title);
        return isSortedAsc ? cmp : -cmp;
    });

    grid.innerHTML = filtered.map((c, i) => `
        <div class="course-card" style="animation-delay: ${i * 80}ms">
            <div class="course-thumb">
                <img src="${c.thumb}" alt="${c.alt}">
            </div>
            <div class="course-info">
                <p class="course-title">${c.title}</p>
                <div class="course-meta">
                    <span class="dot ${c.status}"></span>
                    <span>${capitalize(c.status)} • ${c.lessons} Lessons</span>
                </div>
            </div>
            <button class="arrow-btn" onclick="enrollCourse(${c.id}, ${c.is_enrolled})" title="${c.is_enrolled ? 'Already Enrolled' : 'Enroll in Course'}">
                ${c.is_enrolled ? 
                '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="green"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>' : 
                '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>'}
            </button>
        </div>
    `).join('');
}

async function enrollCourse(courseId, isEnrolled) {
    if (isEnrolled) {
        alert('You are already enrolled in this course!');
        return;
    }

    try {
        const token = getAccessToken();
        if (!token) {
            alert('Please login to enroll!');
            return;
        }

        const response = await fetch(`https://truemind.onrender.com/api/v1/courses/${courseId}/enroll/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errData = await response.json();
            alert(errData.detail || 'Failed to enroll');
            return;
        }

        alert('Successfully enrolled!');
        fetchCourses(); // refresh the list to update enrollment status
    } catch (error) {
        console.error('Enrollment error:', error);
        alert('An error occurred during enrollment.');
    }
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// ── ADD COURSE MODAL ──
function initAddModal() {
    const modal = document.getElementById('add-course-modal');
    if (!modal) return;

    const addBtn = document.querySelector('.add-btn');
    const form = document.getElementById('add-course-form');
    const closeBtn = modal.querySelector('.close-btn');
    const cancelBtn = modal.querySelector('.cancel-btn');

    addBtn.addEventListener('click', () => modal.classList.add('open'));
    closeBtn.addEventListener('click', () => modal.classList.remove('open'));
    cancelBtn.addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        courses.push({
            title: fd.get('title'),
            status: fd.get('status'),
            lessons: parseInt(fd.get('lessons')) || 0,
            thumb: fd.get('thumb') || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=400&q=80',
            alt: fd.get('title').split(' ')[0]
        });
        renderCourses();
        modal.classList.remove('open');
        form.reset();
    });
}

// ── MOBILE MENU ──
function initMobileMenu() {
    const hamburger = document.querySelector('.hamburger-btn');
    const overlay = document.querySelector('.sidebar-overlay');
    const sidebar = document.querySelector('.sidebar');
    if (!hamburger || !overlay) return;

    hamburger.addEventListener('click', () => {
        sidebar.classList.add('mobile-open');
        document.body.style.overflow = 'hidden';
    });
    overlay.addEventListener('click', () => {
        sidebar.classList.remove('mobile-open');
        document.body.style.overflow = '';
    });
}