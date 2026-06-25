/**
 * ============================================================
 * Voice Control
 * ============================================================
 * File: voice-control.js
 * Deskripsi: Modul kontrol suara menggunakan Web Speech API.
 *            Mendukung perintah Bahasa Indonesia untuk
 *            mengontrol relay, animasi, dan menampilkan sensor.
 * ============================================================
 */

const VoiceControl = {
    recognition: null,
    isListening: false,
    voiceHistory: [],

    /**
     * Inisialisasi Web Speech API
     */
    init() {
        // Periksa dukungan browser
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            document.getElementById('voiceUnsupported').style.display = 'flex';
            document.querySelector('.voice-mic-area').style.display = 'none';
            document.querySelector('.voice-result').style.display = 'none';
            console.warn('[Voice] Browser tidak mendukung Web Speech API');
            return;
        }

        this.recognition = new SpeechRecognition();
        this.recognition.lang = 'id-ID';
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.maxAlternatives = 3;

        // Event: Hasil transkripsi
        this.recognition.onresult = (event) => {
            let finalTranscript = '';
            let interimTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript += transcript;
                } else {
                    interimTranscript += transcript;
                }
            }

            // Tampilkan transkripsi interim
            if (interimTranscript) {
                document.getElementById('voiceTranscript').textContent = interimTranscript;
            }

            // Proses transkripsi final
            if (finalTranscript) {
                document.getElementById('voiceTranscript').textContent = finalTranscript;
                this._processCommand(finalTranscript.toLowerCase().trim());
            }
        };

        // Event: Mulai mendengarkan
        this.recognition.onstart = () => {
            this.isListening = true;
            this._updateUI(true);
            console.log('[Voice] Mulai mendengarkan...');
        };

        // Event: Selesai mendengarkan
        this.recognition.onend = () => {
            this.isListening = false;
            this._updateUI(false);
            console.log('[Voice] Selesai mendengarkan.');
        };

        // Event: Error
        this.recognition.onerror = (event) => {
            this.isListening = false;
            this._updateUI(false);
            
            let errorMsg = '';
            switch (event.error) {
                case 'not-allowed':
                    errorMsg = 'Izin mikrofon ditolak. Berikan izin mikrofon pada browser.';
                    break;
                case 'no-speech':
                    errorMsg = 'Tidak ada suara terdeteksi. Coba lagi.';
                    break;
                case 'audio-capture':
                    errorMsg = 'Mikrofon tidak ditemukan.';
                    break;
                case 'network':
                    errorMsg = 'Koneksi internet bermasalah.';
                    break;
                default:
                    errorMsg = 'Error: ' + event.error;
            }
            
            document.getElementById('voiceStatus').textContent = errorMsg;
            showToast(errorMsg, 'error');
            console.error('[Voice] Error:', event.error);
        };

        // Event listener tombol mikrofon
        document.getElementById('voiceBtn')?.addEventListener('click', () => {
            this.toggleListening();
        });

        // Event listener bersihkan riwayat
        document.getElementById('clearVoiceHistory')?.addEventListener('click', () => {
            this.clearHistory();
        });
    },

    /**
     * Toggle mode mendengarkan
     */
    toggleListening() {
        if (this.isListening) {
            this.recognition.stop();
        } else {
            try {
                this.recognition.start();
            } catch (e) {
                console.error('[Voice] Gagal memulai:', e);
            }
        }
    },

    /**
     * Update tampilan UI voice control
     */
    _updateUI(listening) {
        const btn = document.getElementById('voiceBtn');
        const status = document.getElementById('voiceStatus');
        const wave = document.getElementById('voiceWave');

        if (btn) btn.classList.toggle('listening', listening);
        if (status) status.textContent = listening ? 'Mendengarkan...' : 'Tekan untuk mulai mendengarkan';
        if (wave) wave.classList.toggle('active', listening);
    },

    /**
     * Memproses perintah suara
     * Menggunakan pencocokan toleran terhadap variasi kata
     */
    _processCommand(text) {
        console.log('[Voice] Transkripsi:', text);
        
        let command = null;
        let action = null;
        let success = false;

        // ==================== POLA PERINTAH ====================
        
        // Peta angka (mendukung angka dan teks)
        const numberMap = {
            '1': 1, 'satu': 1, 'pertama': 1,
            '2': 2, 'dua': 2, 'kedua': 2,
            '3': 3, 'tiga': 3, 'ketiga': 3,
            '4': 4, 'empat': 4, 'keempat': 4
        };

        // Perintah: Nyalakan/Matikan lampu individual
        const relayOnPatterns = [
            /(?:nyalakan|hidupkan|aktifkan|nyala)\s+(?:lampu|relay|led)\s+(\w+)/i,
            /(?:lampu|relay|led)\s+(\w+)\s+(?:nyala|hidup|on)/i,
            /turn\s+on\s+(?:lampu|relay|led)\s+(\w+)/i
        ];
        
        const relayOffPatterns = [
            /(?:matikan|padamkan|nonaktifkan|mati)\s+(?:lampu|relay|led)\s+(\w+)/i,
            /(?:lampu|relay|led)\s+(\w+)\s+(?:mati|padam|off)/i,
            /turn\s+off\s+(?:lampu|relay|led)\s+(\w+)/i
        ];

        // Cek perintah nyalakan relay individual
        for (const pattern of relayOnPatterns) {
            const match = text.match(pattern);
            if (match) {
                const numKey = match[1].toLowerCase();
                const relayNum = numberMap[numKey];
                if (relayNum) {
                    command = `Nyalakan Relay ${relayNum}`;
                    action = async () => {
                        const cmdId = await FirebaseService.sendCommand('RELAY', `relay${relayNum}`, true);
                        if (cmdId) await FirebaseService.waitForAck(cmdId);
                    };
                    break;
                }
            }
        }

        // Cek perintah matikan relay individual
        if (!command) {
            for (const pattern of relayOffPatterns) {
                const match = text.match(pattern);
                if (match) {
                    const numKey = match[1].toLowerCase();
                    const relayNum = numberMap[numKey];
                    if (relayNum) {
                        command = `Matikan Relay ${relayNum}`;
                        action = async () => {
                            const cmdId = await FirebaseService.sendCommand('RELAY', `relay${relayNum}`, false);
                            if (cmdId) await FirebaseService.waitForAck(cmdId);
                        };
                        break;
                    }
                }
            }
        }

        // Perintah: Nyalakan semua lampu
        if (!command && /(?:nyalakan|hidupkan|aktifkan)\s+semua\s+(?:lampu|relay|led)/i.test(text)) {
            command = 'Nyalakan Semua Relay';
            action = () => RelayControl.setAllRelays(true);
        }

        // Perintah: Matikan semua lampu
        if (!command && /(?:matikan|padamkan|nonaktifkan)\s+semua\s+(?:lampu|relay|led)/i.test(text)) {
            command = 'Matikan Semua Relay';
            action = () => RelayControl.setAllRelays(false);
        }

        // Perintah: Jalankan variasi satu (Kiri ke Kanan)
        if (!command && /(?:jalankan|mulai|start)\s+(?:variasi|animasi)\s+(?:satu|1|pertama)/i.test(text)) {
            command = 'Animasi Kiri ke Kanan';
            action = () => RelayControl.setAnimationMode('KIRI_KANAN', true);
        }

        // Perintah: Jalankan variasi dua (Strobo)
        if (!command && /(?:jalankan|mulai|start)\s+(?:variasi|animasi)\s+(?:dua|2|kedua)/i.test(text)) {
            command = 'Animasi Strobo';
            action = () => RelayControl.setAnimationMode('STROBO', true);
        }

        // Perintah: Hentikan animasi
        if (!command && /(?:hentikan|stop|berhenti|matikan)\s+(?:animasi|variasi)/i.test(text)) {
            command = 'Hentikan Animasi';
            action = () => RelayControl.setAnimationMode('NORMAL', false);
        }

        // Perintah: Tampilkan suhu
        if (!command && /(?:tampilkan|berapa|cek|lihat)\s+(?:suhu|temperatur|temperature)/i.test(text)) {
            command = 'Tampilkan Suhu';
            action = () => {
                const temp = systemState.temperature;
                if (temp !== null) {
                    showToast(`Suhu saat ini: ${temp}°C`, 'info');
                } else {
                    showToast('Data suhu belum tersedia', 'warning');
                }
            };
        }

        // Perintah: Tampilkan kelembapan
        if (!command && /(?:tampilkan|berapa|cek|lihat)\s+(?:kelembapan|humidity|kelembaban)/i.test(text)) {
            command = 'Tampilkan Kelembapan';
            action = () => {
                const hum = systemState.humidity;
                if (hum !== null) {
                    showToast(`Kelembapan saat ini: ${hum}%`, 'info');
                } else {
                    showToast('Data kelembapan belum tersedia', 'warning');
                }
            };
        }

        // Tampilkan hasil
        const commandEl = document.getElementById('voiceCommand');
        
        if (command && action) {
            commandEl.textContent = command;
            commandEl.style.color = 'var(--accent-success)';
            
            // Jalankan aksi
            action();
            success = true;
            
            showToast(`Perintah suara: ${command}`, 'success');
            FirebaseService.sendLog('INFO', 'Website', `Perintah suara: ${command}`);
        } else {
            commandEl.textContent = 'Perintah tidak dikenali: "' + text + '"';
            commandEl.style.color = 'var(--accent-danger)';
            showToast('Perintah tidak dikenali', 'warning');
        }

        // Tambah ke riwayat
        this._addToHistory(text, command, success);
    },

    /**
     * Menambahkan perintah ke riwayat
     */
    _addToHistory(transcript, command, success) {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('id-ID');
        
        this.voiceHistory.unshift({
            time: timeStr,
            transcript: transcript,
            command: command || 'Tidak dikenali',
            success: success
        });

        // Batasi riwayat
        if (this.voiceHistory.length > 50) {
            this.voiceHistory.pop();
        }

        this._renderHistory();
    },

    /**
     * Render riwayat perintah suara
     */
    _renderHistory() {
        const container = document.getElementById('voiceHistory');
        if (!container) return;

        if (this.voiceHistory.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <span class="material-icons-round">mic_off</span>
                    <p>Belum ada perintah suara</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.voiceHistory.map(item => `
            <div class="voice-history-item">
                <span class="voice-history-time">${item.time}</span>
                <span class="voice-history-cmd">${item.command}</span>
                <span class="voice-history-status ${item.success ? 'success' : 'error'}">
                    ${item.success ? 'Berhasil' : 'Gagal'}
                </span>
            </div>
        `).join('');
    },

    /**
     * Bersihkan riwayat
     */
    clearHistory() {
        this.voiceHistory = [];
        this._renderHistory();
    }
};
