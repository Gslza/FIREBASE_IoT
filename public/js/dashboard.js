/**
 * ============================================================
 * Dashboard Controller
 * ============================================================
 * File: dashboard.js
 * Deskripsi: Modul utama yang menginisialisasi dan mengontrol
 *            seluruh komponen dashboard, termasuk navigasi,
 *            tema, toast notification, dan update UI.
 * ============================================================
 */

// ==================== INISIALISASI ====================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('[Dashboard] Menginisialisasi...');

    // 1. Muat preferensi tampilan dari LocalStorage
    loadThemePreference();

    // 2. Setup navigasi sidebar
    setupNavigation();

    // 3. Setup toggle tema
    setupThemeToggle();

    // 4. Setup sidebar mobile
    setupSidebar();

    // 5. Inisialisasi Chart.js
    ChartService.init();

    // 6. Inisialisasi kontrol relay
    RelayControl.init();

    // 7. Inisialisasi voice control
    VoiceControl.init();

    // 8. Inisialisasi pengujian
    TestingService.init();

    // 9. Setup log
    setupLogs();

    // 10. Setup pengaturan
    setupSettings();

    // 11. Setup tombol reset grafik
    setupChartResets();

    // 11.5. Setup binding autentikasi (login & logout)
    setupAuthBindings();

    // 12. Inisialisasi Firebase (terakhir)
    try {
        await FirebaseService.init();
    } catch (error) {
        console.error('[Dashboard] Gagal inisialisasi Firebase:', error);
        showToast('Gagal terhubung ke Firebase: ' + error.message, 'error');
    }

    console.log('[Dashboard] Inisialisasi selesai!');
});

// ==================== NAVIGASI ====================

/**
 * Setup navigasi antar halaman menggunakan sidebar
 */
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page');
    const pageTitle = document.getElementById('pageTitle');

    const pageTitles = {
        'dashboard': 'Dashboard',
        'relay': 'Kontrol Relay',
        'voice': 'Perintah Suara',
        'chart': 'Grafik Sensor',
        'testing': 'Pengujian Sistem',
        'logs': 'Log Aktivitas',
        'settings': 'Pengaturan'
    };

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetPage = item.dataset.page;

            // Update active nav
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');

            // Update active page
            pages.forEach(p => p.classList.remove('active'));
            const targetEl = document.getElementById(`page-${targetPage}`);
            if (targetEl) targetEl.classList.add('active');

            // Update title
            if (pageTitle) pageTitle.textContent = pageTitles[targetPage] || 'Dashboard';

            // Tutup sidebar pada mobile
            closeSidebar();

            // Refresh log jika pindah ke halaman log
            if (targetPage === 'logs') {
                refreshLogs();
            }
        });
    });
}

// ==================== SIDEBAR ====================

function setupSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const openBtn = document.getElementById('sidebarOpen');
    const closeBtn = document.getElementById('sidebarClose');

    openBtn?.addEventListener('click', () => {
        sidebar?.classList.add('open');
        overlay?.classList.add('active');
    });

    closeBtn?.addEventListener('click', closeSidebar);
    overlay?.addEventListener('click', closeSidebar);
}

function closeSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebarOverlay')?.classList.remove('active');
}

// ==================== TEMA ====================

function setupThemeToggle() {
    const toggle = document.getElementById('themeToggle');
    const darkModeSwitch = document.getElementById('settingDarkMode');

    toggle?.addEventListener('click', () => {
        toggleTheme();
    });

    darkModeSwitch?.addEventListener('change', (e) => {
        setTheme(e.target.checked ? 'dark' : 'light');
    });
}

function loadThemePreference() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
}

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);

    const icon = document.querySelector('#themeToggle .material-icons-round');
    if (icon) icon.textContent = theme === 'dark' ? 'light_mode' : 'dark_mode';

    const darkModeSwitch = document.getElementById('settingDarkMode');
    if (darkModeSwitch) darkModeSwitch.checked = (theme === 'dark');
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    setTheme(current === 'dark' ? 'light' : 'dark');
}

// ==================== UPDATE UI FUNCTIONS ====================

/**
 * Update data sensor pada dashboard
 * Dipanggil oleh FirebaseService saat data sensor berubah
 */
function updateDashboardSensor() {
    const temp = systemState.temperature;
    const hum = systemState.humidity;

    // Update nilai
    const dashTemp = document.getElementById('dashTemp');
    const dashHum = document.getElementById('dashHum');
    if (dashTemp && temp !== null) dashTemp.textContent = temp.toFixed(1);
    if (dashHum && hum !== null) dashHum.textContent = hum.toFixed(1);

    // Update indikator suhu
    const tempIndicator = document.getElementById('tempIndicator');
    const tempCard = document.getElementById('tempCard');
    if (tempIndicator && temp !== null) {
        const icon = tempIndicator.querySelector('.material-icons-round');
        if (temp < 20) {
            icon.textContent = 'ac_unit';
            icon.style.color = '#3b82f6';
        } else if (temp <= 35) {
            icon.textContent = 'sentiment_satisfied';
            icon.style.color = '#10b981';
        } else {
            icon.textContent = 'local_fire_department';
            icon.style.color = '#ef4444';
        }
    }

    // Update indikator kelembapan
    const humIndicator = document.getElementById('humIndicator');
    if (humIndicator && hum !== null) {
        const icon = humIndicator.querySelector('.material-icons-round');
        if (hum < 30) {
            icon.textContent = 'water_drop';
            icon.style.color = '#f59e0b';
        } else if (hum <= 70) {
            icon.textContent = 'sentiment_satisfied';
            icon.style.color = '#10b981';
        } else {
            icon.textContent = 'waves';
            icon.style.color = '#3b82f6';
        }
    }

    // Update waktu terakhir
    const lastUpdate = document.getElementById('dashLastUpdate');
    if (lastUpdate) {
        lastUpdate.textContent = 'Terakhir: ' + new Date().toLocaleTimeString('id-ID');
    }
}

/**
 * Update status ESP32
 * Dipanggil oleh FirebaseService saat status berubah
 */
function updateESPStatus() {
    const isOnline = systemState.espOnline;
    const rssi = systemState.wifiRSSI;

    // Update dashboard
    const dashESP = document.getElementById('dashESPStatus');
    if (dashESP) {
        dashESP.textContent = isOnline ? 'Online' : 'Offline';
        dashESP.style.color = isOnline ? 'var(--accent-success)' : 'var(--accent-danger)';
    }

    const dashRSSI = document.getElementById('dashRSSI');
    if (dashRSSI) {
        dashRSSI.textContent = rssi + ' dBm';
    }

    // Update topbar connection status
    const connStatus = document.getElementById('connectionStatus');
    if (connStatus) {
        const dot = connStatus.querySelector('.status-dot');
        const label = connStatus.querySelector('.status-label');
        if (dot) {
            dot.classList.toggle('online', isOnline);
            dot.classList.toggle('offline', !isOnline);
        }
        if (label) label.textContent = isOnline ? 'Online' : 'Offline';
    }

    // Update sidebar device status
    const sidebarStatus = document.getElementById('sidebarDeviceStatus');
    if (sidebarStatus) {
        const dot = sidebarStatus.querySelector('.status-dot');
        const text = sidebarStatus.querySelector('.status-text');
        if (dot) {
            dot.classList.toggle('online', isOnline);
            dot.classList.toggle('offline', !isOnline);
        }
        if (text) text.textContent = isOnline ? 'ESP32 Online' : 'ESP32 Offline';
    }
}

// ==================== LOG AKTIVITAS ====================

let logFilter = 'ALL';

function setupLogs() {
    document.getElementById('logFilter')?.addEventListener('change', (e) => {
        logFilter = e.target.value;
        refreshLogs();
    });

    document.getElementById('btnRefreshLogs')?.addEventListener('click', refreshLogs);
}

async function refreshLogs() {
    const container = document.getElementById('logContainer');
    if (!container) return;

    container.innerHTML = '<div class="empty-state"><div class="spinner" style="border-color: var(--text-tertiary); border-top-color: var(--accent-primary);"></div><p>Memuat log...</p></div>';

    const logs = await FirebaseService.getLogs(APP_CONFIG.MAX_LOGS_DISPLAY);

    if (logs.length === 0) {
        container.innerHTML = '<div class="empty-state"><span class="material-icons-round">article</span><p>Belum ada log aktivitas</p></div>';
        return;
    }

    const filteredLogs = logFilter === 'ALL' ? logs : logs.filter(l => l.type === logFilter);

    if (filteredLogs.length === 0) {
        container.innerHTML = `<div class="empty-state"><span class="material-icons-round">filter_list_off</span><p>Tidak ada log untuk filter "${logFilter}"</p></div>`;
        return;
    }

    container.innerHTML = filteredLogs.map(log => {
        const time = log.timestamp ? new Date(log.timestamp).toLocaleString('id-ID') : '--';
        return `
            <div class="log-item">
                <span class="log-type ${log.type}">${log.type}</span>
                <span class="log-source">${log.source || 'System'}</span>
                <span class="log-message">${log.message || '-'}</span>
                <span class="log-time">${time}</span>
            </div>
        `;
    }).join('');
}

// ==================== PENGATURAN ====================

function setupSettings() {
    // Offline timeout
    const offlineTimeout = document.getElementById('settingOfflineTimeout');
    if (offlineTimeout) {
        const saved = localStorage.getItem('offlineTimeout');
        if (saved) offlineTimeout.value = parseInt(saved) / 1000;

        offlineTimeout.addEventListener('change', (e) => {
            const ms = parseInt(e.target.value) * 1000;
            localStorage.setItem('offlineTimeout', ms);
            showToast(`Batas offline diatur ke ${e.target.value} detik`, 'info');
        });
    }

    // Command timeout
    const cmdTimeout = document.getElementById('settingCmdTimeout');
    if (cmdTimeout) {
        const saved = localStorage.getItem('cmdTimeout');
        if (saved) cmdTimeout.value = parseInt(saved) / 1000;

        cmdTimeout.addEventListener('change', (e) => {
            const ms = parseInt(e.target.value) * 1000;
            localStorage.setItem('cmdTimeout', ms);
            showToast(`Batas timeout command diatur ke ${e.target.value} detik`, 'info');
        });
    }
}

// ==================== CHART RESETS ====================

function setupChartResets() {
    document.getElementById('resetTempChart')?.addEventListener('click', () => {
        ChartService.resetChart('temp');
        showToast('Grafik suhu direset', 'info');
    });

    document.getElementById('resetHumChart')?.addEventListener('click', () => {
        ChartService.resetChart('hum');
        showToast('Grafik kelembapan direset', 'info');
    });
}

// ==================== TOAST NOTIFICATION ====================

/**
 * Menampilkan notifikasi toast
 * @param {string} message - Pesan notifikasi
 * @param {string} type - Tipe: success, error, warning, info
 */
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const icons = {
        success: 'check_circle',
        error: 'error',
        warning: 'warning',
        info: 'info'
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span class="material-icons-round">${icons[type] || 'info'}</span>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    // Hapus setelah 4 detik
    setTimeout(() => {
        toast.remove();
    }, 4000);
}

// ==================== AUTHENTICATION UI BINDINGS ====================

function setupAuthBindings() {
    const loginForm = document.getElementById('loginForm');
    const emailInput = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');
    const rememberCheckbox = document.getElementById('rememberMe');
    const loginSubmitBtn = document.getElementById('loginSubmitBtn');
    const loginAlert = document.getElementById('loginAlert');
    const passwordToggle = document.getElementById('passwordToggle');
    const passwordToggleIcon = document.getElementById('passwordToggleIcon');
    const logoutBtn = document.getElementById('btnLogout');

    // Load remembered email
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    const rememberMeChecked = localStorage.getItem('rememberMe') === 'true';

    if (rememberedEmail && emailInput) {
        emailInput.value = rememberedEmail;
    }
    if (rememberCheckbox) {
        rememberCheckbox.checked = rememberMeChecked;
    }

    // Toggle Password Visibility
    passwordToggle?.addEventListener('click', () => {
        const isPassword = passwordInput.type === 'password';
        passwordInput.type = isPassword ? 'text' : 'password';
        passwordToggleIcon.textContent = isPassword ? 'visibility' : 'visibility_off';
    });

    // Form Submit (Login)
    loginForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const remember = rememberCheckbox ? rememberCheckbox.checked : false;

        // Reset state button dan alert
        if (loginAlert) {
            loginAlert.classList.add('hidden');
            loginAlert.textContent = '';
        }
        
        // Show spinner, disable button
        if (loginSubmitBtn) {
            loginSubmitBtn.disabled = true;
            const btnText = loginSubmitBtn.querySelector('.btn-text');
            const btnSpinner = loginSubmitBtn.querySelector('.btn-spinner');
            if (btnText) btnText.textContent = 'Menghubungkan...';
            if (btnSpinner) btnSpinner.classList.remove('hidden');
        }

        try {
            await FirebaseService.login(email, password, remember);
            // Sukses login akan memicu onAuthStateChanged di FirebaseService, 
            // sehingga card overlay ditutup secara otomatis di sana.
        } catch (error) {
            // Tampilkan error ke alert card
            if (loginAlert) {
                loginAlert.classList.remove('hidden');
                loginAlert.innerHTML = `<span class="material-icons-round" style="margin-right: 0.5rem; font-size: 1.2rem;">error</span> ${error.message}`;
            }
            
            // Restore button state
            if (loginSubmitBtn) {
                loginSubmitBtn.disabled = false;
                const btnText = loginSubmitBtn.querySelector('.btn-text');
                const btnSpinner = loginSubmitBtn.querySelector('.btn-spinner');
                if (btnText) btnText.textContent = 'Masuk';
                if (btnSpinner) btnSpinner.classList.add('hidden');
            }
        }
    });

    // Logout Click
    logoutBtn?.addEventListener('click', async (e) => {
        e.preventDefault();
        
        // Konfirmasi logout sederhana
        if (confirm('Apakah Anda yakin ingin keluar dari dashboard?')) {
            // Restore button login ke semula jika user logout nanti
            if (loginSubmitBtn) {
                loginSubmitBtn.disabled = false;
                const btnText = loginSubmitBtn.querySelector('.btn-text');
                const btnSpinner = loginSubmitBtn.querySelector('.btn-spinner');
                if (btnText) btnText.textContent = 'Masuk';
                if (btnSpinner) btnSpinner.classList.add('hidden');
            }
            
            // Bersihkan input password saat logout
            if (passwordInput) passwordInput.value = '';

            await FirebaseService.logout();
        }
    });
}
