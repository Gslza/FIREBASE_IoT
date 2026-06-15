/**
 * ============================================================
 * Chart Service
 * ============================================================
 * File: chart-service.js
 * Deskripsi: Layanan grafik menggunakan Chart.js untuk
 *            menampilkan data sensor suhu dan kelembapan secara realtime.
 * ============================================================
 */

const ChartService = {
    // Instance Chart.js
    dashTempChart: null,
    dashHumChart: null,
    tempChart: null,
    humChart: null,
    rtChart: null,
    stabilityChart: null,

    /**
     * Inisialisasi semua grafik
     */
    init() {
        // Set default Chart.js
        Chart.defaults.font.family = "'Inter', sans-serif";
        Chart.defaults.font.size = 11;
        
        this._initDashboardCharts();
        this._initSensorCharts();
        this._initRTChart();
        this._initStabilityChart();
    },

    /**
     * Grafik mini pada halaman Dashboard
     */
    _initDashboardCharts() {
        const dashTempCtx = document.getElementById('dashTempChart');
        const dashHumCtx = document.getElementById('dashHumChart');
        
        if (dashTempCtx) {
            this.dashTempChart = new Chart(dashTempCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Suhu (°C)',
                        data: [],
                        borderColor: '#f97316',
                        backgroundColor: 'rgba(249, 115, 22, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4,
                        pointRadius: 2,
                        pointHoverRadius: 5,
                        pointBackgroundColor: '#f97316'
                    }]
                },
                options: this._getChartOptions('Suhu (°C)')
            });
        }
        
        if (dashHumCtx) {
            this.dashHumChart = new Chart(dashHumCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Kelembapan (%)',
                        data: [],
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4,
                        pointRadius: 2,
                        pointHoverRadius: 5,
                        pointBackgroundColor: '#3b82f6'
                    }]
                },
                options: this._getChartOptions('Kelembapan (%)')
            });
        }
    },

    /**
     * Grafik penuh pada halaman Grafik Sensor
     */
    _initSensorCharts() {
        const tempCtx = document.getElementById('tempChart');
        const humCtx = document.getElementById('humChart');
        
        if (tempCtx) {
            this.tempChart = new Chart(tempCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Suhu (°C)',
                        data: [],
                        borderColor: '#f97316',
                        backgroundColor: 'rgba(249, 115, 22, 0.1)',
                        borderWidth: 2.5,
                        fill: true,
                        tension: 0.4,
                        pointRadius: 3,
                        pointHoverRadius: 6,
                        pointBackgroundColor: '#f97316',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 1
                    }]
                },
                options: this._getChartOptions('Suhu (°C)', true)
            });
        }
        
        if (humCtx) {
            this.humChart = new Chart(humCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Kelembapan (%)',
                        data: [],
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        borderWidth: 2.5,
                        fill: true,
                        tension: 0.4,
                        pointRadius: 3,
                        pointHoverRadius: 6,
                        pointBackgroundColor: '#3b82f6',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 1
                    }]
                },
                options: this._getChartOptions('Kelembapan (%)', true)
            });
        }
    },

    /**
     * Grafik response time pada halaman pengujian
     */
    _initRTChart() {
        const ctx = document.getElementById('rtChart');
        if (!ctx) return;
        
        this.rtChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [{
                    label: 'Response Time (ms)',
                    data: [],
                    backgroundColor: [],
                    borderColor: [],
                    borderWidth: 1,
                    borderRadius: 4,
                    barPercentage: 0.7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    title: {
                        display: true,
                        text: 'Grafik Response Time per Percobaan',
                        font: { size: 13, weight: '600' }
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: 'Percobaan ke-' },
                        grid: { display: false }
                    },
                    y: {
                        title: { display: true, text: 'Response Time (ms)' },
                        beginAtZero: true,
                        grid: { color: 'rgba(0,0,0,0.05)' }
                    }
                }
            }
        });
    },

    /**
     * Grafik stabilitas
     */
    _initStabilityChart() {
        const ctx = document.getElementById('stabilityChart');
        if (!ctx) return;
        
        this.stabilityChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'RSSI (dBm)',
                        data: [],
                        borderColor: '#8b5cf6',
                        backgroundColor: 'rgba(139, 92, 246, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.3,
                        yAxisID: 'y',
                        pointRadius: 3
                    },
                    {
                        label: 'Suhu (°C)',
                        data: [],
                        borderColor: '#f97316',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.3,
                        yAxisID: 'y1',
                        pointRadius: 3
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    title: {
                        display: true,
                        text: 'Grafik RSSI & Suhu Selama Pengujian',
                        font: { size: 13, weight: '600' }
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: 'Menit ke-' },
                        grid: { display: false }
                    },
                    y: {
                        type: 'linear',
                        position: 'left',
                        title: { display: true, text: 'RSSI (dBm)' },
                        grid: { color: 'rgba(0,0,0,0.05)' }
                    },
                    y1: {
                        type: 'linear',
                        position: 'right',
                        title: { display: true, text: 'Suhu (°C)' },
                        grid: { drawOnChartArea: false }
                    }
                }
            }
        });
    },

    /**
     * Opsi dasar untuk grafik garis
     */
    _getChartOptions(yLabel, showTitle = false) {
        return {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { display: false },
                title: {
                    display: showTitle,
                    text: yLabel,
                    font: { size: 13, weight: '600' }
                }
            },
            scales: {
                x: {
                    title: { display: showTitle, text: 'Waktu' },
                    grid: { display: false },
                    ticks: { maxTicksLimit: 10 }
                },
                y: {
                    title: { display: showTitle, text: yLabel },
                    grid: { color: 'rgba(0,0,0,0.05)' },
                    beginAtZero: false
                }
            },
            animation: { duration: 500 }
        };
    },

    /**
     * Update semua grafik sensor dengan data terbaru
     */
    updateCharts() {
        const { temperature, humidity, timestamps } = systemState.sensorHistory;
        const maxPoints = APP_CONFIG.MAX_CHART_POINTS;
        
        // Ambil data terbaru
        const startIdx = Math.max(0, temperature.length - maxPoints);
        const tempData = temperature.slice(startIdx);
        const humData = humidity.slice(startIdx);
        const labels = timestamps.slice(startIdx);
        
        // Update grafik dashboard
        this._updateChart(this.dashTempChart, labels, tempData);
        this._updateChart(this.dashHumChart, labels, humData);
        
        // Update grafik halaman sensor
        this._updateChart(this.tempChart, labels, tempData);
        this._updateChart(this.humChart, labels, humData);
        
        // Update statistik
        this._updateChartStats(tempData, humData);
    },

    /**
     * Helper update grafik individual
     */
    _updateChart(chart, labels, data) {
        if (!chart) return;
        chart.data.labels = labels;
        chart.data.datasets[0].data = data;
        chart.update('none');
    },

    /**
     * Update statistik grafik (min, max, rata-rata)
     */
    _updateChartStats(tempData, humData) {
        if (tempData.length > 0) {
            const tempMin = Math.min(...tempData);
            const tempMax = Math.max(...tempData);
            const tempAvg = (tempData.reduce((a, b) => a + b, 0) / tempData.length).toFixed(1);
            
            this._setText('chartTempMin', tempMin.toFixed(1) + '°C');
            this._setText('chartTempMax', tempMax.toFixed(1) + '°C');
            this._setText('chartTempAvg', tempAvg + '°C');
        }
        
        if (humData.length > 0) {
            const humMin = Math.min(...humData);
            const humMax = Math.max(...humData);
            const humAvg = (humData.reduce((a, b) => a + b, 0) / humData.length).toFixed(1);
            
            this._setText('chartHumMin', humMin.toFixed(1) + '%');
            this._setText('chartHumMax', humMax.toFixed(1) + '%');
            this._setText('chartHumAvg', humAvg + '%');
        }
    },

    /**
     * Update grafik response time
     */
    updateRTChart(results) {
        if (!this.rtChart) return;
        
        const labels = results.map((_, i) => '#' + (i + 1));
        const data = results.map(r => r.timeout ? 0 : r.responseTime);
        const bgColors = results.map(r => 
            r.timeout ? 'rgba(239, 68, 68, 0.6)' : 
            r.responseTime < 1000 ? 'rgba(16, 185, 129, 0.6)' :
            r.responseTime < 3000 ? 'rgba(245, 158, 11, 0.6)' :
            'rgba(239, 68, 68, 0.6)'
        );
        const borderColors = results.map(r =>
            r.timeout ? '#ef4444' :
            r.responseTime < 1000 ? '#10b981' :
            r.responseTime < 3000 ? '#f59e0b' :
            '#ef4444'
        );
        
        this.rtChart.data.labels = labels;
        this.rtChart.data.datasets[0].data = data;
        this.rtChart.data.datasets[0].backgroundColor = bgColors;
        this.rtChart.data.datasets[0].borderColor = borderColors;
        this.rtChart.update();
    },

    /**
     * Update grafik stabilitas
     */
    updateStabilityChart(records) {
        if (!this.stabilityChart) return;
        
        const labels = records.map(r => r.minute);
        const rssiData = records.map(r => r.rssi);
        const tempData = records.map(r => r.temperature);
        
        this.stabilityChart.data.labels = labels;
        this.stabilityChart.data.datasets[0].data = rssiData;
        this.stabilityChart.data.datasets[1].data = tempData;
        this.stabilityChart.update();
    },

    /**
     * Reset grafik
     */
    resetChart(chartName) {
        if (chartName === 'temp') {
            systemState.sensorHistory.temperature = [];
            systemState.sensorHistory.timestamps = [];
            if (this.tempChart) {
                this.tempChart.data.labels = [];
                this.tempChart.data.datasets[0].data = [];
                this.tempChart.update();
            }
        } else if (chartName === 'hum') {
            systemState.sensorHistory.humidity = [];
            if (this.humChart) {
                this.humChart.data.labels = [];
                this.humChart.data.datasets[0].data = [];
                this.humChart.update();
            }
        }
    },

    /**
     * Helper set text
     */
    _setText(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    }
};
