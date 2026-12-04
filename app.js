const firebaseConfig = {
  apiKey: "AIzaSyChGpKX4Vbtgzi2RYkNUtGS1myxEJPv-80",
  authDomain: "content-a224a.firebaseapp.com",
  projectId: "content-a224a",
  storageBucket: "content-a224a.firebasestorage.app",
  messagingSenderId: "92270400461",
  appId: "1:92270400461:web:a06c07c73e121c4253aa84",
  measurementId: "G-7BJ0FTJQP8"
};

// Local calendar date helper: unlike toISOString(), this does not shift dates to UTC.
function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

const STORAGE_KEYS = {
            videos: 'creatorpulse_videos_v1',
            schedules: 'creatorpulse_schedules_v1',
            transactions: 'creatorpulse_transactions_v1',
            cleared: 'creatorpulse_cleared_v1'
        };

        let videos = [];
        let schedules = [];
        let transactions = [];
        let currentPlatformFilter = 'ALL';
        let currentScheduleStatusFilter = 'ALL';
        let currentFinanceTypeFilter = 'ALL';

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

        function saveAllToStorage() {
            try {
                localStorage.setItem(STORAGE_KEYS.videos, JSON.stringify(videos));
                localStorage.setItem(STORAGE_KEYS.schedules, JSON.stringify(schedules));
                localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
            } catch (err) {
                console.error("Error saving to localStorage:", err);
                showToast('មិនអាចរក្សាទុកទិន្នន័យបានទេ។ សូមពិនិត្យទំហំ Browser Storage។', 'warning');
            }
        }

        function getSampleData() {
            const now = new Date();
            const yyyy = now.getFullYear();
            const mm = String(now.getMonth() + 1).padStart(2, '0');

            return [
                {
                    id: 'vid_101',
                    platform: 'TikTok',
                    title: 'គន្លឹះកាត់តវីដេអូតាមទូរស័ព្ទឱ្យមើលទៅដូចកាមេរ៉ាអាជីព 🎬',
                    url: 'https://www.tiktok.com/@creator/video/7391029381',
                    date: `${yyyy}-${mm}-02`,
                    views: 145800
                },
                {
                    id: 'vid_102',
                    platform: 'Facebook',
                    title: 'Review ហាងកាហ្វេបរិយាកាសល្អកណ្តាលក្រុងភ្នំពេញ ☕',
                    url: 'https://www.facebook.com/watch/?v=1029384756',
                    date: `${yyyy}-${mm}-05`,
                    views: 68400
                },
                {
                    id: 'vid_103',
                    platform: 'TikTok',
                    title: '១ថ្ងៃជាមួយ Content Creator ធ្វើអ្វីខ្លះ? (Day in the life)',
                    url: 'https://www.tiktok.com/@creator/video/7391029999',
                    date: `${yyyy}-${mm}-10`,
                    views: 210500
                },
                {
                    id: 'vid_104',
                    platform: 'Facebook',
                    title: 'របៀបរៀបចំភ្លើង Studio ងាយៗចំណាយតិច 💡',
                    url: 'https://www.facebook.com/watch/?v=9988776655',
                    date: `${yyyy}-${mm}-14`,
                    views: 42300
                }
            ];
        }

        function getSampleSchedules() {
            const now = new Date();
            const tomorrow = new Date(now);
            tomorrow.setDate(now.getDate() + 1);
            const nextThreeDays = new Date(now);
            nextThreeDays.setDate(now.getDate() + 3);

            return [
                {
                    id: 'sch_101',
                    title: 'ថត Review ម៉ាស៊ីនឆុងកាហ្វេខ្នាតតូចសម្រាប់ប្រើនៅផ្ទះ ☕',
                    platform: 'Both (FB & TikTok)',
                    date: getLocalDateString(tomorrow),
                    time: '09:30',
                    status: 'ត្រៀមថត',
                    notes: 'ទីតាំង៖ ផ្ទះបាយ Studio, ត្រៀមគ្រាប់កាហ្វេ និងកែវថ្លា'
                },
                {
                    id: 'sch_102',
                    title: 'វីដេអូអប់រំ៖ ៥ តិចនិកសន្សំសំចៃពេលវេលាសម្រាប់អ្នកធ្វើការ',
                    platform: 'TikTok',
                    date: getLocalDateString(nextThreeDays),
                    time: '14:00',
                    status: 'កាត់តរួច',
                    notes: 'កាត់តរួចរាល់ រង់ចាំផុសម៉ោង ៧ យប់'
                }
            ];
        }

        function getSampleTransactions() {
            const now = new Date();
            const yyyy = now.getFullYear();
            const mm = String(now.getMonth() + 1).padStart(2, '0');

            return [
                {
                    id: 'fin_101',
                    type: 'INCOME',
                    title: 'ទទួលបាន Sponsor ថត Review ហាងកាហ្វេ',
                    category: 'Sponsor / ផ្សព្វផ្សាយផលិតផល',
                    date: `${yyyy}-${mm}-05`,
                    amount: 150.00,
                    note: 'បង់តាម ABA រួចរាល់'
                },
                {
                    id: 'fin_102',
                    type: 'EXPENSE',
                    title: 'ចំណាយ Boost វីដេអូលើ Facebook Page',
                    category: 'Boost Ads / ផ្សព្វផ្សាយវីដេអូ',
                    date: `${yyyy}-${mm}-06`,
                    amount: 25.00,
                    note: 'Boost រយៈពេល ៣ ថ្ងៃ'
                },
                {
                    id: 'fin_103',
                    type: 'INCOME',
                    title: 'ចំណូលពី TikTok Affiliate ប្រចាំសប្តាហ៍',
                    category: 'Affiliate Commission (កម្រៃជើងសារ)',
                    date: `${yyyy}-${mm}-12`,
                    amount: 68.50,
                    note: 'ដកប្រាក់រួចរាល់'
                }
            ];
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

            updateFinanceCategoryOptions();

            const savedVideos = localStorage.getItem(STORAGE_KEYS.videos);
            const savedSchedules = localStorage.getItem(STORAGE_KEYS.schedules);
            const savedTransactions = localStorage.getItem(STORAGE_KEYS.transactions);
            const isCleared = localStorage.getItem(STORAGE_KEYS.cleared) === 'true';

            try {
                if (savedVideos !== null || savedSchedules !== null || savedTransactions !== null || isCleared) {
                    videos = savedVideos ? JSON.parse(savedVideos) : [];
                    schedules = savedSchedules ? JSON.parse(savedSchedules) : [];
                    transactions = savedTransactions ? JSON.parse(savedTransactions) : [];
                    if (!Array.isArray(videos)) videos = [];
                    if (!Array.isArray(schedules)) schedules = [];
                    if (!Array.isArray(transactions)) transactions = [];
                } else {
                    videos = getSampleData();
                    schedules = getSampleSchedules();
                    transactions = getSampleTransactions();
                    saveAllToStorage();
                }
            } catch (err) {
                console.error('Saved CreatorPulse data is invalid:', err);
                videos = [];
                schedules = [];
                transactions = [];
                showToast('ទិន្នន័យចាស់មិនអាចអានបាន។ សូមពិនិត្យ ឬសម្អាតទិន្នន័យ Local Storage។', 'warning');
            }

            renderApp();
            renderSchedules();
            renderFinance();
        }

        function syncMonthFilters(val) {
            document.getElementById('monthFilter').value = val;
            document.getElementById('financeMonthFilter').value = val;
            renderApp();
            renderFinance();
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

        function confirmClearAllData() {
            videos = [];
            schedules = [];
            transactions = [];
            localStorage.setItem(STORAGE_KEYS.cleared, 'true');
            saveAllToStorage();

            renderApp();
            renderSchedules();
            renderFinance();
            closeModal('clearAllModal');
            showToast('បានសម្អាតទិន្នន័យទាំងអស់ដោយជោគជ័យ!', 'success');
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
        // JS MODULE 1: ANALYTICS, AUTO VIEWS & REPORT (START)
        // =========================================================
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

            document.getElementById('statTotalViews').textContent = formatNumber(totalViews);
            document.getElementById('statTotalVideos').textContent = formatNumber(totalVideos);
            document.getElementById('statAvgViews').textContent = `មធ្យម ${formatNumber(avgViews)} views/វីដេអូ`;
            document.getElementById('statFbViews').textContent = formatNumber(fbViews);
            document.getElementById('statFbVideos').textContent = `${fbCount} វីដេអូ`;
            document.getElementById('statFbPercent').textContent = `${fbPercent}%`;
            document.getElementById('statTtViews').textContent = formatNumber(ttViews);
            document.getElementById('statTtVideos').textContent = `${ttCount} វីដេអូ`;
            document.getElementById('statTtPercent').textContent = `${ttPercent}%`;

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

                    return `
                        <tr class="hover:bg-slate-50/90 transition">
                            <td class="py-3.5 px-4">
                                <div class="flex flex-col items-start">
                                    ${badgeHtml}
                                    <span class="font-semibold text-slate-900 mt-1.5">${escapeHtml(video.title)}</span>
                                    ${linkHtml}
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

        function handleAddVideo(e) {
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

            const newVideo = {
                id: 'vid_' + Date.now(),
                platform,
                title,
                url,
                date,
                views
            };

            videos.unshift(newVideo);
            localStorage.removeItem(STORAGE_KEYS.cleared);
            saveAllToStorage();
            syncMonthFilters(date.substring(0, 7));

            document.getElementById('videoTitle').value = '';
            document.getElementById('videoUrl').value = '';
            document.getElementById('videoViews').value = '';

            showToast('បានរក្សាទុកវីដេអូ និងបូកសរុប Views រួចរាល់!', 'success');
        }

        function simulateFetchSingleVideo() {
            const sampleTitles = [
                'គន្លឹះថតរូប និងវីដេអូឱ្យទាក់ទាញអ្នកមើល ១០០ពាន់នាក់ 🔥',
                'ប្រៀបធៀបកាមេរ៉ាទូរស័ព្ទស៊េរីថ្មីសម្រាប់ Creator 📱',
                '៣ ចំណុចធ្វើឱ្យវីដេអូ TikTok ឡើង For You លឿន 🚀'
            ];
            const randomTitle = sampleTitles[Math.floor(Math.random() * sampleTitles.length)];
            const randomViews = Math.floor(Math.random() * 85000) + 5000;
            const platform = document.querySelector('input[name="platform"]:checked').value;

            document.getElementById('videoTitle').value = randomTitle;
            document.getElementById('videoViews').value = randomViews;
            document.getElementById('videoUrl').value = platform === 'Facebook'
                ? 'https://www.facebook.com/watch/?v=' + Math.floor(100000000 + Math.random() * 900000000)
                : 'https://www.tiktok.com/@creator/video/' + Math.floor(7300000000 + Math.random() * 900000000);

            showToast('ទាញទិន្នន័យសាកល្បងពី API រួចរាល់!', 'info');
        }

        function syncAllFromAPI() {
            // No official Facebook/ TikTok API credentials or server integration exist in this
            // standalone version. Never fabricate view growth: keep saved figures unchanged.
            showToast(
                'មិនទាន់ភ្ជាប់ API ផ្លូវការទេ។ សូមកែ Views ដោយដៃ ឬភ្ជាប់ API នៅពេលក្រោយ។',
                'warning'
            );
        }

        function deleteVideo(id) {
            videos = videos.filter(v => v.id !== id);
            saveAllToStorage();
            renderApp();
            showToast('បានលុបវីដេអូរួចរាល់!', 'info');
        }

        function openEditModal(id) {
            const video = videos.find(v => v.id === id);
            if (!video) return;
            document.getElementById('editVideoId').value = video.id;
            document.getElementById('editVideoTitle').value = video.title;
            document.getElementById('editVideoViews').value = video.views;
            openModal('editModal');
        }

        function saveEditedVideo(e) {
            e.preventDefault();
            const id = document.getElementById('editVideoId').value;
            const newTitle = document.getElementById('editVideoTitle').value.trim();
            const newViews = Number(document.getElementById('editVideoViews').value);
            if (!newTitle || !Number.isInteger(newViews) || !Number.isFinite(newViews) || newViews < 0) {
                showToast('សូមបញ្ចូលចំណងជើង និង Views ជាចំនួនគត់ចាប់ពី 0 ឡើងទៅ។', 'warning');
                return;
            }

            videos = videos.map(v => v.id === id ? { ...v, title: newTitle, views: newViews } : v);
            saveAllToStorage();
            renderApp();
            closeModal('editModal');
            showToast('បានកែប្រែទិន្នន័យរួចរាល់!', 'success');
        }

        function resetDemoData() {
            localStorage.removeItem(STORAGE_KEYS.cleared);
            videos = getSampleData();
            schedules = getSampleSchedules();
            transactions = getSampleTransactions();
            saveAllToStorage();

            const now = new Date();
            const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            syncMonthFilters(currentMonthStr);
            renderSchedules();
            renderFinance();
            showToast('បានស្ដារទិន្នន័យគំរូឡើងវិញ!', 'info');
        }
        // =========================================================
        // JS MODULE 1: ANALYTICS, AUTO VIEWS & REPORT (END)
        // =========================================================

        // =========================================================
        // JS MODULE 3: INCOME & EXPENSE / FINANCE (START)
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

        function handleAddTransaction(e) {
            e.preventDefault();
            const type = document.querySelector('input[name="finType"]:checked').value;
            const title = document.getElementById('finTitle').value.trim();
            const category = document.getElementById('finCategory').value;
            const date = document.getElementById('finDate').value;
            const amount = parseFloat(document.getElementById('finAmount').value) || 0;
            const note = document.getElementById('finNote').value.trim();

            if (!title || !date || amount <= 0) return;

            const newTx = {
                id: 'fin_' + Date.now(),
                type,
                title,
                category,
                date,
                amount,
                note
            };

            transactions.unshift(newTx);
            localStorage.removeItem(STORAGE_KEYS.cleared);
            saveAllToStorage();
            syncMonthFilters(date.substring(0, 7));

            document.getElementById('finTitle').value = '';
            document.getElementById('finAmount').value = '';
            document.getElementById('finNote').value = '';

            showToast(type === 'INCOME' ? 'បានរក្សាទុកចំណូលថ្មី!' : 'បានរក្សាទុកចំណាយថ្មី!', 'success');
        }

        function deleteTransaction(id) {
            transactions = transactions.filter(t => t.id !== id);
            saveAllToStorage();
            renderFinance();
            showToast('បានលុបប្រតិបត្តិការ!', 'info');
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
        // JS MODULE 3: INCOME & EXPENSE / FINANCE (END)
        // =========================================================

        // =========================================================
        // JS MODULE 2: FILMING SCHEDULE (START)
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

        function handleAddSchedule(e) {
            e.preventDefault();
            const title = document.getElementById('schedTitle').value.trim();
            const platform = document.getElementById('schedPlatform').value;
            const date = document.getElementById('schedDate').value;
            const time = document.getElementById('schedTime').value;
            const status = document.getElementById('schedStatus').value;
            const notes = document.getElementById('schedNotes').value.trim();

            if (!title || !date) return;

            const newSchedule = {
                id: 'sch_' + Date.now(),
                title,
                platform,
                date,
                time,
                status,
                notes
            };

            schedules.unshift(newSchedule);
            localStorage.removeItem(STORAGE_KEYS.cleared);
            saveAllToStorage();

            document.getElementById('schedTitle').value = '';
            document.getElementById('schedNotes').value = '';
            renderSchedules();
            showToast('បានបញ្ចូលកាលវិភាគថតថ្មីរួចរាល់!', 'success');
        }

        function updateScheduleStatus(id, newStatus) {
            schedules = schedules.map(s => s.id === id ? { ...s, status: newStatus } : s);
            saveAllToStorage();
            renderSchedules();
            showToast(`បានប្តូរស្ថានភាពទៅជា "${newStatus}"`, 'info');
        }

        function deleteSchedule(id) {
            schedules = schedules.filter(s => s.id !== id);
            saveAllToStorage();
            renderSchedules();
            showToast('បានលុបកាលវិភាគថត!', 'info');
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

        function confirmPublishSchedule(e) {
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
            const todayStr = getLocalDateString();

            const newVid = {
                id: 'vid_' + Date.now(),
                platform,
                title,
                url,
                date: todayStr,
                views
            };

            videos.unshift(newVid);
            schedules = schedules.map(s => s.id === schedId ? { ...s, status: 'រួចរាល់' } : s);
            saveAllToStorage();

            closeModal('publishScheduleModal');
            renderApp();
            renderSchedules();
            showToast('បានបញ្ជូនវីដេអូចូលក្នុងបញ្ជីរាប់ Views រួចរាល់!', 'success');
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
        // JS MODULE 2: FILMING SCHEDULE (END)
        // =========================================================

        // =========================================================
        // JS MODULE 1B: MONTHLY REPORT MODAL (START)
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
            const creatorName = document.getElementById('creatorNameInput').value.trim() || 'Content Creator';

            let reportMsg = `📊 របាយការណ៍ការងារប្រចាំ${data.monthDisplay}\n`;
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
        // JS MODULE 1B: MONTHLY REPORT MODAL (END)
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

        initApp();
