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

        try {
            // Tahap 1: Tunggu Firebase SDK
            this._updateAuthUI(statusText, progressBar, 'Memuat Firebase SDK...', 10);
            await this._waitForFirebase();

            // Tahap 2: Inisialisasi Firebase App
            this._updateAuthUI(statusText, progressBar, 'Menginisialisasi Firebase...', 25);
            const { initializeApp, getDatabase, getAuth, signInAnonymously, onAuthStateChanged } = window.firebaseModules;
            
            firebaseApp = initializeApp(firebaseConfig);
            database = getDatabase(firebaseApp);
            firebaseAuth = getAuth(firebaseApp);

            // Tahap 3: Anonymous Authentication
            this._updateAuthUI(statusText, progressBar, 'Mengautentikasi (Anonymous)...', 45);
            
            // Sign in secara anonim
            await signInAnonymously(firebaseAuth);
            console.log('[Auth] Sign in anonim berhasil');

            // Tahap 4: Tunggu auth state terkonfirmasi
            this._updateAuthUI(statusText, progressBar, 'Memverifikasi autentikasi...', 65);
            
            await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => reject(new Error('Auth timeout')), 15000);
                
                onAuthStateChanged(firebaseAuth, (user) => {
                    clearTimeout(timeout);
                    if (user) {
                        authUser = user;
                        console.log('[Auth] User terautentikasi:', user.uid);
                        resolve(user);
                    } else {
                        authUser = null;
                        console.warn('[Auth] User tidak terautentikasi');
                        reject(new Error('Gagal autentikasi'));
                    }
                });
            });

            // Tahap 5: Memulai listener
            this._updateAuthUI(statusText, progressBar, 'Memulai realtime listener...', 85);
            firebaseReady = true;
            this._initialized = true;

            // Mulai semua listener
            this._startListeners();

            // Tahap 6: Selesai
            this._updateAuthUI(statusText, progressBar, 'Terhubung!', 100);
            
            console.log('[Firebase] Terhubung ke:', firebaseConfig.databaseURL);
            
            // Kirim log koneksi
            this.sendLog('INFO', 'Website', 'Website terhubung ke Firebase (Auth: ' + authUser.uid + ')');

            // Sembunyikan overlay setelah animasi
            setTimeout(() => {
                if (overlay) overlay.classList.add('hidden');
            }, 600);

            showToast('Terhubung ke Firebase', 'success');

        } catch (error) {
            console.error('[Firebase] Gagal inisialisasi:', error);
            
            if (statusText) statusText.textContent = 'Gagal: ' + error.message;
            if (progressBar) {
                progressBar.style.width = '100%';
                progressBar.style.backgroundColor = 'var(--accent-danger)';
            }

            // Coba tanpa auth (fallback untuk development)
            console.warn('[Auth] Mencoba koneksi tanpa autentikasi...');
            try {
                if (!firebaseApp) {
                    const { initializeApp, getDatabase } = window.firebaseModules;
                    firebaseApp = initializeApp(firebaseConfig);
                    database = getDatabase(firebaseApp);
                }
                firebaseReady = true;
                this._initialized = true;
                this._startListeners();
                
                if (statusText) statusText.textContent = 'Terhubung (tanpa auth)';
                setTimeout(() => {
                    if (overlay) overlay.classList.add('hidden');
                }, 1500);
                
                showToast('Terhubung tanpa autentikasi (development mode)', 'warning');
            } catch (fallbackError) {
                showToast('Gagal terhubung ke Firebase: ' + fallbackError.message, 'error');
            }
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
        
        onValue(dbRef, (snapshot) => {
            const data = snapshot.val();
            callback(data);
        }, (error) => {
            console.error(`[Firebase] Error pada listener ${path}:`, error);
        });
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
