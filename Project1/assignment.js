// ── DATA ──
let courses = []; // To be fetched
let assignments = [];
let currentFilter = 'all';
let currentSearch = '';
let sortField = 'title';
let isSortAsc = true;

function getAccessToken() {
    return localStorage.getItem('access_token') || localStorage.getItem('access');
}

async function fetchCourses() {
    try {
        const token = getAccessToken();
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
        const res = await fetch('https://truemind.onrender.com/api/v1/courses/my-courses/', { headers });
        if(res.ok) {
            const data = await res.json();
            courses = data.results || data;
            populateCourseDropdown();
        }
    } catch(e) { console.error(e); }
}

async function fetchAssignments() {
    try {
        const token = getAccessToken();
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
        const res = await fetch('https://truemind.onrender.com/api/v1/assignments/my-assignments/', { headers });
        if (res.ok) {
            const data = await res.json();
            const apiData = data.results || data;
            assignments = apiData.map(a => ({
                id: a.id,
                title: a.title,
                course: a.course?.title || a.course,
                dueDate: a.due_date || new Date().toISOString(),
                status: new Date(a.due_date) < new Date() ? 'returned' : 'active' // just mocking status based on date
            }));
            renderAssignments();
        }
    } catch (e) { console.error(e); }
}

// ── INIT ──
document.addEventListener('DOMContentLoaded', () => {
    initFilters();
    initSearch();
    initSort();
    initAddModal();
    initMobileMenu();
    fetchCourses();
    fetchAssignments();
});

// ── FILTER ──
function initFilters() {
    const buttons = document.querySelectorAll('.filter-btn');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderAssignments();
        });
    });
}

// ── SEARCH ──
function initSearch() {
    const input = document.querySelector('.search-wrap input');
    input.addEventListener('input', (e) => {
        currentSearch = e.target.value.toLowerCase().trim();
        renderAssignments();
    });
}

// ── SORT ──
function initSort() {
    const btn = document.querySelector('.sort-btn');
    const arrow = btn.querySelector('svg path');
    btn.addEventListener('click', () => {
        const fields = ['title', 'course', 'dueDate', 'status'];
        const currentIdx = fields.indexOf(sortField);
        sortField = fields[(currentIdx + 1) % fields.length];
        isSortAsc = sortField === 'title' ? true : isSortAsc; // reset direction on field change
        arrow.style.transform = sortField === 'title' ? (isSortAsc ? 'rotate(0deg)' : 'rotate(180deg)') : 'rotate(0deg)';
        renderAssignments();
    });
}

// ── RENDER ──
function renderAssignments() {
    const tbody = document.querySelector('.assignments-tbody');
    let filtered = assignments.filter(a => {
        const matchesFilter = currentFilter === 'all' || a.status === currentFilter;
        const matchesSearch = a.title.toLowerCase().includes(currentSearch) ||
                               a.course.toLowerCase().includes(currentSearch) ||
                               a.status.toLowerCase().includes(currentSearch);
        return matchesFilter && matchesSearch;
    });

    filtered.sort((a, b) => {
        let valA = a[sortField];
        let valB = b[sortField];
        if (sortField === 'dueDate') {
            valA = new Date(valA);
            valB = new Date(valB);
        }
        if (valA < valB) return isSortAsc ? -1 : 1;
        if (valA > valB) return isSortAsc ? 1 : -1;
        return 0;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = '';
        document.querySelector('.empty-state').style.display = 'flex';
        return;
    }

    document.querySelector('.empty-state').style.display = 'none';
    tbody.innerHTML = filtered.map((a, i) => `
        <tr style="animation: fadeIn 0.3s ease ${i * 50}ms forwards; opacity: 0">
            <td><strong>${a.title}</strong></td>
            <td>${a.course}</td>
            <td>${formatDate(a.dueDate)}</td>
            <td><span class="status-badge ${a.status.toLowerCase()}">${capitalize(a.status)}</span></td>
            <td class="actions">
                <button class="action-btn delete" onclick="deleteAssignment(${a.id}, '${a.title}')">Delete</button>
            </td>
        </tr>
    `).join('');
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// ── ADD ASSIGNMENT MODAL ──
function initAddModal() {
    const modal = document.getElementById('add-assignment-modal');
    if (!modal) return;

    const addBtns = document.querySelectorAll('.add-btn, .create-btn');
    const form = document.getElementById('add-assignment-form');
    const closeBtn = modal.querySelector('.close-btn');
    const cancelBtn = modal.querySelector('.cancel-btn');

    addBtns.forEach(btn => {
        btn.addEventListener('click', () => modal.classList.add('open'));
    });
    closeBtn.addEventListener('click', () => modal.classList.remove('open'));
    cancelBtn.addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const token = getAccessToken();
        try {
            const res = await fetch('https://truemind.onrender.com/api/v1/assignments/', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    title: fd.get('title'),
                    course_id: fd.get('course'), // Should be the course PK
                    due_date: fd.get('dueDate'),
                    description: "No Description",
                    max_score: 100
                })
            });
            if (!res.ok) {
                const err = await res.json();
                alert(JSON.stringify(err));
                return;
            }
            fetchAssignments();
            modal.classList.remove('open');
            form.reset();
        } catch (err) {
            console.error(err);
        }
    });
}

function editAssignment(id) {
    alert(`Edit assignment: ${id}\n(Implement edit logic in next iteration)`);
}

async function deleteAssignment(id, title) {
    if (confirm(`Delete "${title}"?`)) {
        const token = getAccessToken();
        try {
            const res = await fetch(`https://truemind.onrender.com/api/v1/assignments/${id}/`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                fetchAssignments();
            } else {
                alert('Failed to delete assignment');
            }
        } catch (e) { console.error(e); }
    }
}

// ── POPULATE COURSE DROPDOWN ──
function populateCourseDropdown() {
    const select = document.querySelector('select[name="course"]');
    if (!select) return;
    select.innerHTML = '';
    courses.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.title;
        select.appendChild(opt);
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