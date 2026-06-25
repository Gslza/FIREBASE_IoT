/**
 * ============================================================
 * Firebase Service
 * ============================================================
 * File: firebase-service.js
 * Deskripsi: Layanan Firebase untuk komunikasi Realtime Database.
 *            Mengelola listener, pengiriman data, dan sinkronisasi.
 * ============================================================
 */

const FirebaseService = {
    // Referensi Firebase
    _refs: {},
    _listeners: [],
    _initialized: false,

    /**
     * Inisialisasi Firebase dengan Authentication
     */
    async init() {
        const overlay = document.getElementById('authOverlay');
        const statusText = document.getElementById('authStatusText');
        const progressBar = document.getElementById('authProgressBar');
        const loadingCard = document.getElementById('authLoadingCard');
        const loginCard = document.getElementById('authLoginCard');

        try {
            // Tahap 1: Tunggu Firebase SDK
            this._updateAuthUI(statusText, progressBar, 'Memuat Firebase SDK...', 10);
            await this._waitForFirebase();

            // Tahap 2: Inisialisasi Firebase App
            this._updateAuthUI(statusText, progressBar, 'Menginisialisasi Firebase...', 25);
            const { initializeApp, getDatabase, getAuth, onAuthStateChanged } = window.firebaseModules;
            
            firebaseApp = initializeApp(firebaseConfig);
            database = getDatabase(firebaseApp);
            firebaseAuth = getAuth(firebaseApp);

            // Tahap 3: Monitor Auth State secara real-time
            this._updateAuthUI(statusText, progressBar, 'Memverifikasi status login...', 50);
            
            onAuthStateChanged(firebaseAuth, async (user) => {
                if (user) {
                    authUser = user;
                    console.log('[Auth] User terautentikasi:', user.email);
                    
                    // Update user email di sidebar
                    const emailEl = document.getElementById('sidebarUserEmail');
                    if (emailEl) emailEl.textContent = user.email;

                    // Memulai listener jika belum disinkronkan
                    if (!firebaseReady) {
                        this._updateAuthUI(statusText, progressBar, 'Memulai realtime listener...', 80);
                        firebaseReady = true;
                        this._initialized = true;
                        
                        this._startListeners();
                        this.sendLog('INFO', 'Website', 'Website terhubung ke Firebase (Auth: ' + user.email + ')');
                    }

                    this._updateAuthUI(statusText, progressBar, 'Terhubung!', 100);
                    
                    // Sembunyikan overlay loading & login
                    setTimeout(() => {
                        if (overlay) overlay.classList.add('hidden');
                    }, 600);
                    
                    showToast('Berhasil terhubung ke Firebase', 'success');
                } else {
                    authUser = null;
                    firebaseReady = false;
                    this._initialized = false;
                    this._stopListeners();
                    
                    console.log('[Auth] User belum login. Menampilkan menu login...');
                    
                    // Reset UI ke halaman Login
                    if (loadingCard) loadingCard.classList.add('hidden');
                    if (loginCard) loginCard.classList.remove('hidden');
                    if (overlay) overlay.classList.remove('hidden');
                }
            });

        } catch (error) {
            console.error('[Firebase] Gagal inisialisasi:', error);
            
            if (statusText) statusText.textContent = 'Gagal: ' + error.message;
            if (progressBar) {
                progressBar.style.width = '100%';
                progressBar.style.backgroundColor = 'var(--accent-danger)';
            }
            showToast('Gagal terhubung ke Firebase: ' + error.message, 'error');
        }
    },

    /**
     * Update tampilan overlay autentikasi
     */
    _updateAuthUI(statusText, progressBar, message, percent) {
        if (statusText) statusText.textContent = message;
        if (progressBar) progressBar.style.width = percent + '%';
    },

    /**
     * Tunggu hingga Firebase SDK (module) tersedia
     */
    _waitForFirebase() {
        return new Promise((resolve) => {
            const check = () => {
                if (window.firebaseModules) {
                    resolve();
                } else {
                    setTimeout(check, 100);
                }
            };
            check();
        });
    },

    /**
     * Memulai semua realtime listener
     */
    _startListeners() {
        const { ref, onValue } = window.firebaseModules;

        // Listener sensor
        this._listen(DB_PATHS.SENSOR, (data) => {
            if (data) {
                systemState.temperature = data.temperature;
                systemState.humidity = data.humidity;
                
                // Tambah ke histori
                const now = new Date();
                const timeStr = now.toLocaleTimeString('id-ID');
                systemState.sensorHistory.temperature.push(data.temperature);
                systemState.sensorHistory.humidity.push(data.humidity);
                systemState.sensorHistory.timestamps.push(timeStr);
                
                // Batasi jumlah histori
                if (systemState.sensorHistory.temperature.length > APP_CONFIG.SENSOR_HISTORY_MAX) {
                    systemState.sensorHistory.temperature.shift();
                    systemState.sensorHistory.humidity.shift();
                    systemState.sensorHistory.timestamps.shift();
                }
                
                // Trigger update UI
                if (typeof updateDashboardSensor === 'function') updateDashboardSensor();
                if (typeof ChartService !== 'undefined') ChartService.updateCharts();
            }
        });

        // Listener relay
        this._listen(DB_PATHS.RELAY, (data) => {
            if (data) {
                systemState.relayStates = {
                    relay1: data.relay1 || false,
                    relay2: data.relay2 || false,
                    relay3: data.relay3 || false,
                    relay4: data.relay4 || false
                };
                
                // Trigger update UI
                if (typeof updateRelayUI === 'function') updateRelayUI();
            }
        });

        // Listener mode animasi
        this._listen(DB_PATHS.MODE, (data) => {
            if (data) {
                systemState.mode = {
                    name: data.name || 'NORMAL',
                    running: data.running || false,
                    speed: data.speed || 500
                };
                
                // Trigger update UI
                if (typeof updateModeUI === 'function') updateModeUI();
            }
        });

        // Listener status ESP32
        this._listen(DB_PATHS.STATUS, (data) => {
            if (data) {
                systemState.lastSeen = data.lastSeen || 0;
                systemState.wifiRSSI = data.wifiRSSI || 0;
                
                // Trigger update UI
                if (typeof updateESPStatus === 'function') updateESPStatus();
            }
        });

        // Listener acknowledgement
        this._listen(DB_PATHS.ACKNOWLEDGEMENT, (data) => {
            if (data && data.commandId) {
                this._handleAcknowledgement(data);
            }
        });

        // Mulai cek status online
        this._startOnlineCheck();
    },

    /**
     * Helper untuk membuat listener
     */
    _listen(path, callback) {
        const { ref, onValue } = window.firebaseModules;
        const dbRef = ref(database, path);
        
        const unsubscribe = onValue(dbRef, (snapshot) => {
            const data = snapshot.val();
            callback(data);
        }, (error) => {
            console.error(`[Firebase] Error pada listener ${path}:`, error);
        });

        this._listeners.push(unsubscribe);
    },

    /**
     * Menghentikan seluruh database listener
     */
    _stopListeners() {
        if (this._listeners && this._listeners.length > 0) {
            console.log(`[Firebase] Menghentikan ${this._listeners.length} realtime listener`);
            this._listeners.forEach(unsub => {
                if (typeof unsub === 'function') unsub();
            });
            this._listeners = [];
        }
    },

    /**
     * Login menggunakan Email & Password
     */
    async login(email, password, remember) {
        if (!firebaseAuth) {
            throw new Error('Firebase Auth belum siap');
        }
        
        const { signInWithEmailAndPassword } = window.firebaseModules;
        
        try {
            console.log('[Auth] Melakukan sign-in untuk:', email);
            const userCredential = await signInWithEmailAndPassword(firebaseAuth, email, password);
            console.log('[Auth] Login berhasil untuk:', userCredential.user.email);
            
            // Simpan preference email jika remember me aktif
            if (remember) {
                localStorage.setItem('rememberedEmail', email);
                localStorage.setItem('rememberMe', 'true');
            } else {
                localStorage.removeItem('rememberedEmail');
                localStorage.removeItem('rememberMe');
            }
            
            return userCredential.user;
        } catch (error) {
            console.error('[Auth] Gagal login:', error);
            
            // Terjemahkan kode error Firebase ke bahasa Indonesia yang mudah dipahami
            let friendlyMessage = 'Terjadi kesalahan saat masuk. Silakan coba lagi.';
            switch (error.code) {
                case 'auth/invalid-email':
                    friendlyMessage = 'Format alamat email tidak valid.';
                    break;
                case 'auth/user-disabled':
                    friendlyMessage = 'Akun ini telah dinonaktifkan.';
                    break;
                case 'auth/user-not-found':
                    friendlyMessage = 'Pengguna dengan email ini tidak ditemukan.';
                    break;
                case 'auth/wrong-password':
                    friendlyMessage = 'Kata sandi yang Anda masukkan salah.';
                    break;
                case 'auth/invalid-credential':
                    friendlyMessage = 'Email atau kata sandi tidak cocok.';
                    break;
                case 'auth/too-many-requests':
                    friendlyMessage = 'Terlalu banyak percobaan masuk yang gagal. Silakan coba beberapa saat lagi.';
                    break;
            }
            throw new Error(friendlyMessage);
        }
    },

    /**
     * Logout dari sistem
     */
    async logout() {
        if (!firebaseAuth) return;
        
        const { signOut } = window.firebaseModules;
        
        try {
            console.log('[Auth] Melakukan sign-out');
            if (authUser) {
                this.sendLog('INFO', 'Website', 'User logout: ' + authUser.email);
            }
            
            // Reset status online local sebelum logout
            systemState.espOnline = false;
            systemState.temperature = null;
            systemState.humidity = null;
            systemState.relayStates = { relay1: false, relay2: false, relay3: false, relay4: false };
            
            // Hentikan listener terlebih dahulu
            this._stopListeners();
            
            // Panggil API SignOut
            await signOut(firebaseAuth);
            showToast('Anda telah keluar', 'info');
        } catch (error) {
            console.error('[Auth] Gagal logout:', error);
            showToast('Gagal logout: ' + error.message, 'error');
        }
    },

    /**
     * Cek status online ESP32 secara berkala
     */
    _startOnlineCheck() {
        setInterval(() => {
            const timeout = parseInt(localStorage.getItem('offlineTimeout')) || APP_CONFIG.OFFLINE_TIMEOUT;
            const now = Date.now();
            const wasOnline = systemState.espOnline;
            
            systemState.espOnline = (now - systemState.lastSeen) < timeout;
            
            if (wasOnline && !systemState.espOnline) {
                showToast('ESP32 offline!', 'error');
            } else if (!wasOnline && systemState.espOnline) {
                showToast('ESP32 online!', 'success');
            }
            
            if (typeof updateESPStatus === 'function') updateESPStatus();
        }, 3000);
    },

    /**
     * Mengirim perintah ke ESP32 melalui Firebase
     * @param {string} type - Tipe perintah: RELAY, MODE, ALL_RELAY
     * @param {string} target - Target: relay1-relay4, nama mode
     * @param {string} value - Nilai: true/false
     * @returns {Promise} - Promise dengan command ID
     */
    async sendCommand(type, target, value) {
        if (!firebaseReady) {
            showToast('Firebase belum siap', 'error');
            return null;
        }

        const { ref, set, serverTimestamp } = window.firebaseModules;
        
        // Buat command ID unik
        const commandId = 'cmd_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
        const sentAt = Date.now();
        
        const commandData = {
            id: commandId,
            type: type,
            target: target,
            value: String(value),
            sentAt: sentAt
        };

        try {
            const commandRef = ref(database, DB_PATHS.COMMAND);
            await set(commandRef, commandData);
            
            // Simpan pending command untuk tracking response time
            systemState.pendingCommands[commandId] = {
                sentAt: sentAt,
                type: type,
                target: target,
                value: value
            };

            console.log(`[Command] Terkirim: ${commandId} | ${type} | ${target} | ${value}`);
            return commandId;
            
        } catch (error) {
            console.error('[Command] Gagal mengirim:', error);
            showToast('Gagal mengirim perintah: ' + error.message, 'error');
            return null;
        }
    },

    /**
     * Menangani acknowledgement dari ESP32
     */
    _handleAcknowledgement(ackData) {
        const { commandId, success, message, receivedAt } = ackData;
        
        if (systemState.pendingCommands[commandId]) {
            const pending = systemState.pendingCommands[commandId];
            const responseTime = receivedAt - pending.sentAt;
            
            console.log(`[ACK] Command: ${commandId} | Response: ${responseTime}ms | Status: ${success ? 'Berhasil' : 'Gagal'}`);
            
            // Trigger callback jika ada
            if (pending.onAck) {
                pending.onAck({
                    commandId,
                    success,
                    message,
                    responseTime,
                    sentAt: pending.sentAt,
                    receivedAt
                });
            }

            // Dispatch event
            document.dispatchEvent(new CustomEvent('commandAck', {
                detail: {
                    commandId,
                    success,
                    message,
                    responseTime,
                    target: pending.target,
                    value: pending.value,
                    sentAt: pending.sentAt,
                    receivedAt
                }
            }));
            
            // Hapus dari pending
            delete systemState.pendingCommands[commandId];
        }
    },

    /**
     * Mengirim log ke Firebase
     */
    async sendLog(type, source, message) {
        if (!firebaseReady) return;
        
        const { ref, push, serverTimestamp } = window.firebaseModules;
        
        try {
            const logsRef = ref(database, DB_PATHS.LOGS);
            await push(logsRef, {
                type: type,
                source: source,
                message: message,
                timestamp: Date.now()
            });
        } catch (error) {
            console.error('[Log] Gagal mengirim:', error);
        }
    },

    /**
     * Menyimpan data pengujian response time
     */
    async saveResponseTimeTest(testData) {
        if (!firebaseReady) return;
        
        const { ref, push } = window.firebaseModules;
        
        try {
            const testRef = ref(database, DB_PATHS.RESPONSE_TIME);
            await push(testRef, testData);
        } catch (error) {
            console.error('[Test] Gagal menyimpan:', error);
        }
    },

    /**
     * Menyimpan data pengujian stabilitas
     */
    async saveStabilityTest(testData) {
        if (!firebaseReady) return;
        
        const { ref, push } = window.firebaseModules;
        
        try {
            const testRef = ref(database, DB_PATHS.STABILITY);
            await push(testRef, testData);
        } catch (error) {
            console.error('[Test] Gagal menyimpan stabilitas:', error);
        }
    },

    /**
     * Menyimpan data pengujian kondisi internet
     */
    async saveInternetTest(testData) {
        if (!firebaseReady) return;
        
        const { ref, set } = window.firebaseModules;
        
        try {
            const testRef = ref(database, DB_PATHS.INTERNET_CONDITION);
            await set(testRef, testData);
            showToast('Data kondisi internet tersimpan', 'success');
        } catch (error) {
            console.error('[Test] Gagal menyimpan:', error);
            showToast('Gagal menyimpan data', 'error');
        }
    },

    /**
     * Mengambil log dari Firebase
     */
    async getLogs(limit = 100) {
        if (!firebaseReady) return [];
        
        const { ref, get } = window.firebaseModules;
        
        try {
            const logsRef = ref(database, DB_PATHS.LOGS);
            const snapshot = await get(logsRef);
            
            if (snapshot.exists()) {
                const data = snapshot.val();
                const logs = Object.entries(data)
                    .map(([key, val]) => ({ id: key, ...val }))
                    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
                    .slice(0, limit);
                return logs;
            }
            return [];
        } catch (error) {
            console.error('[Logs] Gagal mengambil:', error);
            return [];
        }
    },

    /**
     * Menunggu acknowledgement dengan timeout
     */
    waitForAck(commandId, timeout) {
        const cmdTimeout = timeout || parseInt(localStorage.getItem('cmdTimeout')) || APP_CONFIG.COMMAND_TIMEOUT;
        
        return new Promise((resolve) => {
            const handler = (event) => {
                if (event.detail.commandId === commandId) {
                    document.removeEventListener('commandAck', handler);
                    clearTimeout(timer);
                    resolve(event.detail);
                }
            };
            
            document.addEventListener('commandAck', handler);
            
            const timer = setTimeout(() => {
                document.removeEventListener('commandAck', handler);
                delete systemState.pendingCommands[commandId];
                resolve({
                    commandId,
                    success: false,
                    message: 'Timeout - ESP32 tidak merespons',
                    responseTime: cmdTimeout,
                    timeout: true
                });
            }, cmdTimeout);
        });
    }
};
