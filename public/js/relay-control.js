/**
 * ============================================================
 * Relay Control
 * ============================================================
 * File: relay-control.js
 * Deskripsi: Modul untuk mengontrol empat relay melalui Firebase.
 *            Menangani pengiriman perintah, acknowledgement,
 *            response time, dan kontrol animasi.
 * ============================================================
 */

const RelayControl = {
    _switchLock: [false, false, false, false],

    /**
     * Inisialisasi kontrol relay
     */
    init() {
        // Event listener untuk switch relay
        for (let i = 1; i <= 4; i++) {
            const switchEl = document.getElementById(`relaySwitch${i}`);
            if (switchEl) {
                switchEl.addEventListener('change', (e) => {
                    this.toggleRelay(i, e.target.checked);
                });
            }
        }

        // Event listener untuk tombol animasi
        document.getElementById('btnAnimKiriKanan')?.addEventListener('click', () => {
            this.setAnimationMode('KIRI_KANAN', true);
        });

        document.getElementById('btnAnimStrobo')?.addEventListener('click', () => {
            this.setAnimationMode('STROBO', true);
        });

        document.getElementById('btnAnimStop')?.addEventListener('click', () => {
            this.setAnimationMode('NORMAL', false);
        });

        // Event listener untuk kecepatan animasi
        const speedSlider = document.getElementById('animSpeed');
        if (speedSlider) {
            speedSlider.addEventListener('input', (e) => {
                document.getElementById('animSpeedValue').textContent = e.target.value + ' ms';
            });
            speedSlider.addEventListener('change', (e) => {
                this.setAnimationSpeed(parseInt(e.target.value));
            });
        }
    },

    /**
     * Toggle relay ON/OFF
     * @param {number} relayNum - Nomor relay (1-4)
     * @param {boolean} state - Status yang diinginkan
     */
    async toggleRelay(relayNum, state) {
        const idx = relayNum - 1;
        
        // Cegah double-click
        if (this._switchLock[idx]) return;
        this._switchLock[idx] = true;

        const loadingEl = document.getElementById(`relayLoading${relayNum}`);
        const responseEl = document.getElementById(`relayResponse${relayNum}`);
        const ackEl = document.getElementById(`relayAck${relayNum}`);

        // Tampilkan loading
        if (loadingEl) loadingEl.classList.add('active');

        try {
            // Kirim perintah ke Firebase
            const commandId = await FirebaseService.sendCommand('RELAY', `relay${relayNum}`, state);
            
            if (!commandId) {
                this._revertSwitch(relayNum, !state);
                return;
            }

            // Tunggu acknowledgement
            const result = await FirebaseService.waitForAck(commandId);

            if (result.timeout) {
                // Timeout - revert switch
                showToast(`Relay ${relayNum}: Timeout - ESP32 tidak merespons`, 'warning');
                this._revertSwitch(relayNum, !state);
                
                if (responseEl) {
                    responseEl.querySelector('span:last-child').textContent = 'Response: Timeout';
                }
                if (ackEl) {
                    ackEl.querySelector('span:last-child').textContent = 'Timeout';
                    ackEl.querySelector('.material-icons-round').textContent = 'error';
                    ackEl.querySelector('.material-icons-round').style.color = 'var(--accent-danger)';
                }
            } else {
                // Berhasil
                const rtMs = result.responseTime;
                const rtSec = (rtMs / 1000).toFixed(2);
                
                showToast(`Relay ${relayNum} ${state ? 'ON' : 'OFF'} (${rtMs}ms)`, 'success');
                
                if (responseEl) {
                    responseEl.querySelector('span:last-child').textContent = `Response: ${rtMs}ms (${rtSec}s)`;
                }
                if (ackEl) {
                    ackEl.querySelector('span:last-child').textContent = result.message;
                    ackEl.querySelector('.material-icons-round').textContent = 'check_circle';
                    ackEl.querySelector('.material-icons-round').style.color = 'var(--accent-success)';
                }

                // Simpan log
                FirebaseService.sendLog('SUCCESS', 'Website',
                    `Relay ${relayNum} ${state ? 'dinyalakan' : 'dimatikan'} | Response: ${rtMs}ms`);
            }
        } catch (error) {
            console.error('[Relay] Error:', error);
            showToast('Gagal mengontrol relay: ' + error.message, 'error');
            this._revertSwitch(relayNum, !state);
        } finally {
            // Sembunyikan loading
            if (loadingEl) loadingEl.classList.remove('active');
            this._switchLock[idx] = false;
        }
    },

    /**
     * Mengembalikan posisi switch relay
     */
    _revertSwitch(relayNum, state) {
        const switchEl = document.getElementById(`relaySwitch${relayNum}`);
        if (switchEl) switchEl.checked = state;
    },

    /**
     * Mengatur mode animasi
     * @param {string} mode - Nama mode: NORMAL, KIRI_KANAN, STROBO
     * @param {boolean} running - Apakah animasi berjalan
     */
    async setAnimationMode(mode, running) {
        if (!firebaseReady) {
            showToast('Firebase belum siap', 'error');
            return;
        }

        const { ref, set } = window.firebaseModules;
        const speed = parseInt(document.getElementById('animSpeed')?.value) || 500;
        
        try {
            const modeRef = ref(database, DB_PATHS.MODE);
            await set(modeRef, {
                name: mode,
                running: running,
                speed: speed
            });

            // Kirim command untuk acknowledgement
            await FirebaseService.sendCommand('MODE', mode, running);
            
            const modeNames = {
                'NORMAL': 'Normal',
                'KIRI_KANAN': 'Kiri ke Kanan',
                'STROBO': 'Strobo'
            };
            
            if (running) {
                showToast(`Animasi ${modeNames[mode]} dimulai`, 'info');
                FirebaseService.sendLog('INFO', 'Website', `Animasi ${modeNames[mode]} dimulai`);
            } else {
                showToast('Animasi dihentikan', 'info');
                FirebaseService.sendLog('INFO', 'Website', 'Animasi dihentikan');
            }
        } catch (error) {
            console.error('[Animasi] Error:', error);
            showToast('Gagal mengatur animasi', 'error');
        }
    },

    /**
     * Mengatur kecepatan animasi
     */
    async setAnimationSpeed(speed) {
        if (!firebaseReady) return;
        
        const { ref, update } = window.firebaseModules;
        
        try {
            const modeRef = ref(database, DB_PATHS.MODE);
            await update(modeRef, { speed: speed });
        } catch (error) {
            console.error('[Animasi] Gagal mengatur kecepatan:', error);
        }
    },

    /**
     * Menyalakan atau mematikan semua relay sekaligus
     * @param {boolean} state - true untuk ON, false untuk OFF
     */
    async setAllRelays(state) {
        const commandId = await FirebaseService.sendCommand('ALL_RELAY', 'all', state);
        
        if (commandId) {
            const result = await FirebaseService.waitForAck(commandId);
            if (result.timeout) {
                showToast('Timeout - ESP32 tidak merespons', 'warning');
            } else {
                showToast(`Semua relay ${state ? 'ON' : 'OFF'}`, 'success');
            }
        }
    }
};

/**
 * Update tampilan relay berdasarkan systemState
 * Dipanggil oleh FirebaseService saat data berubah
 */
function updateRelayUI() {
    for (let i = 1; i <= 4; i++) {
        const isOn = systemState.relayStates[`relay${i}`];
        const card = document.getElementById(`relayCard${i}`);
        const bulb = document.getElementById(`relayBulb${i}`);
        const status = document.getElementById(`relayStatus${i}`);
        const switchEl = document.getElementById(`relaySwitch${i}`);
        
        // Update card
        if (card) {
            card.classList.toggle('on', isOn);
        }
        
        // Update bulb
        if (bulb) {
            bulb.classList.toggle('on', isOn);
            bulb.classList.toggle('off', !isOn);
        }
        
        // Update status text
        if (status) {
            status.textContent = isOn ? 'ON' : 'OFF';
        }
        
        // Update switch (tanpa trigger event)
        if (switchEl && !RelayControl._switchLock[i - 1]) {
            switchEl.checked = isOn;
        }
        
        // Update mini relay pada dashboard
        const miniEl = document.getElementById(`dashRelay${i}`);
        if (miniEl) {
            const indicator = miniEl.querySelector('.relay-mini-indicator');
            const miniStatus = miniEl.querySelector('.relay-mini-status');
            if (indicator) {
                indicator.classList.toggle('on', isOn);
                indicator.classList.toggle('off', !isOn);
            }
            if (miniStatus) {
                miniStatus.textContent = isOn ? 'ON' : 'OFF';
            }
        }
    }
}

/**
 * Update tampilan mode animasi
 * Dipanggil oleh FirebaseService saat data berubah
 */
function updateModeUI() {
    const { name, running, speed } = systemState.mode;
    
    const modeNames = {
        'NORMAL': 'Normal',
        'KIRI_KANAN': 'Kiri ke Kanan',
        'STROBO': 'Strobo'
    };
    
    // Update halaman relay
    const currentModeEl = document.getElementById('currentMode');
    if (currentModeEl) currentModeEl.textContent = modeNames[name] || name;
    
    const animStatusEl = document.getElementById('animationStatus');
    if (animStatusEl) animStatusEl.textContent = running ? 'Berjalan' : 'Berhenti';
    
    const speedSlider = document.getElementById('animSpeed');
    if (speedSlider && speed) {
        speedSlider.value = speed;
        document.getElementById('animSpeedValue').textContent = speed + ' ms';
    }
    
    // Update dashboard
    const dashModeEl = document.getElementById('dashMode');
    if (dashModeEl) dashModeEl.textContent = modeNames[name] || name;
    
    const dashModeStatusEl = document.getElementById('dashModeStatus');
    if (dashModeStatusEl) dashModeStatusEl.textContent = running ? 'Berjalan' : 'Idle';
}
