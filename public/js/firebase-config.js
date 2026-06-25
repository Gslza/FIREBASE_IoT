/**
 * ============================================================
 * Firebase Configuration
 * ============================================================
 * File: firebase-config.js
 * Deskripsi: Konfigurasi Firebase dan inisialisasi aplikasi.
 *            Ganti nilai-nilai di bawah dengan konfigurasi
 *            dari Firebase Console Anda.
 * ============================================================
 */

// Konfigurasi Firebase - Ganti dengan konfigurasi project Anda
const firebaseConfig = {
    apiKey: "AIzaSyCwZD1gCPdEBgt6lzZqm89RsHV2I34jTms",
    authDomain: "gzaaa-4cd71.firebaseapp.com",
    databaseURL: "https://gzaaa-4cd71-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "gzaaa-4cd71",
    storageBucket: "gzaaa-4cd71.firebasestorage.app",
    messagingSenderId: "745595086417",
    appId: "1:745595086417:web:f51f0f902ec83aa65c3a70",
    measurementId: "G-D2QXY8468J"
};

// ==================== KONSTANTA PATH DATABASE ====================
const DB_PATHS = {
    ROOT: 'devices/esp32_01',
    SENSOR: 'devices/esp32_01/sensor',
    RELAY: 'devices/esp32_01/relay',
    MODE: 'devices/esp32_01/mode',
    STATUS: 'devices/esp32_01/status',
    COMMAND: 'devices/esp32_01/command',
    ACKNOWLEDGEMENT: 'devices/esp32_01/acknowledgement',
    LOGS: 'logs',
    TESTING: 'testing',
    RESPONSE_TIME: 'testing/responseTime',
    STABILITY: 'testing/stability',
    INTERNET_CONDITION: 'testing/internetCondition'
};

// ==================== KONSTANTA KONFIGURASI ====================
const APP_CONFIG = {
    DEVICE_ID: 'esp32_01',
    OFFLINE_TIMEOUT: 15000,     // 15 detik batas waktu offline
    COMMAND_TIMEOUT: 10000,     // 10 detik batas waktu acknowledgement
    MAX_CHART_POINTS: 30,       // Maksimal titik data pada grafik
    MAX_LOGS_DISPLAY: 100,      // Maksimal log yang ditampilkan
    SENSOR_HISTORY_MAX: 50,     // Maksimal histori sensor
};

// ==================== VARIABEL GLOBAL ====================
// Variabel ini akan diisi setelah Firebase SDK dimuat
let firebaseApp = null;
let database = null;
let firebaseAuth = null;
let authUser = null;
let firebaseReady = false;

// Status sistem
const systemState = {
    espOnline: false,
    lastSeen: 0,
    temperature: null,
    humidity: null,
    relayStates: { relay1: false, relay2: false, relay3: false, relay4: false },
    mode: { name: 'NORMAL', running: false, speed: 500 },
    wifiRSSI: 0,
    pendingCommands: {},
    sensorHistory: { temperature: [], humidity: [], timestamps: [] }
};
