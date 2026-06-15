/*
 * ============================================================
 * Analisa Kinerja Sistem IoT Berbasis Firebase Realtime Database
 * Menggunakan ESP32, Sensor DHT, dan Empat Relay
 * ============================================================
 * 
 * File: firebase_iot_esp32.ino
 * Deskripsi: Source code utama ESP32 untuk membaca sensor DHT,
 *            mengontrol 4 relay, menjalankan animasi lampu,
 *            dan berkomunikasi dengan Firebase Realtime Database.
 * 
 * Library yang dibutuhkan:
 * 1. Firebase ESP Client by Mobizt
 * 2. DHT sensor library by Adafruit
 * 3. Adafruit Unified Sensor by Adafruit
 * 
 * Board: ESP32 Dev Module
 * ============================================================
 */

// ==================== INCLUDE LIBRARY ====================
#include <WiFi.h>
#include <Firebase_ESP_Client.h>
#include <DHT.h>
#include <time.h>

// Menyediakan info proses koneksi Firebase
#include "addons/TokenHelper.h"
// Menyediakan info payload printing untuk RTDB
#include "addons/RTDBHelper.h"

// ==================== KONFIGURASI WIFI ====================
// Ganti dengan SSID dan password WiFi Anda
#define WIFI_SSID     "ISI_WIFI_SSID"
#define WIFI_PASSWORD "ISI_WIFI_PASSWORD"

// ==================== KONFIGURASI FIREBASE ====================
// Ganti dengan API Key dan Database URL dari Firebase Console
#define API_KEY       "AIzaSyCwZD1gCPdEBgt6lzZqm89RsHV2I34jTms"
#define DATABASE_URL  "https://gzaaa-4cd71-default-rtdb.asia-southeast1.firebasedatabase.app"

// ==================== KONFIGURASI SENSOR DHT ====================
#define DHT_PIN   4         // Pin data sensor DHT terhubung ke GPIO 4
#define DHT_TYPE  DHT22     // Tipe sensor: DHT11 atau DHT22

// ==================== KONFIGURASI PIN RELAY ====================
#define RELAY_1_PIN  14     // Relay 1 terhubung ke GPIO 14
#define RELAY_2_PIN  27     // Relay 2 terhubung ke GPIO 27
#define RELAY_3_PIN  26     // Relay 3 terhubung ke GPIO 26
#define RELAY_4_PIN  25     // Relay 4 terhubung ke GPIO 25

// ==================== KONFIGURASI LOGIKA RELAY ====================
// true  = relay aktif saat sinyal LOW (kebanyakan modul relay)
// false = relay aktif saat sinyal HIGH
#define RELAY_ACTIVE_LOW true

// ==================== KONFIGURASI INTERVAL (ms) ====================
#define SENSOR_READ_INTERVAL    3000    // Interval pembacaan sensor (3 detik)
#define HEARTBEAT_INTERVAL      5000    // Interval heartbeat ke Firebase (5 detik)
#define WIFI_RECONNECT_INTERVAL 10000   // Interval coba reconnect WiFi (10 detik)
#define FIREBASE_RECONNECT_INTERVAL 15000 // Interval coba reconnect Firebase (15 detik)
#define ANIMATION_DEFAULT_SPEED 500     // Kecepatan default animasi (ms)

// ==================== PATH DATABASE FIREBASE ====================
// Semua path disimpan sebagai konstanta agar mudah diubah
#define DEVICE_ID         "esp32_01"
#define DB_ROOT           "devices/" DEVICE_ID
#define DB_SENSOR         DB_ROOT "/sensor"
#define DB_RELAY          DB_ROOT "/relay"
#define DB_MODE           DB_ROOT "/mode"
#define DB_STATUS         DB_ROOT "/status"
#define DB_COMMAND        DB_ROOT "/command"
#define DB_ACKNOWLEDGEMENT DB_ROOT "/acknowledgement"
#define DB_LOGS           "logs"

// ==================== OBJEK GLOBAL ====================
// Objek sensor DHT
DHT dht(DHT_PIN, DHT_TYPE);

// Objek Firebase
FirebaseData fbdo;          // Objek utama Firebase
FirebaseData streamRelay;   // Stream listener untuk relay
FirebaseData streamMode;    // Stream listener untuk mode
FirebaseData streamCommand; // Stream listener untuk command
FirebaseAuth auth;          // Autentikasi Firebase
FirebaseConfig config;      // Konfigurasi Firebase

// ==================== VARIABEL STATUS RELAY ====================
// Status relay saat ini (true = ON, false = OFF)
bool relayState[4] = {false, false, false, false};
// Status relay sebelumnya untuk deteksi perubahan
bool relayPrevState[4] = {false, false, false, false};
// Pin relay dalam array untuk akses mudah
const int relayPins[4] = {RELAY_1_PIN, RELAY_2_PIN, RELAY_3_PIN, RELAY_4_PIN};

// ==================== VARIABEL SENSOR ====================
float currentTemperature = 0.0;   // Suhu terakhir yang valid
float currentHumidity = 0.0;      // Kelembapan terakhir yang valid
bool sensorValid = false;          // Apakah pembacaan sensor valid

// ==================== VARIABEL ANIMASI ====================
// Mode animasi: "NORMAL", "KIRI_KANAN", "STROBO"
String animationMode = "NORMAL";
bool animationRunning = false;
int animationStep = 0;             // Langkah animasi saat ini
unsigned long lastAnimationTime = 0;
unsigned long animationSpeed = ANIMATION_DEFAULT_SPEED;

// ==================== VARIABEL TIMING ====================
unsigned long lastSensorRead = 0;
unsigned long lastHeartbeat = 0;
unsigned long lastWiFiReconnect = 0;
unsigned long lastFirebaseReconnect = 0;

// ==================== VARIABEL STATUS KONEKSI ====================
bool wifiConnected = false;
bool firebaseConnected = false;
bool streamRelayStarted = false;
bool streamModeStarted = false;
bool streamCommandStarted = false;

// ==================== VARIABEL COMMAND ====================
String lastCommandId = "";         // ID perintah terakhir yang diproses

// ==================== FUNGSI HELPER ====================

/**
 * Mengatur relay ke kondisi ON atau OFF
 * Memperhitungkan konfigurasi RELAY_ACTIVE_LOW
 * @param pin   - Nomor pin GPIO relay
 * @param state - true untuk ON, false untuk OFF
 */
void setRelay(int pin, bool state) {
  if (RELAY_ACTIVE_LOW) {
    // Untuk relay active LOW: LOW = ON, HIGH = OFF
    digitalWrite(pin, state ? LOW : HIGH);
  } else {
    // Untuk relay active HIGH: HIGH = ON, LOW = OFF
    digitalWrite(pin, state ? HIGH : LOW);
  }
}

/**
 * Mematikan semua relay
 * Digunakan saat inisialisasi dan saat menghentikan animasi
 */
void allRelaysOff() {
  for (int i = 0; i < 4; i++) {
    relayState[i] = false;
    setRelay(relayPins[i], false);
  }
}

/**
 * Mendapatkan waktu epoch saat ini dalam milidetik
 * Menggunakan millis() sebagai fallback jika NTP belum tersinkronisasi
 * @return Timestamp dalam milidetik
 */
unsigned long getTimestamp() {
  time_t now;
  time(&now);
  if (now > 1000000000) {
    return (unsigned long)now;
  }
  return millis() / 1000;
}

/**
 * Mengirim log aktivitas ke Firebase
 * @param type    - Tipe log: INFO, SUCCESS, WARNING, ERROR
 * @param source  - Sumber log: ESP32
 * @param message - Pesan log
 */
void sendLog(String type, String source, String message) {
  if (!firebaseConnected) return;
  
  FirebaseJson logJson;
  logJson.set("type", type);
  logJson.set("source", source);
  logJson.set("message", message);
  logJson.set("timestamp/.sv", "timestamp");
  
  // Push log ke node /logs dengan ID otomatis
  if (!Firebase.RTDB.pushJSON(&fbdo, DB_LOGS, &logJson)) {
    Serial.print("[LOG ERROR] Gagal mengirim log: ");
    Serial.println(fbdo.errorReason());
  }
}

// ==================== SETUP WIFI ====================

/**
 * Menginisialisasi koneksi WiFi
 * Menampilkan proses koneksi melalui Serial Monitor
 */
void setupWiFi() {
  Serial.println("\n[WiFi] Menghubungkan ke: " + String(WIFI_SSID));
  
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 40) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    wifiConnected = true;
    Serial.println("\n[WiFi] Terhubung!");
    Serial.print("[WiFi] IP Address: ");
    Serial.println(WiFi.localIP());
    Serial.print("[WiFi] RSSI: ");
    Serial.print(WiFi.RSSI());
    Serial.println(" dBm");
  } else {
    wifiConnected = false;
    Serial.println("\n[WiFi] GAGAL terhubung! Akan dicoba lagi...");
  }
}

/**
 * Memeriksa dan melakukan reconnect WiFi jika terputus
 * Menggunakan interval agar tidak blocking
 */
void handleWiFiReconnect() {
  if (WiFi.status() == WL_CONNECTED) {
    if (!wifiConnected) {
      // WiFi baru saja tersambung kembali
      wifiConnected = true;
      Serial.println("[WiFi] Tersambung kembali!");
      Serial.print("[WiFi] RSSI: ");
      Serial.print(WiFi.RSSI());
      Serial.println(" dBm");
      sendLog("SUCCESS", "ESP32", "WiFi tersambung kembali. RSSI: " + String(WiFi.RSSI()) + " dBm");
    }
    return;
  }
  
  // WiFi terputus
  if (wifiConnected) {
    wifiConnected = false;
    firebaseConnected = false;
    streamRelayStarted = false;
    streamModeStarted = false;
    streamCommandStarted = false;
    Serial.println("[WiFi] Terputus! Mencoba reconnect...");
  }
  
  unsigned long now = millis();
  if (now - lastWiFiReconnect >= WIFI_RECONNECT_INTERVAL) {
    lastWiFiReconnect = now;
    Serial.println("[WiFi] Mencoba reconnect...");
    WiFi.disconnect();
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  }
}

// ==================== SETUP FIREBASE ====================

/**
 * Menunggu sinkronisasi waktu NTP
 * SSL membutuhkan waktu yang akurat untuk validasi sertifikat
 */
void waitForNTPSync() {
  Serial.print("[NTP] Menunggu sinkronisasi waktu");
  
  // Tunggu maksimal 15 detik untuk NTP sync
  int attempts = 0;
  while (time(nullptr) < 1000000000 && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  time_t now = time(nullptr);
  if (now > 1000000000) {
    Serial.println("\n[NTP] Waktu tersinkronisasi: " + String(ctime(&now)));
  } else {
    Serial.println("\n[NTP] PERINGATAN: Waktu belum tersinkronisasi, Firebase mungkin gagal!");
  }
}

/**
 * Menginisialisasi koneksi Firebase
 * Mengatur konfigurasi dan memulai koneksi
 * PENTING: NTP harus sinkron sebelum memanggil fungsi ini
 */
void setupFirebase() {
  Serial.println("[Firebase] Menginisialisasi...");
  
  // Konfigurasi Firebase
  config.api_key = API_KEY;
  config.database_url = DATABASE_URL;
  
  // Callback untuk status token
  config.token_status_callback = tokenStatusCallback;

  // Timeout konfigurasi agar tidak hang terlalu lama
  config.timeout.serverResponse = 10 * 1000;    // 10 detik
  config.timeout.networkReconnect = 10 * 1000;  // 10 detik
  config.timeout.socketConnection = 10 * 1000;  // 10 detik
  config.timeout.tokenGenerationBeginStep = 10 * 1000;
  config.timeout.tokenGenerationError = 10 * 1000;
  
  // Memulai Firebase DULU sebelum signUp
  Firebase.begin(&config, &auth);
  Firebase.reconnectNetwork(true);
  
  // Sign up anonim (tanpa email/password)
  // CATATAN: Pastikan Anonymous Authentication sudah diaktifkan
  //          di Firebase Console -> Authentication -> Sign-in method
  Serial.println("[Firebase] Mencoba sign up anonim...");
  if (Firebase.signUp(&config, &auth, "", "")) {
    Serial.println("[Firebase] Sign up anonim berhasil!");
  } else {
    Serial.print("[Firebase] Sign up gagal: ");
    Serial.println(config.signer.signupError.message.c_str());
    Serial.println("[Firebase] TIPS: Aktifkan 'Anonymous' di Firebase Console -> Authentication -> Sign-in method");
    Serial.println("[Firebase] Atau gunakan Database Rules: {\"rules\":{\".read\":true,\".write\":true}}");
  }
  
  // Mengatur ukuran buffer SSL untuk koneksi utama dan stream
  // Buffer lebih besar = lebih stabil tapi pakai lebih banyak RAM
  fbdo.setBSSLBufferSize(4096, 1024);
  streamRelay.setBSSLBufferSize(2048, 512);
  streamMode.setBSSLBufferSize(2048, 512);
  streamCommand.setBSSLBufferSize(2048, 512);
  
  Serial.println("[Firebase] Inisialisasi selesai.");
  Serial.print("[Firebase] Free heap: ");
  Serial.println(ESP.getFreeHeap());
}

/**
 * Memulai stream listener untuk relay, mode, dan command
 * Stream akan mendengarkan perubahan data secara realtime
 */
void startStreams() {
  if (!Firebase.ready()) return;
  
  // Stream untuk relay
  if (!streamRelayStarted) {
    if (Firebase.RTDB.beginStream(&streamRelay, DB_RELAY)) {
      streamRelayStarted = true;
      Serial.println("[Firebase] Stream relay dimulai.");
    } else {
      Serial.print("[Firebase] Gagal memulai stream relay: ");
      Serial.println(streamRelay.errorReason());
    }
  }
  
  // Stream untuk mode animasi
  if (!streamModeStarted) {
    if (Firebase.RTDB.beginStream(&streamMode, DB_MODE)) {
      streamModeStarted = true;
      Serial.println("[Firebase] Stream mode dimulai.");
    } else {
      Serial.print("[Firebase] Gagal memulai stream mode: ");
      Serial.println(streamMode.errorReason());
    }
  }
  
  // Stream untuk command
  if (!streamCommandStarted) {
    if (Firebase.RTDB.beginStream(&streamCommand, DB_COMMAND)) {
      streamCommandStarted = true;
      Serial.println("[Firebase] Stream command dimulai.");
    } else {
      Serial.print("[Firebase] Gagal memulai stream command: ");
      Serial.println(streamCommand.errorReason());
    }
  }
}

/**
 * Menangani koneksi Firebase
 * Memulai stream dan mengirim status online
 */
void handleFirebaseConnection() {
  if (!wifiConnected) return;
  
  if (Firebase.ready()) {
    if (!firebaseConnected) {
      firebaseConnected = true;
      Serial.println("[Firebase] Terhubung!");
      
      // Kirim status online
      Firebase.RTDB.setBool(&fbdo, String(DB_STATUS) + "/online", true);
      
      // Mulai stream
      startStreams();
      
      // Kirim log
      sendLog("SUCCESS", "ESP32", "ESP32 terhubung ke Firebase");
    }
  } else {
    if (firebaseConnected) {
      firebaseConnected = false;
      streamRelayStarted = false;
      streamModeStarted = false;
      streamCommandStarted = false;
      Serial.println("[Firebase] Terputus!");
    }
  }
}

// ==================== HANDLER STREAM ====================

/**
 * Memproses data stream relay
 * Mengubah status relay sesuai nilai dari Firebase
 */
void handleRelayStream() {
  if (!streamRelayStarted) return;
  
  if (Firebase.RTDB.readStream(&streamRelay)) {
    if (streamRelay.streamAvailable()) {
      String path = streamRelay.dataPath();
      
      Serial.print("[Relay Stream] Path: ");
      Serial.print(path);
      Serial.print(" | Tipe: ");
      Serial.print(streamRelay.dataType());
      Serial.print(" | Nilai: ");
      Serial.println(streamRelay.to<String>());
      
      // Jika data berupa JSON (biasanya saat pertama kali stream dimulai)
      if (streamRelay.dataTypeEnum() == fb_esp_rtdb_data_type_json) {
        FirebaseJson json = streamRelay.to<FirebaseJson>();
        FirebaseJsonData result;
        
        for (int i = 0; i < 4; i++) {
          String key = "relay" + String(i + 1);
          if (json.get(result, key)) {
            relayState[i] = result.to<bool>();
          }
        }
      }
      // Jika data berupa boolean (perubahan individual)
      else if (streamRelay.dataTypeEnum() == fb_esp_rtdb_data_type_boolean) {
        for (int i = 0; i < 4; i++) {
          String key = "/relay" + String(i + 1);
          if (path == key) {
            relayState[i] = streamRelay.to<bool>();
            break;
          }
        }
      }
      
      // Terapkan perubahan relay jika mode NORMAL
      if (animationMode == "NORMAL") {
        applyRelayStates();
      }
    }
  } else {
    // Stream error, perlu restart
    Serial.print("[Relay Stream] Error: ");
    Serial.println(streamRelay.errorReason());
    streamRelayStarted = false;
  }
}

/**
 * Memproses data stream mode animasi
 * Mengubah mode animasi sesuai nilai dari Firebase
 */
void handleModeStream() {
  if (!streamModeStarted) return;
  
  if (Firebase.RTDB.readStream(&streamMode)) {
    if (streamMode.streamAvailable()) {
      String path = streamMode.dataPath();
      
      Serial.print("[Mode Stream] Path: ");
      Serial.print(path);
      Serial.print(" | Nilai: ");
      Serial.println(streamMode.to<String>());
      
      if (streamMode.dataTypeEnum() == fb_esp_rtdb_data_type_json) {
        FirebaseJson json = streamMode.to<FirebaseJson>();
        FirebaseJsonData result;
        
        if (json.get(result, "name")) {
          animationMode = result.to<String>();
        }
        if (json.get(result, "running")) {
          animationRunning = result.to<bool>();
        }
        if (json.get(result, "speed")) {
          animationSpeed = result.to<int>();
        }
      } else if (path == "/name") {
        animationMode = streamMode.to<String>();
      } else if (path == "/running") {
        animationRunning = streamMode.to<bool>();
      } else if (path == "/speed") {
        animationSpeed = streamMode.to<int>();
      }
      
      // Jika mode berubah ke NORMAL, hentikan animasi
      if (animationMode == "NORMAL" || !animationRunning) {
        animationStep = 0;
        if (animationMode == "NORMAL") {
          // Kembalikan relay ke status dari Firebase
          applyRelayStates();
        }
      }
      
      Serial.print("[Mode] Mode: ");
      Serial.print(animationMode);
      Serial.print(" | Running: ");
      Serial.println(animationRunning ? "Ya" : "Tidak");
    }
  } else {
    Serial.print("[Mode Stream] Error: ");
    Serial.println(streamMode.errorReason());
    streamModeStarted = false;
  }
}

/**
 * Memproses data stream command dari website
 * Menjalankan perintah dan mengirim acknowledgement
 */
void handleCommandStream() {
  if (!streamCommandStarted) return;
  
  if (Firebase.RTDB.readStream(&streamCommand)) {
    if (streamCommand.streamAvailable()) {
      String path = streamCommand.dataPath();
      
      if (streamCommand.dataTypeEnum() == fb_esp_rtdb_data_type_json) {
        FirebaseJson json = streamCommand.to<FirebaseJson>();
        FirebaseJsonData result;
        
        String commandId = "";
        String commandType = "";
        String target = "";
        String value = "";
        
        if (json.get(result, "id")) commandId = result.to<String>();
        if (json.get(result, "type")) commandType = result.to<String>();
        if (json.get(result, "target")) target = result.to<String>();
        if (json.get(result, "value")) value = result.to<String>();
        
        // Proses hanya jika ID perintah baru
        if (commandId.length() > 0 && commandId != lastCommandId) {
          lastCommandId = commandId;
          
          Serial.print("[Command] ID: ");
          Serial.print(commandId);
          Serial.print(" | Tipe: ");
          Serial.print(commandType);
          Serial.print(" | Target: ");
          Serial.print(target);
          Serial.print(" | Nilai: ");
          Serial.println(value);
          
          bool success = processCommand(commandType, target, value);
          
          // Kirim acknowledgement
          sendAcknowledgement(commandId, success, 
            success ? "Perintah berhasil dijalankan" : "Perintah gagal dijalankan");
        }
      }
    }
  } else {
    Serial.print("[Command Stream] Error: ");
    Serial.println(streamCommand.errorReason());
    streamCommandStarted = false;
  }
}

// ==================== PROSES COMMAND ====================

/**
 * Memproses perintah yang diterima dari website
 * @param type   - Tipe perintah: RELAY, MODE
 * @param target - Target perintah: relay1-relay4, mode name
 * @param value  - Nilai perintah: true/false, nama mode
 * @return true jika berhasil, false jika gagal
 */
bool processCommand(String type, String target, String value) {
  if (type == "RELAY") {
    // Perintah kontrol relay individual
    int relayIndex = -1;
    if (target == "relay1") relayIndex = 0;
    else if (target == "relay2") relayIndex = 1;
    else if (target == "relay3") relayIndex = 2;
    else if (target == "relay4") relayIndex = 3;
    
    if (relayIndex >= 0 && relayIndex < 4) {
      bool newState = (value == "true" || value == "1");
      relayState[relayIndex] = newState;
      
      if (animationMode == "NORMAL") {
        setRelay(relayPins[relayIndex], newState);
      }
      
      // Update status relay di Firebase
      Firebase.RTDB.setBool(&fbdo, 
        String(DB_RELAY) + "/relay" + String(relayIndex + 1), newState);
      
      String stateStr = newState ? "ON" : "OFF";
      sendLog("SUCCESS", "ESP32", 
        "Relay " + String(relayIndex + 1) + " " + stateStr);
      
      Serial.print("[Relay] Relay ");
      Serial.print(relayIndex + 1);
      Serial.print(" -> ");
      Serial.println(stateStr);
      
      return true;
    }
  }
  else if (type == "MODE") {
    // Perintah perubahan mode animasi
    animationMode = target;
    animationRunning = (value == "true" || value == "1");
    animationStep = 0;
    
    if (animationMode == "NORMAL" || !animationRunning) {
      allRelaysOff();
      applyRelayStates();
    }
    
    sendLog("INFO", "ESP32", 
      "Mode diubah ke: " + animationMode + 
      " | Running: " + (animationRunning ? "Ya" : "Tidak"));
    
    return true;
  }
  else if (type == "ALL_RELAY") {
    // Perintah untuk semua relay sekaligus
    bool newState = (value == "true" || value == "1");
    for (int i = 0; i < 4; i++) {
      relayState[i] = newState;
      if (animationMode == "NORMAL") {
        setRelay(relayPins[i], newState);
      }
      Firebase.RTDB.setBool(&fbdo, 
        String(DB_RELAY) + "/relay" + String(i + 1), newState);
    }
    
    String stateStr = newState ? "ON" : "OFF";
    sendLog("SUCCESS", "ESP32", "Semua relay " + stateStr);
    
    return true;
  }
  
  Serial.println("[Command] Perintah tidak dikenali!");
  return false;
}

/**
 * Mengirim acknowledgement ke Firebase setelah perintah diproses
 * @param commandId - ID perintah yang diproses
 * @param success   - Apakah perintah berhasil
 * @param message   - Pesan acknowledgement
 */
void sendAcknowledgement(String commandId, bool success, String message) {
  FirebaseJson ackJson;
  ackJson.set("commandId", commandId);
  ackJson.set("success", success);
  ackJson.set("message", message);
  ackJson.set("receivedAt/.sv", "timestamp");
  
  if (Firebase.RTDB.setJSON(&fbdo, DB_ACKNOWLEDGEMENT, &ackJson)) {
    Serial.print("[ACK] Terkirim untuk command: ");
    Serial.println(commandId);
  } else {
    Serial.print("[ACK] Gagal mengirim: ");
    Serial.println(fbdo.errorReason());
  }
}

// ==================== KONTROL RELAY ====================

/**
 * Menerapkan status relay berdasarkan array relayState[]
 * Hanya mengubah relay jika statusnya berbeda dari sebelumnya
 */
void applyRelayStates() {
  for (int i = 0; i < 4; i++) {
    if (relayState[i] != relayPrevState[i]) {
      setRelay(relayPins[i], relayState[i]);
      relayPrevState[i] = relayState[i];
      
      Serial.print("[Relay] Relay ");
      Serial.print(i + 1);
      Serial.print(" -> ");
      Serial.println(relayState[i] ? "ON" : "OFF");
    }
  }
}

// ==================== ANIMASI LAMPU ====================

/**
 * Menjalankan animasi lampu berdasarkan mode yang aktif
 * Menggunakan millis() dan state machine, bukan delay()
 */
void handleAnimation() {
  if (!animationRunning || animationMode == "NORMAL") return;
  
  unsigned long now = millis();
  if (now - lastAnimationTime < animationSpeed) return;
  lastAnimationTime = now;
  
  if (animationMode == "KIRI_KANAN") {
    // ===== Variasi 1: Kiri ke Kanan =====
    // Relay menyala bergantian: 1 -> 2 -> 3 -> 4 -> ulangi
    
    // Matikan semua relay terlebih dahulu
    for (int i = 0; i < 4; i++) {
      setRelay(relayPins[i], false);
    }
    
    // Nyalakan relay sesuai langkah saat ini
    setRelay(relayPins[animationStep], true);
    
    // Update status relay untuk sinkronisasi
    for (int i = 0; i < 4; i++) {
      relayState[i] = (i == animationStep);
    }
    
    // Lanjut ke langkah berikutnya
    animationStep = (animationStep + 1) % 4;
    
  } else if (animationMode == "STROBO") {
    // ===== Variasi 2: Strobo =====
    // Semua relay ON -> semua OFF -> ulangi
    
    bool state = (animationStep % 2 == 0);
    
    for (int i = 0; i < 4; i++) {
      setRelay(relayPins[i], state);
      relayState[i] = state;
    }
    
    animationStep = (animationStep + 1) % 2;
  }
  
  // Update status relay di Firebase secara berkala (setiap 4 langkah animasi)
  // Untuk mengurangi beban write ke Firebase
  static int updateCounter = 0;
  updateCounter++;
  if (updateCounter >= 4) {
    updateCounter = 0;
    for (int i = 0; i < 4; i++) {
      Firebase.RTDB.setBool(&fbdo, 
        String(DB_RELAY) + "/relay" + String(i + 1), relayState[i]);
    }
  }
}

// ==================== SENSOR DHT ====================

/**
 * Membaca sensor DHT dan mengirim data ke Firebase
 * Memeriksa validitas data sebelum pengiriman
 */
void handleSensor() {
  unsigned long now = millis();
  if (now - lastSensorRead < SENSOR_READ_INTERVAL) return;
  lastSensorRead = now;
  
  // Membaca nilai suhu dalam satuan Celsius
  float temperature = dht.readTemperature();
  // Membaca nilai kelembapan dalam persen
  float humidity = dht.readHumidity();
  
  // Memeriksa apakah pembacaan valid
  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("[Sensor] Gagal membaca sensor DHT!");
    sensorValid = false;
    sendLog("ERROR", "ESP32", "Sensor DHT gagal dibaca");
    return;
  }
  
  // Memeriksa rentang wajar
  if (temperature < -40 || temperature > 80 || humidity < 0 || humidity > 100) {
    Serial.println("[Sensor] Nilai sensor di luar rentang wajar!");
    sensorValid = false;
    return;
  }
  
  sensorValid = true;
  currentTemperature = temperature;
  currentHumidity = humidity;
  
  Serial.print("[Sensor] Suhu: ");
  Serial.print(temperature, 1);
  Serial.print("°C | Kelembapan: ");
  Serial.print(humidity, 1);
  Serial.println("%");
  
  // Kirim data sensor ke Firebase
  if (firebaseConnected) {
    FirebaseJson sensorJson;
    sensorJson.set("temperature", temperature);
    sensorJson.set("humidity", humidity);
    sensorJson.set("lastUpdate/.sv", "timestamp");
    
    if (!Firebase.RTDB.setJSON(&fbdo, DB_SENSOR, &sensorJson)) {
      Serial.print("[Sensor] Gagal kirim ke Firebase: ");
      Serial.println(fbdo.errorReason());
    }
  }
}

// ==================== HEARTBEAT ====================

/**
 * Mengirim heartbeat (tanda kehidupan) ke Firebase secara berkala
 * Termasuk status online, RSSI WiFi, dan timestamp
 */
void handleHeartbeat() {
  unsigned long now = millis();
  if (now - lastHeartbeat < HEARTBEAT_INTERVAL) return;
  lastHeartbeat = now;
  
  if (!firebaseConnected) return;
  
  int rssi = WiFi.RSSI();
  
  FirebaseJson statusJson;
  statusJson.set("online", true);
  statusJson.set("wifiRSSI", rssi);
  statusJson.set("lastSeen/.sv", "timestamp");
  statusJson.set("freeHeap", (int)ESP.getFreeHeap());
  statusJson.set("uptime", (int)(millis() / 1000));
  
  if (!Firebase.RTDB.setJSON(&fbdo, DB_STATUS, &statusJson)) {
    Serial.print("[Heartbeat] Gagal: ");
    Serial.println(fbdo.errorReason());
  }
}

// ==================== SETUP ====================

void setup() {
  // Inisialisasi Serial Monitor
  Serial.begin(115200);
  Serial.println("\n============================================");
  Serial.println("  Sistem IoT Firebase - ESP32");
  Serial.println("  Sensor DHT + 4 Relay + Animasi");
  Serial.println("============================================\n");
  
  // Inisialisasi pin relay sebagai output
  for (int i = 0; i < 4; i++) {
    pinMode(relayPins[i], OUTPUT);
  }
  
  // Matikan semua relay saat startup
  allRelaysOff();
  Serial.println("[Setup] Pin relay diinisialisasi - semua OFF");
  
  // Inisialisasi sensor DHT
  dht.begin();
  Serial.println("[Setup] Sensor DHT diinisialisasi");
  
  // Koneksi WiFi
  setupWiFi();
  
  if (wifiConnected) {
    // Aktifkan auto-reconnect WiFi
    WiFi.setAutoReconnect(true);
    WiFi.persistent(true);
    
    // Konfigurasi NTP untuk timestamp — HARUS sebelum Firebase
    configTime(7 * 3600, 0, "pool.ntp.org", "time.nist.gov");
    Serial.println("[Setup] NTP dikonfigurasi (GMT+7)");
    
    // Tunggu NTP sinkron — SSL membutuhkan waktu akurat
    waitForNTPSync();
    
    // Stabilkan koneksi WiFi sebelum Firebase
    delay(500);
    
    // Inisialisasi Firebase SETELAH NTP sinkron
    setupFirebase();
  } else {
    // Tetap konfigurasi NTP untuk nanti
    configTime(7 * 3600, 0, "pool.ntp.org", "time.nist.gov");
    Serial.println("[Setup] NTP dikonfigurasi (GMT+7)");
  }
  
  Serial.println("\n[Setup] Inisialisasi selesai!\n");
}

// ==================== LOOP ====================

void loop() {
  // 1. Periksa koneksi WiFi
  handleWiFiReconnect();
  
  // 2. Periksa koneksi Firebase
  handleFirebaseConnection();
  
  // 3. Mulai ulang stream jika terputus
  if (firebaseConnected) {
    startStreams();
  }
  
  // 4. Proses stream relay
  handleRelayStream();
  
  // 5. Proses stream mode animasi
  handleModeStream();
  
  // 6. Proses stream command
  handleCommandStream();
  
  // 7. Jalankan animasi jika aktif
  handleAnimation();
  
  // 8. Baca sensor DHT
  handleSensor();
  
  // 9. Kirim heartbeat
  handleHeartbeat();
}
