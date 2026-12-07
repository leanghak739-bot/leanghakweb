import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getFirestore,
    collection,
    doc,
    setDoc,
    updateDoc,
    deleteDoc,
    onSnapshot,
    writeBatch,
    enableIndexedDbPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// =========================================================
// FIREBASE CONFIGURATION (LEANGHAK STUDIO)
// =========================================================
const firebaseConfig = {
    apiKey: "AIzaSyChGpKX4Vbtgzi2RYkNUtGS1myxEJPv-80",
    authDomain: "content-a224a.firebaseapp.com",
    projectId: "content-a224a",
    storageBucket: "content-a224a.firebasestorage.app",
    messagingSenderId: "92270400461",
    appId: "1:92270400461:web:a06c07c73e121c4253aa84",
    measurementId: "G-7BJ0FTJQP8"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

enableIndexedDbPersistence(db).catch((err) => {
    console.warn("Firebase offline persistence warning:", err.code);
});

const COLLECTIONS = {
    videos: "leanghak_videos",
    schedules: "leanghak_schedules",
    transactions: "leanghak_transactions",
    settings: "leanghak_settings"
};

function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatDateTimeKhmer(isoString) {
    if (!isoString) return 'មិនទាន់មានកំណត់ត្រា';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    const datePart = getLocalDateString(d);
    const timePart = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    return `${datePart} • ${timePart}`;
}

const deviceId = (() => {
    let id = localStorage.getItem('leanghak_device_id');
    if (!id) {
        const ua = navigator.userAgent || '';
        const isMobile = /iPhone|iPad|Android|Mobile/i.test(ua);
        const tag = isMobile ? 'Mobile' : 'Desktop';
        id = `${tag}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        localStorage.setItem('leanghak_device_id', id);
    }
    return id;
})();

async function stampGlobalUpdate(actionLabel) {
    const nowIso = new Date().toISOString();
    try {
        await setDoc(doc(db, COLLECTIONS.settings, "global_sync"), {
            lastUpdatedAt: nowIso,
            lastAction: actionLabel || 'Update',
            updatedByDevice: deviceId
        }, { merge: true });
    } catch (err) {
        console.warn("Stamp global update failed:", err);
    }
}

let videos = [];
let schedules = [];
let transactions = [];
let monthlyGoal = 100000;
let apiSyncEndpoint = localStorage.getItem('leanghak_api_endpoint') || '';

let currentPlatformFilter = 'ALL';
let currentScheduleStatusFilter = 'ALL';
let currentFinanceTypeFilter = 'ALL';

let platformChartInstance = null;
let topVideosChartInstance = null;

const financeCategories = {
    INCOME: [
        'Sponsor / ផ្សព្វផ្សាយផលិតផល',
        'Facebook / TikTok Monetization (Ads)',
        'Affiliate Commission (កម្រៃជើងសារ)',
        'លក់ផលិតផលផ្ទាល់ខ្លួន',
        'ចំណូលផ្សេងៗ'
    ],
    EXPENSE: [
        'Boost Ads / ផ្សព្វផ្សាយវីដេអូ',
        'ទីតាំងថត / ហាងកាហ្វេ / ភោជនីយដ្ឋាន',
        'ឧបករណ៍ថត / ភ្លើង / Props',
        'ថ្លៃដឹកជញ្ជូន / សាំង',
        'តារាសម្តែង / អ្នកកាត់ត',
        'ចំណាយផ្សេងៗ'
    ]
};

const khmerMonths = [
    "មករា (January)", "កុម្ភៈ (February)", "មីនា (March)", "មេសា (April)",
    "ឧសភា (May)", "មិថុនា (June)", "កក្កដា (July)", "សីហា (August)",
    "កញ្ញា (September)", "តុលា (October)", "វិច្ឆិកា (November)", "ធ្នូ (December)"
];

function updateCloudStatus(isOnline, text) {
    const icon = document.getElementById('cloudStatusIcon');
    const label = document.getElementById('cloudStatusText');
    if (!icon || !label) return;
    if (isOnline) {
        icon.className = 'fa-solid fa-cloud text-emerald-600';
        label.className = 'text-emerald-700 font-bold';
        label.textContent = text || 'Firebase Live';
    } else {
        icon.className = 'fa-solid fa-triangle-exclamation text-amber-500';
        label.className = 'text-amber-700 font-bold';
        label.textContent = text || 'Offline / Error';
    }
}

function initApp() {
    const now = new Date();
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const todayStr = getLocalDateString(now);

    document.getElementById('monthFilter').value = currentMonthStr;
    document.getElementById('financeMonthFilter').value = currentMonthStr;
    document.getElementById('postDate').value = todayStr;
    document.getElementById('schedDate').value = todayStr;
    document.getElementById('finDate').value = todayStr;
    document.getElementById('apiEndpointInput').value = apiSyncEndpoint;

    updateFinanceCategoryOptions();

    const savedCreatorName = localStorage.getItem('leanghak_creator_name');
    if (savedCreatorName) {
        document.getElementById('creatorNameInput').value = savedCreatorName;
    }

    onSnapshot(collection(db, COLLECTIONS.videos), (snapshot) => {
        videos = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        updateCloudStatus(true, 'Firebase Live');
        renderApp();
        updateAddGoalPreview();
    }, (error) => {
        console.error("Firebase Videos Error:", error);
        updateCloudStatus(false, 'Firestore Error');
        showToast('មិនអាចភ្ជាប់ Firebase Videos បានទេ។ សូមពិនិត្យ Firestore Rules។', 'warning');
    });

    onSnapshot(collection(db, COLLECTIONS.schedules), (snapshot) => {
        schedules = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        renderSchedules();
    }, (error) => {
        console.error("Firebase Schedules Error:", error);
    });

    onSnapshot(collection(db, COLLECTIONS.transactions), (snapshot) => {
        transactions = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        renderFinance();
    }, (error) => {
        console.error("Firebase Finance Error:", error);
    });

    onSnapshot(doc(db, COLLECTIONS.settings, "general"), (docSnap) => {
        if (docSnap.exists()) {
            const data = docSnap.data();
            if (data.monthlyGoal) monthlyGoal = Number(data.monthlyGoal);
            if (data.apiSyncEndpoint !== undefined) {
                apiSyncEndpoint = data.apiSyncEndpoint;
                document.getElementById('apiEndpointInput').value = apiSyncEndpoint;
            }
            renderApp();
            updateAddGoalPreview();
            updateEditGoalPreview();
        }
    });

    onSnapshot(doc(db, COLLECTIONS.settings, "global_sync"), (docSnap) => {
        const textEl = document.getElementById('globalLastUpdateText');
        const noteEl = document.getElementById('globalLastUpdateNote');
        if (!textEl || !noteEl) return;

        if (docSnap.exists()) {
            const d = docSnap.data();
            textEl.textContent = formatDateTimeKhmer(d.lastUpdatedAt);
            const who = d.updatedByDevice ? ` • Device: ${d.updatedByDevice}` : '';
            const act = d.lastAction ? `${d.lastAction}` : 'Sync';
            noteEl.textContent = `${act}${who}`;
        } else {
            textEl.textContent = 'រង់ចាំការ Update ទិន្នន័យ...';
        }
    });

    updateAddGoalPreview();
}

// =========================================================
// LIVE GOAL PREVIEW WHEN ADDING OR EDITING
// =========================================================
function getMonthViewsBefore(targetMonth, excludeVideoId = null) {
    return videos
        .filter(v => (!targetMonth || (v.date && v.date.startsWith(targetMonth))) && v.id !== excludeVideoId)
        .reduce((sum, v) => sum + (Number(v.views) || 0), 0);
}

function updateAddGoalPreview() {
    const inputViews = Number(document.getElementById('videoViews')?.value) || 0;
    const postDateVal = document.getElementById('postDate')?.value || '';
    const targetMonth = postDateVal ? postDateVal.substring(0, 7) : document.getElementById('monthFilter')?.value;

    const baseViews = getMonthViewsBefore(targetMonth, null);
    const projectedTotal = baseViews + Math.max(0, inputViews);
    const goal = Math.max(1, monthlyGoal);
    const percent = Math.min(100, Math.round((projectedTotal / goal) * 100));

    const pctEl = document.getElementById('addPreviewPercent');
    const barEl = document.getElementById('addPreviewBar');
    const txtEl = document.getElementById('addPreviewText');

    if (pctEl) pctEl.textContent = `${percent}%`;
    if (barEl) barEl.style.width = `${percent}%`;
    if (txtEl) {
        txtEl.textContent = `បន្ទាប់ពីបញ្ចូល៖ ${formatNumber(projectedTotal)} / ${formatNumber(goal)} Views`;
    }
}

function updateEditGoalPreview() {
    const editId = document.getElementById('editVideoId')?.value || null;
    const editDate = document.getElementById('editVideoDate')?.value || '';
    const newViews = Number(document.getElementById('editVideoViews')?.value) || 0;
    const targetMonth = editDate ? editDate.substring(0, 7) : document.getElementById('monthFilter')?.value;

    const otherViews = getMonthViewsBefore(targetMonth, editId);
    const projectedTotal = otherViews + Math.max(0, newViews);
    const goal = Math.max(1, monthlyGoal);
    const percent = Math.min(100, Math.round((projectedTotal / goal) * 100));

    const pctEl = document.getElementById('editPreviewPercent');
    const barEl = document.getElementById('editPreviewBar');
    const txtEl = document.getElementById('editPreviewText');

    if (pctEl) pctEl.textContent = `${percent}%`;
    if (barEl) barEl.style.width = `${percent}%`;
    if (txtEl) {
        txtEl.textContent = `សរុបបន្ទាប់ពីកែ៖ ${formatNumber(projectedTotal)} / ${formatNumber(goal)} Views`;
    }
}

// =========================================================
// API SUM VIEWS FUNCTIONALITY
// =========================================================
async function syncAndSumViewsAPI() {
    const syncIcon = document.getElementById('syncIcon');
    const syncBtn = document.getElementById('syncApiBtn');
    syncIcon.classList.add('fa-spin');
    syncBtn.disabled = true;

    try {
        if (apiSyncEndpoint && safeExternalUrl(apiSyncEndpoint)) {
            const response = await fetch(apiSyncEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    studio: 'LEANGHAK STUDIO',
                    videos: videos.map(v => ({
                        id: v.id,
                        platform: v.platform,
                        url: v.url,
                        currentViews: v.views
                    }))
                })
            });

            if (!response.ok) throw new Error('API response not OK');
            const result = await response.json();

            if (Array.isArray(result.updates) && result.updates.length > 0) {
                const batch = writeBatch(db);
                const nowIso = new Date().toISOString();
                result.updates.forEach(item => {
                    if (item.id && Number.isFinite(Number(item.views))) {
                        const ref = doc(db, COLLECTIONS.videos, item.id);
                        batch.update(ref, { views: Number(item.views), updatedAt: nowIso });
                    }
                });
                await batch.commit();
            }
        }

        const selectedMonth = document.getElementById('monthFilter').value;
        const monthVideos = videos.filter(v => !selectedMonth || v.date.startsWith(selectedMonth));

        const totalAllTimeViews = videos.reduce((sum, v) => sum + (Number(v.views) || 0), 0);
        const totalMonthViews = monthVideos.reduce((sum, v) => sum + (Number(v.views) || 0), 0);
        const fbSum = monthVideos.filter(v => v.platform === 'Facebook').reduce((sum, v) => sum + (Number(v.views) || 0), 0);
        const ttSum = monthVideos.filter(v => v.platform === 'TikTok').reduce((sum, v) => sum + (Number(v.views) || 0), 0);

        await setDoc(doc(db, COLLECTIONS.settings, "views_summary"), {
            lastSyncedAt: new Date().toISOString(),
            selectedMonth: selectedMonth || 'ALL',
            totalMonthViews,
            facebookMonthViews: fbSum,
            tiktokMonthViews: ttSum,
            totalAllTimeViews
        }, { merge: true });

        await stampGlobalUpdate('API Sum Views');
        renderApp();
        showToast(`API Sum Views ជោគជ័យ! សរុបប្រចាំខែ៖ ${formatNumber(totalMonthViews)} Views`, 'success');
    } catch (err) {
        console.error("API Sum Views Error:", err);
        showToast('មិនអាចភ្ជាប់ API URL បានទេ សូមពិនិត្យតំណ API របស់អ្នក។', 'warning');
    } finally {
        syncIcon.classList.remove('fa-spin');
        syncBtn.disabled = false;
    }
}

async function saveApiSettings(e) {
    e.preventDefault();
    const url = document.getElementById('apiEndpointInput').value.trim();
    if (url && !safeExternalUrl(url)) {
        showToast('សូមបញ្ចូល URL ដែលត្រឹមត្រូវ (https://...)', 'warning');
        return;
    }
    apiSyncEndpoint = url;
    localStorage.setItem('leanghak_api_endpoint', url);
    try {
        await setDoc(doc(db, COLLECTIONS.settings, "general"), { apiSyncEndpoint: url }, { merge: true });
        await stampGlobalUpdate('កែ API Settings');
        closeModal('apiSettingsModal');
        showToast('បានរក្សាទុកការកំណត់ API រួចរាល់!', 'success');
    } catch (err) {
        showToast('រក្សាទុកក្នុង Local រួចរាល់ (Firebase sync error)', 'info');
        closeModal('apiSettingsModal');
    }
}

// =========================================================
// NAVIGATION & HELPERS
// =========================================================
function saveCreatorName(name) {
    localStorage.setItem('leanghak_creator_name', name);
}

function syncMonthFilters(val) {
    document.getElementById('monthFilter').value = val;
    document.getElementById('financeMonthFilter').value = val;
    renderApp();
    renderFinance();
    updateAddGoalPreview();
}

function switchMainTab(tabName) {
    const views = {
        analytics: document.getElementById('view-analytics'),
        schedule: document.getElementById('view-schedule'),
        finance: document.getElementById('view-finance')
    };
    const tabs = {
        analytics: document.getElementById('mainTab-analytics'),
        schedule: document.getElementById('mainTab-schedule'),
        finance: document.getElementById('mainTab-finance')
    };

    Object.keys(views).forEach(key => {
        if (key === tabName) {
            views[key].classList.remove('hidden');
            tabs[key].classList.add('border-indigo-600', 'text-indigo-600', 'font-bold');
            tabs[key].classList.remove('border-transparent', 'text-slate-600', 'font-semibold');
        } else {
            views[key].classList.add('hidden');
            tabs[key].classList.remove('border-indigo-600', 'text-indigo-600', 'font-bold');
            tabs[key].classList.add('border-transparent', 'text-slate-600', 'font-semibold');
        }
    });

    if (tabName === 'analytics') renderApp();
    if (tabName === 'schedule') renderSchedules();
    if (tabName === 'finance') renderFinance();
}

async function confirmClearAllData() {
    try {
        const batch = writeBatch(db);
        videos.forEach(v => batch.delete(doc(db, COLLECTIONS.videos, v.id)));
        schedules.forEach(s => batch.delete(doc(db, COLLECTIONS.schedules, s.id)));
        transactions.forEach(t => batch.delete(doc(db, COLLECTIONS.transactions, t.id)));
        await batch.commit();

        await stampGlobalUpdate('សម្អាតទិន្នន័យទាំងអស់');
        closeModal('clearAllModal');
        showToast('បានសម្អាតទិន្នន័យទាំងអស់ចេញពី Firebase ដោយជោគជ័យ!', 'success');
    } catch (err) {
        console.error("Clear all error:", err);
        showToast('មានបញ្ហាក្នុងការលុបទិន្នន័យ!', 'warning');
    }
}

function formatNumber(num) {
    return Number(num || 0).toLocaleString('en-US');
}

function formatCurrency(num) {
    const val = Number(num || 0);
    const sign = val < 0 ? '-' : '';
    return `${sign}$${Math.abs(val).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// =========================================================
// BACKUP & CSV EXPORT
// =========================================================
function exportBackupJSON() {
    const backupData = {
        studio: 'LEANGHAK STUDIO',
        exportedAt: new Date().toISOString(),
        creatorName: document.getElementById('creatorNameInput').value,
        monthlyGoal,
        videos,
        schedules,
        transactions
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LEANGHAK_STUDIO_Backup_${getLocalDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('បានទាញយកឯកសារ Backup រួចរាល់!', 'success');
}

function exportVideosCSV() {
    const selectedMonth = document.getElementById('monthFilter').value;
    const monthVideos = videos.filter(v => !selectedMonth || v.date.startsWith(selectedMonth));

    if (monthVideos.length === 0) {
        showToast('មិនមានទិន្នន័យសម្រាប់ទាញយក CSV ទេ!', 'warning');
        return;
    }

    const headers = ['Platform', 'Title', 'Date', 'Views', 'URL', 'UpdatedAt'];
    const rows = monthVideos.map(v => [
        `"${v.platform}"`,
        `"${(v.title || '').replace(/"/g, '""')}"`,
        `"${v.date}"`,
        v.views,
        `"${v.url || ''}"`,
        `"${v.updatedAt || v.createdAt || ''}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LEANGHAK_STUDIO_Videos_${selectedMonth || 'All'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('បានទាញយកឯកសារ CSV រួចរាល់!', 'success');
}

// =========================================================
// MODULE 1: ANALYTICS, CHARTS & VIDEOS (FIREBASE)
// =========================================================
function openGoalModal() {
    document.getElementById('monthlyGoalInput').value = monthlyGoal;
    openModal('goalModal');
}

async function saveMonthlyGoal(e) {
    e.preventDefault();
    const val = Number(document.getElementById('monthlyGoalInput').value);
    if (val >= 1000) {
        monthlyGoal = val;
        await setDoc(doc(db, COLLECTIONS.settings, "general"), { monthlyGoal: val }, { merge: true });
        await stampGlobalUpdate('កែគោលដៅខែ');
        renderApp();
        updateAddGoalPreview();
        updateEditGoalPreview();
        closeModal('goalModal');
        showToast('បានកំណត់គោលដៅអ្នកមើលថ្មី!', 'success');
    }
}

function setPlatformFilter(platform) {
    currentPlatformFilter = platform;
    document.querySelectorAll('.platform-tab').forEach(btn => {
        btn.classList.remove('bg-white', 'text-slate-900', 'shadow-sm');
        btn.classList.add('text-slate-600');
    });
    const activeBtn = document.getElementById(`filter-${platform}`);
    if (activeBtn) {
        activeBtn.classList.add('bg-white', 'text-slate-900', 'shadow-sm');
        activeBtn.classList.remove('text-slate-600');
    }
    renderApp();
}

function renderCharts(fbViews, ttViews, monthVideos) {
    const ctxPlatform = document.getElementById('platformChart');
    if (ctxPlatform) {
        if (platformChartInstance) platformChartInstance.destroy();
        const hasData = (fbViews + ttViews) > 0;
        platformChartInstance = new Chart(ctxPlatform, {
            type: 'doughnut',
            data: {
                labels: hasData ? ['Facebook', 'TikTok'] : ['មិនទាន់មានទិន្នន័យ'],
                datasets: [{
                    data: hasData ? [fbViews, ttViews] : [1],
                    backgroundColor: hasData ? ['#2563eb', '#0f172a'] : ['#e2e8f0'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { font: { family: 'Kantumruy Pro', size: 12 } } }
                },
                cutout: '68%'
            }
        });
    }

    const ctxTop = document.getElementById('topVideosChart');
    if (ctxTop) {
        if (topVideosChartInstance) topVideosChartInstance.destroy();
        const top5 = [...monthVideos].sort((a, b) => b.views - a.views).slice(0, 5);
        topVideosChartInstance = new Chart(ctxTop, {
            type: 'bar',
            data: {
                labels: top5.length ? top5.map(v => v.title.length > 22 ? v.title.substring(0, 22) + '...' : v.title) : ['មិនទាន់មានវីដេអូ'],
                datasets: [{
                    label: 'អ្នកមើល (Views)',
                    data: top5.length ? top5.map(v => v.views) : [0],
                    backgroundColor: top5.map(v => v.platform === 'Facebook' ? '#2563eb' : '#0f172a'),
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
                    x: { grid: { display: false }, ticks: { font: { family: 'Kantumruy Pro', size: 10 } } }
                }
            }
        });
    }
}

function renderApp() {
    const selectedMonth = document.getElementById('monthFilter').value;
    const searchQuery = document.getElementById('searchInput').value.toLowerCase().trim();

    const monthVideos = videos.filter(v => !selectedMonth || v.date.startsWith(selectedMonth));

    let totalViews = 0, fbViews = 0, fbCount = 0, ttViews = 0, ttCount = 0;

    monthVideos.forEach(v => {
        const views = Number(v.views) || 0;
        totalViews += views;
        if (v.platform === 'Facebook') {
            fbViews += views;
            fbCount++;
        } else if (v.platform === 'TikTok') {
            ttViews += views;
            ttCount++;
        }
    });

    const totalVideos = monthVideos.length;
    const avgViews = totalVideos > 0 ? Math.round(totalViews / totalVideos) : 0;
    const fbPercent = totalViews > 0 ? Math.round((fbViews / totalViews) * 100) : 0;
    const ttPercent = totalViews > 0 ? Math.round((ttViews / totalViews) * 100) : 0;
    const goalPercent = monthlyGoal > 0 ? Math.min(100, Math.round((totalViews / monthlyGoal) * 100)) : 0;

    document.getElementById('statTotalViews').textContent = formatNumber(totalViews);
    document.getElementById('statTotalVideos').textContent = formatNumber(totalVideos);
    document.getElementById('statAvgViews').textContent = `មធ្យម ${formatNumber(avgViews)} views`;
    document.getElementById('goalPercentLabel').textContent = `${goalPercent}%`;
    document.getElementById('goalProgressBar').style.width = `${goalPercent}%`;
    document.getElementById('goalDetailText').textContent = `គោលដៅ៖ ${formatNumber(totalViews)} / ${formatNumber(monthlyGoal)} Views`;

    document.getElementById('statFbViews').textContent = formatNumber(fbViews);
    document.getElementById('statFbVideos').textContent = `${fbCount} វីដេអូ`;
    document.getElementById('statFbPercent').textContent = `${fbPercent}%`;
    document.getElementById('statTtViews').textContent = formatNumber(ttViews);
    document.getElementById('statTtVideos').textContent = `${ttCount} វីដេអូ`;
    document.getElementById('statTtPercent').textContent = `${ttPercent}%`;

    renderCharts(fbViews, ttViews, monthVideos);

    const tableVideos = monthVideos
        .filter(v => currentPlatformFilter === 'ALL' || v.platform === currentPlatformFilter)
        .filter(v => v.title.toLowerCase().includes(searchQuery))
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    const tbody = document.getElementById('videoTableBody');
    const emptyState = document.getElementById('emptyState');

    if (tableVideos.length === 0) {
        tbody.innerHTML = '';
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
        tbody.innerHTML = tableVideos.map(video => {
            const isFb = video.platform === 'Facebook';
            const badgeHtml = isFb
                ? `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200"><i class="fa-brands fa-facebook"></i> Facebook</span>`
                : `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-900 text-white"><i class="fa-brands fa-tiktok"></i> TikTok</span>`;

            const linkHtml = video.url
                ? `<a href="${escapeHtml(safeExternalUrl(video.url))}" target="_blank" rel="noopener noreferrer" class="text-xs text-indigo-600 hover:underline inline-flex items-center gap-1 mt-1"><i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i> មើលវីដេអូដើម</a>`
                : '';

            const updatedHtml = video.updatedAt
                ? `<span class="block text-[10px] text-emerald-600 mt-1"><i class="fa-solid fa-clock-rotate-left mr-0.5"></i> Update: ${escapeHtml(formatDateTimeKhmer(video.updatedAt))}</span>`
                : '';

            return `
                <tr class="hover:bg-slate-50/90 transition">
                    <td class="py-3.5 px-4">
                        <div class="flex flex-col items-start">
                            ${badgeHtml}
                            <span class="font-semibold text-slate-900 mt-1.5">${escapeHtml(video.title)}</span>
                            ${linkHtml}
                            ${updatedHtml}
                        </div>
                    </td>
                    <td class="py-3.5 px-4 whitespace-nowrap text-xs font-medium text-slate-600">
                        <i class="fa-regular fa-calendar mr-1 text-slate-400"></i> ${video.date}
                    </td>
                    <td class="py-3.5 px-4 whitespace-nowrap text-right">
                        <span class="font-bold text-base text-slate-900">${formatNumber(video.views)}</span>
                        <span class="block text-[11px] text-slate-400">views</span>
                    </td>
                    <td class="py-3.5 px-4 whitespace-nowrap text-center no-print">
                        <div class="inline-flex items-center gap-1">
                            <button onclick="openEditModal('${video.id}')" class="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition" title="កែប្រែ">
                                <i class="fa-solid fa-pen-to-square"></i>
                            </button>
                            <button onclick="deleteVideo('${video.id}')" class="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition" title="លុប">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }
}

async function handleAddVideo(e) {
    e.preventDefault();
    const platform = document.querySelector('input[name="platform"]:checked').value;
    const title = document.getElementById('videoTitle').value.trim();
    const url = document.getElementById('videoUrl').value.trim();
    const date = document.getElementById('postDate').value;
    const views = Number(document.getElementById('videoViews').value);

    if (!title || !date || !Number.isFinite(views) || views < 0 || !Number.isInteger(views)) {
        showToast('សូមបញ្ចូលចំណងជើង កាលបរិច្ឆេទ និង Views ជាចំនួនគត់ចាប់ពី 0 ឡើងទៅ។', 'warning');
        return;
    }
    if (url && !safeExternalUrl(url)) {
        showToast('URL មិនត្រឹមត្រូវទេ។ សូមប្រើតំណ HTTPS ឬ HTTP។', 'warning');
        return;
    }

    const nowIso = new Date().toISOString();
    const id = 'vid_' + Date.now();
    const newVideo = {
        platform,
        title,
        url,
        date,
        views,
        createdAt: nowIso,
        updatedAt: nowIso
    };

    try {
        await setDoc(doc(db, COLLECTIONS.videos, id), newVideo);
        await stampGlobalUpdate(`បន្ថែមវីដេអូ: ${title}`);
        syncMonthFilters(date.substring(0, 7));

        document.getElementById('videoTitle').value = '';
        document.getElementById('videoUrl').value = '';
        document.getElementById('videoViews').value = '';
        updateAddGoalPreview();

        showToast('បានរក្សាទុកចូល Firebase & បូកសរុប Views រួចរាល់!', 'success');
    } catch (err) {
        console.error("Add video error:", err);
        showToast('មានបញ្ហាក្នុងការរក្សាទុកទៅ Firebase!', 'warning');
    }
}

async function deleteVideo(id) {
    try {
        await deleteDoc(doc(db, COLLECTIONS.videos, id));
        await stampGlobalUpdate('លុបវីដេអូ');
        showToast('បានលុបវីដេអូចេញពី Firebase!', 'info');
    } catch (err) {
        showToast('មិនអាចលុបវីដេអូបានទេ!', 'warning');
    }
}

function openEditModal(id) {
    const video = videos.find(v => v.id === id);
    if (!video) return;
    document.getElementById('editVideoId').value = video.id;
    document.getElementById('editVideoOldViews').value = video.views;
    document.getElementById('editVideoDate').value = video.date || '';
    document.getElementById('editVideoTitle').value = video.title;
    document.getElementById('editVideoViews').value = video.views;
    updateEditGoalPreview();
    openModal('editModal');
}

async function saveEditedVideo(e) {
    e.preventDefault();
    const id = document.getElementById('editVideoId').value;
    const newTitle = document.getElementById('editVideoTitle').value.trim();
    const newViews = Number(document.getElementById('editVideoViews').value);
    if (!newTitle || !Number.isInteger(newViews) || !Number.isFinite(newViews) || newViews < 0) {
        showToast('សូមបញ្ចូលចំណងជើង និង Views ជាចំនួនគត់ចាប់ពី 0 ឡើងទៅ។', 'warning');
        return;
    }

    try {
        await updateDoc(doc(db, COLLECTIONS.videos, id), {
            title: newTitle,
            views: newViews,
            updatedAt: new Date().toISOString()
        });
        await stampGlobalUpdate(`កែប្រែវីដេអូ: ${newTitle}`);
        closeModal('editModal');
        showToast('បានកែប្រែទិន្នន័យលើ Firebase រួចរាល់!', 'success');
    } catch (err) {
        showToast('មានបញ្ហាក្នុងការកែប្រែទិន្នន័យ!', 'warning');
    }
}

// =========================================================
// MODULE 2: FILMING SCHEDULE (FIREBASE)
// =========================================================
function setScheduleStatusFilter(status) {
    currentScheduleStatusFilter = status;
    document.querySelectorAll('.sched-tab').forEach(btn => {
        btn.classList.remove('bg-white', 'text-slate-900', 'shadow-sm');
        btn.classList.add('text-slate-600');
    });
    const activeBtn = document.getElementById(`schedFilter-${status}`);
    if (activeBtn) {
        activeBtn.classList.add('bg-white', 'text-slate-900', 'shadow-sm');
        activeBtn.classList.remove('text-slate-600');
    }
    renderSchedules();
}

async function handleAddSchedule(e) {
    e.preventDefault();
    const title = document.getElementById('schedTitle').value.trim();
    const platform = document.getElementById('schedPlatform').value;
    const date = document.getElementById('schedDate').value;
    const time = document.getElementById('schedTime').value;
    const status = document.getElementById('schedStatus').value;
    const notes = document.getElementById('schedNotes').value.trim();

    if (!title || !date) return;

    const id = 'sch_' + Date.now();
    try {
        await setDoc(doc(db, COLLECTIONS.schedules, id), {
            title,
            platform,
            date,
            time,
            status,
            notes,
            createdAt: new Date().toISOString()
        });
        await stampGlobalUpdate(`កាលវិភាគថត: ${title}`);
        document.getElementById('schedTitle').value = '';
        document.getElementById('schedNotes').value = '';
        showToast('បានរក្សាទុកកាលវិភាគថតលើ Firebase!', 'success');
    } catch (err) {
        showToast('មានបញ្ហាក្នុងការរក្សាទុកកាលវិភាគ!', 'warning');
    }
}

async function updateScheduleStatus(id, newStatus) {
    try {
        await updateDoc(doc(db, COLLECTIONS.schedules, id), { status: newStatus });
        await stampGlobalUpdate(`ស្ថានភាពថត: ${newStatus}`);
        showToast(`បានប្តូរស្ថានភាពទៅជា "${newStatus}"`, 'info');
    } catch (err) {
        showToast('មិនអាចប្តូរស្ថានភាពបានទេ!', 'warning');
    }
}

async function deleteSchedule(id) {
    try {
        await deleteDoc(doc(db, COLLECTIONS.schedules, id));
        await stampGlobalUpdate('លុបកាលវិភាគថត');
        showToast('បានលុបកាលវិភាគថត!', 'info');
    } catch (err) {
        showToast('មិនអាចលុបកាលវិភាគបានទេ!', 'warning');
    }
}

function openPublishScheduleModal(id) {
    const item = schedules.find(s => s.id === id);
    if (!item) return;
    document.getElementById('pubSchedId').value = item.id;
    document.getElementById('pubVideoTitle').value = item.title;
    document.getElementById('pubPlatform').value = item.platform === 'Facebook' ? 'Facebook' : 'TikTok';
    document.getElementById('pubViews').value = 0;
    document.getElementById('pubUrl').value = '';
    openModal('publishScheduleModal');
}

async function confirmPublishSchedule(e) {
    e.preventDefault();
    const schedId = document.getElementById('pubSchedId').value;
    const title = document.getElementById('pubVideoTitle').value.trim();
    const platform = document.getElementById('pubPlatform').value;
    const views = Number(document.getElementById('pubViews').value);
    const url = document.getElementById('pubUrl').value.trim();

    if (!title || !Number.isInteger(views) || !Number.isFinite(views) || views < 0) {
        showToast('សូមបញ្ចូលចំណងជើង និង Views ជាចំនួនគត់ចាប់ពី 0 ឡើងទៅ។', 'warning');
        return;
    }
    if (url && !safeExternalUrl(url)) {
        showToast('URL មិនត្រឹមត្រូវទេ។ សូមប្រើតំណ HTTPS ឬ HTTP។', 'warning');
        return;
    }

    try {
        const nowIso = new Date().toISOString();
        const batch = writeBatch(db);
        const vidId = 'vid_' + Date.now();
        batch.set(doc(db, COLLECTIONS.videos, vidId), {
            platform,
            title,
            url,
            date: getLocalDateString(),
            views,
            createdAt: nowIso,
            updatedAt: nowIso
        });
        batch.update(doc(db, COLLECTIONS.schedules, schedId), { status: 'រួចរាល់' });
        await batch.commit();

        await stampGlobalUpdate(`ផុសវីដេអូ: ${title}`);
        closeModal('publishScheduleModal');
        showToast('បានបញ្ជូនវីដេអូចូលក្នុងបញ្ជីរាប់ Views រួចរាល់!', 'success');
    } catch (err) {
        showToast('មានបញ្ហាក្នុងការបញ្ជូនទិន្នន័យ!', 'warning');
    }
}

function renderSchedules() {
    const pendingCount = schedules.filter(s => s.status !== 'រួចរាល់').length;
    document.getElementById('scheduleBadgeCount').textContent = pendingCount;

    const filtered = schedules
        .filter(s => currentScheduleStatusFilter === 'ALL' || s.status === currentScheduleStatusFilter)
        .sort((a, b) => new Date(a.date + 'T' + (a.time || '00:00')) - new Date(b.date + 'T' + (b.time || '00:00')));

    const container = document.getElementById('scheduleListContainer');
    const emptyState = document.getElementById('scheduleEmptyState');

    if (filtered.length === 0) {
        container.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');

    const statusColors = {
        'ត្រៀមថត': 'bg-amber-50 text-amber-700 border-amber-200',
        'កំពុងថត': 'bg-blue-50 text-blue-700 border-blue-200',
        'កាត់តរួច': 'bg-purple-50 text-purple-700 border-purple-200',
        'រួចរាល់': 'bg-emerald-50 text-emerald-700 border-emerald-200'
    };

    container.innerHTML = filtered.map(item => {
        const badgeStyle = statusColors[item.status] || 'bg-slate-100 text-slate-700 border-slate-200';
        const notesHtml = item.notes
            ? `<p class="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 mt-3"><i class="fa-solid fa-location-dot text-rose-500 mr-1"></i> ${escapeHtml(item.notes)}</p>`
            : '';

        return `
            <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-indigo-300 transition">
                <div>
                    <div class="flex items-center justify-between gap-2 mb-2.5">
                        <span class="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                            ${escapeHtml(item.platform)}
                        </span>
                        <select onchange="updateScheduleStatus('${item.id}', this.value)" class="text-xs font-bold px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ${badgeStyle}">
                            <option value="ត្រៀមថត" ${item.status === 'ត្រៀមថត' ? 'selected' : ''}>🟡 ត្រៀមថត</option>
                            <option value="កំពុងថត" ${item.status === 'កំពុងថត' ? 'selected' : ''}>🔵 កំពុងថត</option>
                            <option value="កាត់តរួច" ${item.status === 'កាត់តរួច' ? 'selected' : ''}>🟣 កាត់តរួច</option>
                            <option value="រួចរាល់" ${item.status === 'រួចរាល់' ? 'selected' : ''}>🟢 រួចរាល់</option>
                        </select>
                    </div>

                    <h4 class="font-bold text-base text-slate-900 leading-snug">${escapeHtml(item.title)}</h4>

                    <div class="flex items-center gap-4 text-xs font-medium text-slate-500 mt-2.5">
                        <span class="flex items-center gap-1"><i class="fa-regular fa-calendar text-indigo-600"></i> ${item.date}</span>
                        <span class="flex items-center gap-1"><i class="fa-regular fa-clock text-indigo-600"></i> ${item.time || '--:--'}</span>
                    </div>

                    ${notesHtml}
                </div>

                <div class="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button onclick="openPublishScheduleModal('${item.id}')" class="flex-1 py-2 px-3 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5">
                        <i class="fa-solid fa-paper-plane"></i> ផុស & រាប់ Views
                    </button>
                    <button onclick="deleteSchedule('${item.id}')" class="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition" title="លុប">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// =========================================================
// MODULE 3: FINANCE (FIREBASE)
// =========================================================
function updateFinanceCategoryOptions() {
    const checked = document.querySelector('input[name="finType"]:checked');
    const select = document.getElementById('finCategory');
    if (!checked || !select) return;
    const options = financeCategories[checked.value] || [];
    select.innerHTML = options.map(cat => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join('');
}

function setFinanceTypeFilter(type) {
    currentFinanceTypeFilter = type;
    document.querySelectorAll('.fin-tab').forEach(btn => {
        btn.classList.remove('bg-white', 'text-slate-900', 'shadow-sm');
    });
    const activeBtn = document.getElementById(`finFilter-${type}`);
    if (activeBtn) {
        activeBtn.classList.add('bg-white', 'text-slate-900', 'shadow-sm');
    }
    renderFinance();
}

async function handleAddTransaction(e) {
    e.preventDefault();
    const type = document.querySelector('input[name="finType"]:checked').value;
    const title = document.getElementById('finTitle').value.trim();
    const category = document.getElementById('finCategory').value;
    const date = document.getElementById('finDate').value;
    const amount = parseFloat(document.getElementById('finAmount').value) || 0;
    const note = document.getElementById('finNote').value.trim();

    if (!title || !date || amount <= 0) return;

    const id = 'fin_' + Date.now();
    try {
        await setDoc(doc(db, COLLECTIONS.transactions, id), {
            type,
            title,
            category,
            date,
            amount,
            note,
            createdAt: new Date().toISOString()
        });
        await stampGlobalUpdate(`${type === 'INCOME' ? 'ចំណូល' : 'ចំណាយ'}: ${title}`);
        syncMonthFilters(date.substring(0, 7));

        document.getElementById('finTitle').value = '';
        document.getElementById('finAmount').value = '';
        document.getElementById('finNote').value = '';

        showToast(type === 'INCOME' ? 'បានរក្សាទុកចំណូលលើ Firebase!' : 'បានរក្សាទុកចំណាយលើ Firebase!', 'success');
    } catch (err) {
        showToast('មានបញ្ហាក្នុងការរក្សាទុកប្រតិបត្តិការ!', 'warning');
    }
}

async function deleteTransaction(id) {
    try {
        await deleteDoc(doc(db, COLLECTIONS.transactions, id));
        await stampGlobalUpdate('លុបប្រតិបត្តិការ');
        showToast('បានលុបប្រតិបត្តិការ!', 'info');
    } catch (err) {
        showToast('មិនអាចលុបប្រតិបត្តិការបានទេ!', 'warning');
    }
}

function renderFinance() {
    const selectedMonth = document.getElementById('financeMonthFilter').value;
    const searchQuery = document.getElementById('financeSearchInput').value.toLowerCase().trim();

    const monthTransactions = transactions.filter(t => !selectedMonth || t.date.startsWith(selectedMonth));

    let totalIncome = 0, incomeCount = 0;
    let totalExpense = 0, expenseCount = 0;

    monthTransactions.forEach(t => {
        const amt = Number(t.amount) || 0;
        if (t.type === 'INCOME') {
            totalIncome += amt;
            incomeCount++;
        } else {
            totalExpense += amt;
            expenseCount++;
        }
    });

    const netProfit = totalIncome - totalExpense;

    document.getElementById('statTotalIncome').textContent = formatCurrency(totalIncome);
    document.getElementById('statIncomeCount').textContent = `${incomeCount} ប្រតិបត្តិការចំណូល`;
    document.getElementById('statTotalExpense').textContent = formatCurrency(totalExpense);
    document.getElementById('statExpenseCount').textContent = `${expenseCount} ប្រតិបត្តិការចំណាយ`;

    const netEl = document.getElementById('statNetProfit');
    netEl.textContent = formatCurrency(netProfit);
    netEl.className = `text-2xl sm:text-3xl font-bold mt-1 ${netProfit >= 0 ? 'text-indigo-700' : 'text-rose-600'}`;

    const filtered = monthTransactions
        .filter(t => currentFinanceTypeFilter === 'ALL' || t.type === currentFinanceTypeFilter)
        .filter(t => t.title.toLowerCase().includes(searchQuery) || t.category.toLowerCase().includes(searchQuery))
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    const tbody = document.getElementById('financeTableBody');
    const emptyState = document.getElementById('financeEmptyState');

    if (filtered.length === 0) {
        tbody.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    tbody.innerHTML = filtered.map(item => {
        const isIncome = item.type === 'INCOME';
        const badge = isIncome
            ? `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"><i class="fa-solid fa-arrow-up"></i> ចំណូល</span>`
            : `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200"><i class="fa-solid fa-arrow-down"></i> ចំណាយ</span>`;

        const noteHtml = item.note ? `<span class="block text-xs text-slate-400 mt-0.5">${escapeHtml(item.note)}</span>` : '';

        return `
            <tr class="hover:bg-slate-50/90 transition">
                <td class="py-3.5 px-4">
                    <div class="flex flex-col items-start">
                        <div class="flex items-center gap-2">
                            ${badge}
                            <span class="text-xs text-slate-500 font-medium">${escapeHtml(item.category)}</span>
                        </div>
                        <span class="font-semibold text-slate-900 mt-1">${escapeHtml(item.title)}</span>
                        ${noteHtml}
                    </div>
                </td>
                <td class="py-3.5 px-4 whitespace-nowrap text-xs font-medium text-slate-600">
                    <i class="fa-regular fa-calendar mr-1 text-slate-400"></i> ${item.date}
                </td>
                <td class="py-3.5 px-4 whitespace-nowrap text-right">
                    <span class="font-bold text-base ${isIncome ? 'text-emerald-600' : 'text-rose-600'}">
                        ${isIncome ? '+' : '-'}${formatCurrency(item.amount)}
                    </span>
                </td>
                <td class="py-3.5 px-4 whitespace-nowrap text-center">
                    <button onclick="deleteTransaction('${item.id}')" class="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition" title="លុប">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// =========================================================
// MONTHLY REPORT MODAL
// =========================================================
function openReportModal() {
    const selectedMonth = document.getElementById('monthFilter').value;
    let monthDisplay = "គ្រប់ខែទាំងអស់ (All Time)";

    if (selectedMonth) {
        const [year, month] = selectedMonth.split('-');
        const monthIdx = parseInt(month, 10) - 1;
        monthDisplay = `ខែ${khmerMonths[monthIdx]} ឆ្នាំ ${year}`;
    }

    const monthVideos = videos.filter(v => !selectedMonth || v.date.startsWith(selectedMonth));

    let totalViews = 0, fbViews = 0, fbCount = 0, ttViews = 0, ttCount = 0;
    let topVideo = null;

    monthVideos.forEach(v => {
        const views = Number(v.views) || 0;
        totalViews += views;
        if (v.platform === 'Facebook') {
            fbViews += views;
            fbCount++;
        } else if (v.platform === 'TikTok') {
            ttViews += views;
            ttCount++;
        }
        if (!topVideo || views > Number(topVideo.views)) {
            topVideo = v;
        }
    });

    const monthTransactions = transactions.filter(t => !selectedMonth || t.date.startsWith(selectedMonth));
    let totalIncome = 0, totalExpense = 0;
    monthTransactions.forEach(t => {
        const amt = Number(t.amount) || 0;
        if (t.type === 'INCOME') totalIncome += amt;
        else totalExpense += amt;
    });
    const netProfit = totalIncome - totalExpense;

    document.getElementById('reportMonthLabel').textContent = `ប្រចាំ${monthDisplay}`;
    document.getElementById('repTotalVideos').textContent = formatNumber(monthVideos.length);
    document.getElementById('repTotalViews').textContent = formatNumber(totalViews);
    document.getElementById('repFbSummary').textContent = `${fbCount} វីដេអូ / ${formatNumber(fbViews)} views`;
    document.getElementById('repTtSummary').textContent = `${ttCount} វីដេអូ / ${formatNumber(ttViews)} views`;

    const topContainer = document.getElementById('repTopVideoContainer');
    if (topVideo) {
        topContainer.classList.remove('hidden');
        document.getElementById('repTopVideoTitle').textContent = topVideo.title;
        document.getElementById('repTopVideoStats').textContent = `${topVideo.platform} • ${formatNumber(topVideo.views)} Views • ផុសថ្ងៃទី ${topVideo.date}`;
    } else {
        topContainer.classList.add('hidden');
    }

    const modal = document.getElementById('reportModal');
    modal.dataset.summary = JSON.stringify({
        monthDisplay,
        totalVideos: monthVideos.length,
        totalViews,
        fbCount,
        fbViews,
        ttCount,
        ttViews,
        topVideo,
        totalIncome,
        totalExpense,
        netProfit
    });

    updateReportTextPreview();
    openModal('reportModal');
}

function updateReportTextPreview() {
    const modal = document.getElementById('reportModal');
    if (!modal || !modal.dataset.summary) return;

    const data = JSON.parse(modal.dataset.summary);
    const creatorName = document.getElementById('creatorNameInput').value.trim() || 'Hoeun Leanghak';

    let reportMsg = `📊 របាយការណ៍ការងារប្រចាំ${data.monthDisplay}\n`;
    reportMsg += `🏢 ស្ទូឌីយោ៖ LEANGHAK STUDIO\n`;
    reportMsg += `👤 អ្នកផលិតមាតិកា៖ ${creatorName}\n`;
    reportMsg += `━━━━━━━━━━━━━━━━━━━━\n`;
    reportMsg += `🎬 វីដេអូផុសសរុប៖ ${formatNumber(data.totalVideos)} វីដេអូ\n`;
    reportMsg += `👁️ អ្នកមើលសរុប (Total Views)៖ ${formatNumber(data.totalViews)} Views\n\n`;
    reportMsg += `📌 លម្អិតតាម Platform៖\n`;
    reportMsg += `• Facebook: ${data.fbCount} វីដេអូ (${formatNumber(data.fbViews)} Views)\n`;
    reportMsg += `• TikTok: ${data.ttCount} វីដេអូ (${formatNumber(data.ttViews)} Views)\n`;

    if (data.topVideo) {
        reportMsg += `\n🏆 វីដេអូផ្ទុះជាងគេប្រចាំខែ៖\n`;
        reportMsg += `"${data.topVideo.title}" (${data.topVideo.platform} - ${formatNumber(data.topVideo.views)} Views)\n`;
    }

    if (data.totalIncome > 0 || data.totalExpense > 0) {
        reportMsg += `\n💰 សង្ខេបចំណូល-ចំណាយប្រចាំខែ៖\n`;
        reportMsg += `• ចំណូលសរុប៖ ${formatCurrency(data.totalIncome)}\n`;
        reportMsg += `• ចំណាយសរុប៖ ${formatCurrency(data.totalExpense)}\n`;
        reportMsg += `• ចំណេញសុទ្ធ៖ ${formatCurrency(data.netProfit)}\n`;
    }

    reportMsg += `━━━━━━━━━━━━━━━━━━━━\n`;
    reportMsg += `សូមគោរពជូនមេពិនិត្យ និងផ្តល់មតិកែលម្អ។ សូមអរគុណ! 🙏`;

    document.getElementById('telegramReportText').value = reportMsg;
}

async function copyReportToClipboard() {
    const textarea = document.getElementById('telegramReportText');
    if (!textarea) return;

    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(textarea.value);
        } else {
            textarea.focus();
            textarea.select();
            const copied = document.execCommand('copy');
            if (!copied) throw new Error('Clipboard copy unavailable');
        }
        showToast('បាន Copy របាយការណ៍រួចរាល់!', 'success');
    } catch (err) {
        textarea.focus();
        textarea.select();
        showToast('មិនអាច Copy ដោយស្វ័យប្រវត្តិបានទេ។ សូមចុច Ctrl+C។', 'warning');
    }
}

// =========================================================
// UTILITIES & WINDOW EXPORTS
// =========================================================
function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
}

function safeExternalUrl(value) {
    try {
        const url = new URL(String(value || '').trim());
        return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch {
        return '';
    }
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    const colors = {
        success: 'bg-emerald-600 text-white',
        info: 'bg-slate-900 text-white',
        warning: 'bg-amber-600 text-white'
    };
    const icons = {
        success: 'fa-circle-check',
        info: 'fa-circle-info',
        warning: 'fa-triangle-exclamation'
    };

    toast.className = `${colors[type] || colors.info} px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-xs sm:text-sm font-medium transform transition-all duration-300 translate-y-4 opacity-0 pointer-events-auto max-w-sm`;
    toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info} text-base"></i><span>${escapeHtml(message)}</span>`;

    container.appendChild(toast);
    requestAnimationFrame(() => {
        toast.classList.remove('translate-y-4', 'opacity-0');
    });

    setTimeout(() => {
        toast.classList.add('translate-y-4', 'opacity-0');
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

Object.assign(window, {
    switchMainTab,
    syncMonthFilters,
    setPlatformFilter,
    handleAddVideo,
    deleteVideo,
    openEditModal,
    saveEditedVideo,
    updateAddGoalPreview,
    updateEditGoalPreview,
    setScheduleStatusFilter,
    handleAddSchedule,
    updateScheduleStatus,
    deleteSchedule,
    openPublishScheduleModal,
    confirmPublishSchedule,
    updateFinanceCategoryOptions,
    setFinanceTypeFilter,
    handleAddTransaction,
    deleteTransaction,
    openReportModal,
    updateReportTextPreview,
    copyReportToClipboard,
    openGoalModal,
    saveMonthlyGoal,
    saveCreatorName,
    saveApiSettings,
    syncAndSumViewsAPI,
    exportBackupJSON,
    exportVideosCSV,
    confirmClearAllData,
    openModal,
    closeModal,
    renderApp,
    renderFinance
});

initApp();
