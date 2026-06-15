/**
 * ============================================================
 * Testing Service
 * ============================================================
 * File: testing-service.js
 * Deskripsi: Modul pengujian sistem meliputi:
 *            - Response Time
 *            - Akurasi Sensor
 *            - Stabilitas Koneksi
 *            - Kondisi Internet
 * ============================================================
 */

const TestingService = {
    // Data pengujian response time
    rtResults: [],
    rtTestRunning: false,

    // Data pengujian akurasi sensor
    accResults: [],

    // Data pengujian stabilitas
    stabRecords: [],
    stabInterval: null,
    stabStartTime: null,
    stabTimerInterval: null,
    stabRunning: false,
    stabDisconnects: 0,
    stabTotalCmd: 0,
    stabSuccessCmd: 0,
    stabFailCmd: 0,
    stabOnlineMinutes: 0,

    /**
     * Inisialisasi semua pengujian
     */
    init() {
        this._initResponseTime();
        this._initAccuracy();
        this._initStability();
        this._initInternet();
        this._initTabs();
    },

    /**
     * Inisialisasi tab navigation
     */
    _initTabs() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.dataset.tab;
                
                // Update tab buttons
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                // Update tab content
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                document.getElementById(`tab-${tabName}`)?.classList.add('active');
            });
        });
    },

    // ==================== RESPONSE TIME ====================

    _initResponseTime() {
        document.getElementById('btnTestSingle')?.addEventListener('click', () => this.runRTTest(1));
        document.getElementById('btnTestFive')?.addEventListener('click', () => this.runRTTest(5));
        document.getElementById('btnTestClear')?.addEventListener('click', () => this.clearRTResults());
        document.getElementById('btnTestExport')?.addEventListener('click', () => this.exportRTCSV());
    },

    /**
     * Menjalankan pengujian response time
     * @param {number} count - Jumlah percobaan
     */
    async runRTTest(count) {
        if (this.rtTestRunning) {
            showToast('Pengujian sedang berjalan', 'warning');
            return;
        }

        if (!systemState.espOnline) {
            showToast('ESP32 offline! Hubungkan perangkat terlebih dahulu.', 'error');
            return;
        }

        this.rtTestRunning = true;
        const relay = document.getElementById('testRelay').value;
        const commandType = document.getElementById('testCommand').value;

        const btnSingle = document.getElementById('btnTestSingle');
        const btnFive = document.getElementById('btnTestFive');
        btnSingle.disabled = true;
        btnFive.disabled = true;

        showToast(`Memulai ${count} percobaan response time...`, 'info');

        let toggleState = systemState.relayStates[relay] || false;

        for (let i = 0; i < count; i++) {
            // Tentukan nilai perintah
            let value;
            if (commandType === 'toggle') {
                toggleState = !toggleState;
                value = toggleState;
            } else {
                value = commandType === 'true';
            }

            const sentAt = Date.now();
            const commandId = await FirebaseService.sendCommand('RELAY', relay, value);

            if (!commandId) {
                this._addRTResult({
                    relay,
                    command: value ? 'ON' : 'OFF',
                    commandId: '-',
                    sentAt,
                    receivedAt: null,
                    responseTime: null,
                    status: 'GAGAL',
                    timeout: true
                });
                continue;
            }

            // Tunggu acknowledgement
            const result = await FirebaseService.waitForAck(commandId);

            this._addRTResult({
                relay,
                command: value ? 'ON' : 'OFF',
                commandId,
                sentAt,
                receivedAt: result.timeout ? null : result.receivedAt,
                responseTime: result.timeout ? null : result.responseTime,
                status: result.timeout ? 'TIMEOUT' : 'BERHASIL',
                timeout: result.timeout || false
            });

            // Simpan ke Firebase
            FirebaseService.saveResponseTimeTest({
                relay,
                command: value ? 'ON' : 'OFF',
                commandId,
                sentAt,
                responseTime: result.timeout ? null : result.responseTime,
                status: result.timeout ? 'TIMEOUT' : 'BERHASIL',
                timestamp: Date.now()
            });

            // Jeda antar percobaan untuk menghindari tumpang tindih
            if (i < count - 1) {
                await new Promise(r => setTimeout(r, 2000));
            }
        }

        this.rtTestRunning = false;
        btnSingle.disabled = false;
        btnFive.disabled = false;
        showToast('Pengujian response time selesai', 'success');
    },

    /**
     * Menambahkan hasil pengujian ke tabel
     */
    _addRTResult(result) {
        this.rtResults.push(result);
        this._renderRTTable();
        this._renderRTSummary();
        ChartService.updateRTChart(this.rtResults);
    },

    /**
     * Render tabel response time
     */
    _renderRTTable() {
        const tbody = document.getElementById('rtTableBody');
        if (!tbody) return;

        tbody.innerHTML = this.rtResults.map((r, i) => {
            const sentTime = new Date(r.sentAt).toLocaleTimeString('id-ID');
            const ackTime = r.receivedAt ? new Date(r.receivedAt).toLocaleTimeString('id-ID') : '-';
            const rt = r.responseTime !== null ? `${r.responseTime}ms (${(r.responseTime / 1000).toFixed(2)}s)` : '-';
            const statusClass = r.timeout ? 'timeout' : 'success';

            return `<tr>
                <td>${i + 1}</td>
                <td>${r.relay}</td>
                <td>${r.command}</td>
                <td><code style="font-size:0.7rem">${r.commandId.substring(0, 16)}...</code></td>
                <td>${sentTime}</td>
                <td>${ackTime}</td>
                <td><strong>${rt}</strong></td>
                <td><span class="status-badge ${statusClass}">${r.status}</span></td>
            </tr>`;
        }).join('');
    },

    /**
     * Render ringkasan response time
     */
    _renderRTSummary() {
        const summary = document.getElementById('rtSummary');
        if (!summary) return;

        const successful = this.rtResults.filter(r => !r.timeout);
        const failed = this.rtResults.filter(r => r.timeout);
        const times = successful.map(r => r.responseTime).filter(t => t !== null);

        if (this.rtResults.length > 0) {
            summary.style.display = 'grid';

            const avg = times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
            const min = times.length > 0 ? Math.min(...times) : 0;
            const max = times.length > 0 ? Math.max(...times) : 0;
            const percent = ((successful.length / this.rtResults.length) * 100).toFixed(1);

            document.getElementById('rtAvg').textContent = avg ? `${avg}ms` : '--';
            document.getElementById('rtMin').textContent = min ? `${min}ms` : '--';
            document.getElementById('rtMax').textContent = max ? `${max}ms` : '--';
            document.getElementById('rtSuccess').textContent = successful.length;
            document.getElementById('rtFail').textContent = failed.length;
            document.getElementById('rtPercent').textContent = percent + '%';
        }
    },

    /**
     * Bersihkan hasil response time
     */
    clearRTResults() {
        this.rtResults = [];
        document.getElementById('rtTableBody').innerHTML = `
            <tr class="empty-row">
                <td colspan="8"><div class="empty-state-inline">
                    <span class="material-icons-round">hourglass_empty</span>
                    <span>Belum ada pengujian</span>
                </div></td>
            </tr>`;
        document.getElementById('rtSummary').style.display = 'none';
        ChartService.updateRTChart([]);
    },

    /**
     * Ekspor hasil response time ke CSV
     */
    exportRTCSV() {
        if (this.rtResults.length === 0) {
            showToast('Tidak ada data untuk diekspor', 'warning');
            return;
        }

        let csv = 'No,Relay,Perintah,Command ID,Waktu Kirim,Waktu ACK,Response Time (ms),Response Time (s),Status\n';
        this.rtResults.forEach((r, i) => {
            const sentTime = new Date(r.sentAt).toLocaleString('id-ID');
            const ackTime = r.receivedAt ? new Date(r.receivedAt).toLocaleString('id-ID') : '-';
            const rtMs = r.responseTime !== null ? r.responseTime : '-';
            const rtSec = r.responseTime !== null ? (r.responseTime / 1000).toFixed(2) : '-';
            csv += `${i + 1},${r.relay},${r.command},${r.commandId},${sentTime},${ackTime},${rtMs},${rtSec},${r.status}\n`;
        });

        this._downloadCSV(csv, 'response_time_test.csv');
    },

    // ==================== AKURASI SENSOR ====================

    _initAccuracy() {
        document.getElementById('btnAccAdd')?.addEventListener('click', () => this.addAccuracyData());
        document.getElementById('btnAccAutoFill')?.addEventListener('click', () => this.autoFillSensor());
        document.getElementById('btnAccClear')?.addEventListener('click', () => this.clearAccuracy());
        document.getElementById('btnAccExport')?.addEventListener('click', () => this.exportAccCSV());
    },

    /**
     * Tambah data akurasi sensor
     */
    addAccuracyData() {
        const tempSensor = parseFloat(document.getElementById('accTempSensor').value);
        const tempRef = parseFloat(document.getElementById('accTempRef').value);
        const humSensor = parseFloat(document.getElementById('accHumSensor').value);
        const humRef = parseFloat(document.getElementById('accHumRef').value);
        const note = document.getElementById('accNote').value;

        if (isNaN(tempSensor) || isNaN(tempRef) || isNaN(humSensor) || isNaN(humRef)) {
            showToast('Lengkapi semua field angka', 'warning');
            return;
        }

        if (tempRef === 0 || humRef === 0) {
            showToast('Nilai referensi tidak boleh nol', 'warning');
            return;
        }

        const tempDiff = Math.abs(tempSensor - tempRef);
        const tempError = (tempDiff / Math.abs(tempRef)) * 100;
        const humDiff = Math.abs(humSensor - humRef);
        const humError = (humDiff / Math.abs(humRef)) * 100;

        this.accResults.push({
            tempSensor, tempRef, tempDiff: tempDiff.toFixed(2), tempError: tempError.toFixed(2),
            humSensor, humRef, humDiff: humDiff.toFixed(2), humError: humError.toFixed(2),
            note, timestamp: new Date().toLocaleString('id-ID')
        });

        // Reset form
        document.getElementById('accTempSensor').value = '';
        document.getElementById('accTempRef').value = '';
        document.getElementById('accHumSensor').value = '';
        document.getElementById('accHumRef').value = '';
        document.getElementById('accNote').value = '';

        this._renderAccTables();
        showToast('Data akurasi ditambahkan', 'success');
    },

    /**
     * Auto-fill dari sensor saat ini
     */
    autoFillSensor() {
        if (systemState.temperature !== null) {
            document.getElementById('accTempSensor').value = systemState.temperature;
        }
        if (systemState.humidity !== null) {
            document.getElementById('accHumSensor').value = systemState.humidity;
        }
        showToast('Data sensor diisi otomatis. Masukkan nilai referensi.', 'info');
    },

    /**
     * Render tabel akurasi
     */
    _renderAccTables() {
        const tempTbody = document.getElementById('accTempTable');
        const humTbody = document.getElementById('accHumTable');
        const summary = document.getElementById('accSummary');

        if (this.accResults.length === 0) {
            const emptyRow = `<tr class="empty-row"><td colspan="5"><div class="empty-state-inline"><span class="material-icons-round">hourglass_empty</span><span>Belum ada data</span></div></td></tr>`;
            if (tempTbody) tempTbody.innerHTML = emptyRow;
            if (humTbody) humTbody.innerHTML = emptyRow;
            if (summary) summary.style.display = 'none';
            return;
        }

        // Tabel suhu
        if (tempTbody) {
            tempTbody.innerHTML = this.accResults.map((r, i) => `
                <tr>
                    <td>${i + 1}</td>
                    <td>${r.tempSensor}</td>
                    <td>${r.tempRef}</td>
                    <td>${r.tempDiff}</td>
                    <td>${r.tempError}%</td>
                </tr>
            `).join('');
        }

        // Tabel kelembapan
        if (humTbody) {
            humTbody.innerHTML = this.accResults.map((r, i) => `
                <tr>
                    <td>${i + 1}</td>
                    <td>${r.humSensor}</td>
                    <td>${r.humRef}</td>
                    <td>${r.humDiff}</td>
                    <td>${r.humError}%</td>
                </tr>
            `).join('');
        }

        // Ringkasan
        if (summary) {
            summary.style.display = 'grid';
            const avgTempErr = (this.accResults.reduce((s, r) => s + parseFloat(r.tempError), 0) / this.accResults.length).toFixed(2);
            const avgHumErr = (this.accResults.reduce((s, r) => s + parseFloat(r.humError), 0) / this.accResults.length).toFixed(2);
            document.getElementById('accTempErrAvg').textContent = avgTempErr + '%';
            document.getElementById('accHumErrAvg').textContent = avgHumErr + '%';
        }
    },

    clearAccuracy() {
        this.accResults = [];
        this._renderAccTables();
    },

    exportAccCSV() {
        if (this.accResults.length === 0) {
            showToast('Tidak ada data untuk diekspor', 'warning');
            return;
        }

        let csv = 'No,Suhu Sensor,Suhu Referensi,Selisih Suhu,Error Suhu (%),Kelembapan Sensor,Kelembapan Referensi,Selisih Kelembapan,Error Kelembapan (%),Catatan,Waktu\n';
        this.accResults.forEach((r, i) => {
            csv += `${i + 1},${r.tempSensor},${r.tempRef},${r.tempDiff},${r.tempError},${r.humSensor},${r.humRef},${r.humDiff},${r.humError},${r.note || '-'},${r.timestamp}\n`;
        });

        this._downloadCSV(csv, 'akurasi_sensor_test.csv');
    },

    // ==================== STABILITAS ====================

    _initStability() {
        document.getElementById('btnStabilityStart')?.addEventListener('click', () => this.startStability());
        document.getElementById('btnStabilityStop')?.addEventListener('click', () => this.stopStability());
        document.getElementById('btnStabilityClear')?.addEventListener('click', () => this.clearStability());
        document.getElementById('btnStabilityExport')?.addEventListener('click', () => this.exportStabCSV());
    },

    /**
     * Mulai pengujian stabilitas
     */
    startStability() {
        if (this.stabRunning) return;

        const duration = parseInt(document.getElementById('stabilityDuration').value) || 20;
        this.stabRunning = true;
        this.stabStartTime = Date.now();
        this.stabRecords = [];
        this.stabDisconnects = 0;
        this.stabTotalCmd = 0;
        this.stabSuccessCmd = 0;
        this.stabFailCmd = 0;
        this.stabOnlineMinutes = 0;

        document.getElementById('btnStabilityStart').disabled = true;
        document.getElementById('btnStabilityStop').disabled = false;

        showToast(`Pengujian stabilitas dimulai (${duration} menit)`, 'info');
        FirebaseService.sendLog('INFO', 'Website', `Pengujian stabilitas dimulai (${duration} menit)`);

        let minuteCount = 0;
        let prevOnline = systemState.espOnline;

        // Update timer setiap detik
        this.stabTimerInterval = setInterval(() => {
            const elapsed = Date.now() - this.stabStartTime;
            const totalSec = Math.floor(elapsed / 1000);
            const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
            const ss = String(totalSec % 60).padStart(2, '0');
            document.getElementById('stabilityTimer').textContent = `${mm}:${ss}`;
        }, 1000);

        // Catat data setiap 1 menit
        this.stabInterval = setInterval(() => {
            minuteCount++;

            // Deteksi disconnect
            if (prevOnline && !systemState.espOnline) {
                this.stabDisconnects++;
            }
            prevOnline = systemState.espOnline;

            if (systemState.espOnline) {
                this.stabOnlineMinutes++;
            }

            const record = {
                minute: minuteCount,
                espStatus: systemState.espOnline ? 'Online' : 'Offline',
                firebaseStatus: firebaseReady ? 'Terhubung' : 'Terputus',
                temperature: systemState.temperature !== null ? systemState.temperature : '-',
                humidity: systemState.humidity !== null ? systemState.humidity : '-',
                rssi: systemState.wifiRSSI || 0,
                disconnects: this.stabDisconnects,
                relaySuccess: this.stabSuccessCmd,
                relayFail: this.stabFailCmd,
                timestamp: new Date().toLocaleTimeString('id-ID')
            };

            this.stabRecords.push(record);
            this._renderStabTable();
            this._renderStabSummary(minuteCount);
            ChartService.updateStabilityChart(this.stabRecords);

            // Jalankan tes relay otomatis setiap 2 menit
            if (minuteCount % 2 === 0 && systemState.espOnline) {
                this._autoRelayTest();
            }

            // Hentikan jika durasi tercapai
            if (minuteCount >= duration) {
                this.stopStability();
                showToast('Pengujian stabilitas selesai!', 'success');
            }
        }, 60000); // Setiap 1 menit
    },

    /**
     * Auto-test relay selama pengujian stabilitas
     */
    async _autoRelayTest() {
        this.stabTotalCmd++;
        const cmdId = await FirebaseService.sendCommand('RELAY', 'relay1', true);
        if (cmdId) {
            const result = await FirebaseService.waitForAck(cmdId);
            if (result.timeout) {
                this.stabFailCmd++;
            } else {
                this.stabSuccessCmd++;
                // Matikan kembali
                await FirebaseService.sendCommand('RELAY', 'relay1', false);
            }
        } else {
            this.stabFailCmd++;
        }
    },

    /**
     * Hentikan pengujian stabilitas
     */
    stopStability() {
        this.stabRunning = false;
        clearInterval(this.stabInterval);
        clearInterval(this.stabTimerInterval);
        
        document.getElementById('btnStabilityStart').disabled = false;
        document.getElementById('btnStabilityStop').disabled = true;

        FirebaseService.sendLog('INFO', 'Website', 'Pengujian stabilitas dihentikan');

        // Simpan ke Firebase
        if (this.stabRecords.length > 0) {
            FirebaseService.saveStabilityTest({
                records: this.stabRecords,
                summary: {
                    duration: this.stabRecords.length,
                    disconnects: this.stabDisconnects,
                    totalCmd: this.stabTotalCmd,
                    successCmd: this.stabSuccessCmd,
                    failCmd: this.stabFailCmd,
                    onlineMinutes: this.stabOnlineMinutes
                },
                timestamp: Date.now()
            });
        }
    },

    _renderStabTable() {
        const tbody = document.getElementById('stabTableBody');
        if (!tbody) return;

        tbody.innerHTML = this.stabRecords.map(r => `
            <tr>
                <td>${r.minute}</td>
                <td><span class="status-badge ${r.espStatus === 'Online' ? 'success' : 'fail'}">${r.espStatus}</span></td>
                <td><span class="status-badge ${r.firebaseStatus === 'Terhubung' ? 'success' : 'fail'}">${r.firebaseStatus}</span></td>
                <td>${r.temperature}${r.temperature !== '-' ? '°C' : ''}</td>
                <td>${r.humidity}${r.humidity !== '-' ? '%' : ''}</td>
                <td>${r.rssi} dBm</td>
                <td>${r.disconnects}</td>
                <td>${r.relaySuccess}</td>
                <td>${r.relayFail}</td>
            </tr>
        `).join('');
    },

    _renderStabSummary(totalMinutes) {
        const summary = document.getElementById('stabSummary');
        if (!summary) return;
        summary.style.display = 'grid';

        const reliability = this.stabTotalCmd > 0
            ? ((this.stabSuccessCmd / this.stabTotalCmd) * 100).toFixed(1)
            : '100.0';
        const availability = totalMinutes > 0
            ? ((this.stabOnlineMinutes / totalMinutes) * 100).toFixed(1)
            : '100.0';

        document.getElementById('stabReliability').textContent = reliability + '%';
        document.getElementById('stabAvailability').textContent = availability + '%';
        document.getElementById('stabDisconnects').textContent = this.stabDisconnects;
        document.getElementById('stabTotalCmd').textContent = this.stabTotalCmd;
    },

    clearStability() {
        this.stabRecords = [];
        document.getElementById('stabTableBody').innerHTML = `
            <tr class="empty-row"><td colspan="9"><div class="empty-state-inline"><span class="material-icons-round">hourglass_empty</span><span>Belum ada data</span></div></td></tr>`;
        document.getElementById('stabSummary').style.display = 'none';
        document.getElementById('stabilityTimer').textContent = '00:00';
        ChartService.updateStabilityChart([]);
    },

    exportStabCSV() {
        if (this.stabRecords.length === 0) {
            showToast('Tidak ada data untuk diekspor', 'warning');
            return;
        }

        let csv = 'Menit,ESP32,Firebase,Suhu,Kelembapan,RSSI,Disconnect,Relay Berhasil,Relay Gagal,Waktu\n';
        this.stabRecords.forEach(r => {
            csv += `${r.minute},${r.espStatus},${r.firebaseStatus},${r.temperature},${r.humidity},${r.rssi},${r.disconnects},${r.relaySuccess},${r.relayFail},${r.timestamp}\n`;
        });

        this._downloadCSV(csv, 'stabilitas_test.csv');
    },

    // ==================== KONDISI INTERNET ====================

    _initInternet() {
        document.getElementById('btnInetSave')?.addEventListener('click', () => this.saveInternetData());
        document.getElementById('btnInetExport')?.addEventListener('click', () => this.exportInetCSV());
    },

    /**
     * Simpan data pengujian kondisi internet ke Firebase
     */
    saveInternetData() {
        const conditions = ['stabil', 'lambat', 'terputus'];
        const testData = {};

        conditions.forEach(condition => {
            const inputs = document.querySelectorAll(`.inet-input[data-condition="${condition}"]`);
            const data = {};
            inputs.forEach(input => {
                const field = input.dataset.field;
                data[field] = input.value;
            });
            testData[condition] = data;
        });

        // Render tabel
        this._renderInetTable(testData);

        // Simpan ke Firebase
        FirebaseService.saveInternetTest({
            ...testData,
            timestamp: Date.now()
        });
    },

    _renderInetTable(data) {
        const tbody = document.getElementById('inetTableBody');
        if (!tbody) return;

        const conditionNames = {
            stabil: 'Internet Stabil',
            lambat: 'Internet Lambat',
            terputus: 'Internet Terputus'
        };

        tbody.innerHTML = Object.entries(data).filter(([key]) => key !== 'timestamp').map(([key, val]) => `
            <tr>
                <td>${conditionNames[key] || key}</td>
                <td>${val.responseTime || '-'} ms</td>
                <td>${val.sensorStatus || '-'}</td>
                <td>${val.disconnects || 0}</td>
                <td>${val.reconnectTime || 0} detik</td>
                <td>${val.note || '-'}</td>
            </tr>
        `).join('');
    },

    exportInetCSV() {
        const conditions = ['stabil', 'lambat', 'terputus'];
        const conditionNames = { stabil: 'Internet Stabil', lambat: 'Internet Lambat', terputus: 'Internet Terputus' };

        let csv = 'Kondisi Internet,Response Time (ms),Status Pengiriman Sensor,Jumlah Disconnect,Lama Reconnect (detik),Status Recovery,Catatan\n';

        conditions.forEach(condition => {
            const inputs = document.querySelectorAll(`.inet-input[data-condition="${condition}"]`);
            const data = {};
            inputs.forEach(input => {
                data[input.dataset.field] = input.value;
            });
            csv += `${conditionNames[condition]},${data.responseTime || '-'},${data.sensorStatus || '-'},${data.disconnects || 0},${data.reconnectTime || 0},${data.recovery || '-'},${data.note || '-'}\n`;
        });

        this._downloadCSV(csv, 'kondisi_internet_test.csv');
    },

    // ==================== HELPER ====================

    /**
     * Download data sebagai file CSV
     */
    _downloadCSV(csvContent, filename) {
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
        URL.revokeObjectURL(link.href);
        showToast(`File ${filename} diunduh`, 'success');
    }
};
