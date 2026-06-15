# Analisa Kinerja Sistem IoT Berbasis Firebase Realtime Database Menggunakan ESP32, Sensor DHT, dan Empat Relay

## Deskripsi Project

Sistem IoT lengkap yang mengintegrasikan ESP32 dengan Firebase Realtime Database untuk monitoring sensor suhu/kelembapan (DHT22) dan kontrol empat relay secara realtime melalui website dashboard. Sistem ini dilengkapi dengan fitur kontrol suara berbahasa Indonesia, animasi lampu, serta berbagai pengujian kinerja (response time, akurasi sensor, stabilitas, dan kondisi internet).

**Demo:** LINK_FIREBASE_HOSTING  
**Repository:** LINK_REPOSITORY_GITHUB  
**Video Demonstrasi:** LINK_VIDEO_DEMONSTRASI

---

## Fitur Utama

- ✅ Monitoring suhu dan kelembapan secara realtime
- ✅ Kontrol 4 relay dari website dashboard
- ✅ Sinkronisasi status relay antara website, Firebase, dan ESP32
- ✅ Kontrol suara berbahasa Indonesia (Web Speech API)
- ✅ Dua variasi animasi lampu (Kiri ke Kanan & Strobo)
- ✅ Grafik sensor realtime menggunakan Chart.js
- ✅ Pengujian response time dengan acknowledgement system
- ✅ Pengujian akurasi sensor DHT
- ✅ Pengujian stabilitas koneksi (20+ menit)
- ✅ Pengujian kondisi internet
- ✅ Log aktivitas sistem
- ✅ Mode terang dan gelap
- ✅ Responsive design (desktop & mobile)
- ✅ Toast notification
- ✅ Ekspor data ke CSV
- ✅ Status online/offline ESP32 dengan heartbeat

---

## Arsitektur Sistem

```
┌──────────────┐     WiFi      ┌───────────────────┐     HTTPS     ┌──────────────┐
│    ESP32      │◄────────────►│  Firebase RTDB     │◄────────────►│   Website     │
│  DevKit V1   │              │  (Cloud Google)    │              │  Dashboard    │
│              │              │                    │              │              │
│ • DHT22      │  Kirim Data  │ • devices/         │  Listener    │ • Monitoring  │
│ • 4 Relay    │─────────────►│   - sensor         │◄────────────│ • Kontrol     │
│ • LED/Lampu  │              │   - relay          │              │ • Suara       │
│              │  Dengar      │   - mode           │  Kirim Cmd   │ • Grafik      │
│              │◄─────────────│   - command        │◄────────────│ • Pengujian   │
│              │              │   - acknowledgement │             │              │
│              │  ACK         │ • logs/            │              │              │
│              │─────────────►│ • testing/         │              │              │
└──────────────┘              └───────────────────┘              └──────────────┘
```

---

## Komponen Hardware

| No | Komponen | Jumlah | Keterangan |
|----|----------|--------|------------|
| 1 | ESP32 DevKit V1 | 1 | Mikrokontroler utama |
| 2 | Sensor DHT22 (atau DHT11) | 1 | Sensor suhu & kelembapan |
| 3 | Modul Relay 4 Channel | 1 | Kontrol beban |
| 4 | LED / Lampu DC | 4 | Beban demonstrasi |
| 5 | Resistor 10kΩ | 1 | Pull-up sensor DHT |
| 6 | Breadboard | 1 | Rangkaian prototipe |
| 7 | Kabel jumper | Secukupnya | Penghubung |
| 8 | Adaptor 5V | 1 | Sumber daya |

---

## Tabel Wiring

| Komponen | Pin Komponen | Pin ESP32 | Keterangan |
|----------|-------------|-----------|------------|
| DHT22 | DATA | GPIO 4 | Dengan resistor pull-up 10kΩ ke VCC |
| DHT22 | VCC | 3.3V | Sumber daya sensor |
| DHT22 | GND | GND | Ground bersama |
| Relay 1 | IN1 | GPIO 14 | Kontrol relay 1 |
| Relay 2 | IN2 | GPIO 27 | Kontrol relay 2 |
| Relay 3 | IN3 | GPIO 26 | Kontrol relay 3 |
| Relay 4 | IN4 | GPIO 25 | Kontrol relay 4 |
| Relay Module | VCC | 5V (VIN) | Sumber daya relay |
| Relay Module | GND | GND | Ground bersama |

### Catatan Penting Wiring

> ⚠️ **Keselamatan**: Jangan memberi beban AC bertegangan tinggi (220V) tanpa pengawasan orang yang memahami keselamatan listrik.

- Gunakan **ground bersama** untuk semua komponen
- Perhatikan kebutuhan tegangan relay (5V untuk modul relay, 3.3V untuk ESP32)
- Untuk demonstrasi yang aman, gunakan **LED atau lampu DC tegangan rendah**
- Periksa apakah modul relay mendukung logika **3.3V** dari ESP32
- Jika relay tidak merespons, tambahkan level shifter 3.3V → 5V
- Konfigurasi default menggunakan **Active LOW** (umum untuk modul relay)

---

## Struktur Firebase Realtime Database

```json
{
  "devices": {
    "esp32_01": {
      "sensor": {
        "temperature": 0,
        "humidity": 0,
        "lastUpdate": 0
      },
      "relay": {
        "relay1": false,
        "relay2": false,
        "relay3": false,
        "relay4": false
      },
      "mode": {
        "name": "NORMAL",
        "running": false,
        "speed": 500
      },
      "status": {
        "online": false,
        "wifiRSSI": 0,
        "lastSeen": 0,
        "freeHeap": 0,
        "uptime": 0
      },
      "command": {
        "id": "",
        "type": "",
        "target": "",
        "value": "",
        "sentAt": 0
      },
      "acknowledgement": {
        "commandId": "",
        "success": false,
        "message": "",
        "receivedAt": 0
      }
    }
  },
  "logs": {},
  "testing": {
    "responseTime": {},
    "stability": {},
    "internetCondition": {}
  }
}
```

---

## Instalasi Library Arduino

Buka Arduino IDE → **Sketch** → **Include Library** → **Manage Libraries**

| No | Nama Library | Pembuat | Versi |
|----|-------------|---------|-------|
| 1 | **Firebase ESP Client** | Mobizt | ≥ 4.3.0 |
| 2 | **DHT sensor library** | Adafruit | ≥ 1.4.0 |
| 3 | **Adafruit Unified Sensor** | Adafruit | ≥ 1.1.0 |

Library **WiFi.h** sudah tersedia secara default pada board ESP32.

### Konfigurasi Board Arduino IDE

1. Buka **File** → **Preferences**
2. Tambahkan URL Board Manager:
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
3. Buka **Tools** → **Board** → **Board Manager**
4. Cari "**esp32**" oleh **Espressif Systems**, lalu install
5. Pilih board: **ESP32 Dev Module**
6. Pilih port COM yang sesuai

---

## Konfigurasi Firebase

### 1. Membuat Project Firebase

1. Buka [Firebase Console](https://console.firebase.google.com/)
2. Klik **Add project** / **Tambah proyek**
3. Masukkan nama project
4. (Opsional) Aktifkan Google Analytics
5. Klik **Create project**

### 2. Mengaktifkan Realtime Database

1. Di Firebase Console, pilih **Build** → **Realtime Database**
2. Klik **Create Database**
3. Pilih lokasi server (asia-southeast1 untuk Indonesia)
4. Pilih **Start in test mode** (untuk pengembangan)
5. Klik **Enable**

### 3. Mengambil Firebase Configuration

1. Di Firebase Console, klik ⚙️ **Project Settings**
2. Scroll ke bagian **Your apps**
3. Klik ikon **Web** (</>) untuk menambah web app
4. Masukkan nama app
5. Salin konfigurasi Firebase yang ditampilkan

### 4. Mengisi Konfigurasi

**Untuk ESP32** — Edit file `firebase_iot_esp32.ino`:
```cpp
#define WIFI_SSID     "NamaWiFiAnda"
#define WIFI_PASSWORD "PasswordWiFiAnda"
#define API_KEY       "AIzaSy..."
#define DATABASE_URL  "https://nama-project.firebasedatabase.app"
```

**Untuk Website** — Edit file `public/js/firebase-config.js`:
```javascript
const firebaseConfig = {
    apiKey: "AIzaSy...",
    authDomain: "nama-project.firebaseapp.com",
    databaseURL: "https://nama-project.firebasedatabase.app",
    projectId: "nama-project",
    storageBucket: "nama-project.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abc123"
};
```

### 5. Mengatur Database Rules

**Rules Pengembangan** (sementara, untuk testing):
```json
{
  "rules": {
    ".read": true,
    ".write": true
  }
}
```

**Rules Production** (dengan Firebase Authentication):
```json
{
  "rules": {
    "devices": {
      "$deviceId": {
        ".read": "auth != null",
        ".write": "auth != null"
      }
    },
    "logs": {
      ".read": "auth != null",
      ".write": "auth != null"
    },
    "testing": {
      ".read": "auth != null",
      ".write": "auth != null"
    }
  }
}
```

> **Catatan**: API key Firebase pada website **bukan password rahasia**. API key digunakan untuk mengidentifikasi project, bukan untuk mengautentikasi pengguna. Keamanan data dijaga melalui **Database Rules** dan **Firebase Authentication**.

---

## Cara Upload Program ESP32

1. Buka file `firebase_iot_esp32/firebase_iot_esp32.ino` di Arduino IDE
2. Isi konfigurasi WiFi dan Firebase (lihat bagian Konfigurasi)
3. Pilih board: **Tools** → **Board** → **ESP32 Dev Module**
4. Pilih port COM yang sesuai
5. Klik tombol **Upload** (→)
6. Buka **Serial Monitor** (115200 baud) untuk memantau log
7. Pastikan ESP32 berhasil terhubung ke WiFi dan Firebase

---

## Cara Menjalankan Website

### Secara Lokal

Gunakan server HTTP sederhana. Pilih salah satu:

**Python:**
```bash
cd firebase-iot-dashboard/public
python -m http.server 8080
```

**Node.js (npx):**
```bash
cd firebase-iot-dashboard/public
npx serve .
```

**Firebase Emulator:**
```bash
cd firebase-iot-dashboard
firebase serve --only hosting
```

Buka browser di `http://localhost:8080` atau port yang sesuai.

### Deploy ke Firebase Hosting

```bash
# 1. Install Firebase CLI (jika belum)
npm install -g firebase-tools

# 2. Login ke Firebase
firebase login

# 3. Masuk ke folder project
cd firebase-iot-dashboard

# 4. Inisialisasi (jika belum ada firebase.json)
firebase init hosting

# 5. Deploy
firebase deploy --only hosting
```

Setelah deploy, website dapat diakses di:
```
https://nama-project.web.app
```

---

## Daftar Perintah Suara

Perintah suara menggunakan **Bahasa Indonesia** melalui Web Speech API (Google Chrome).

### Kontrol Relay
| Perintah | Aksi |
|----------|------|
| Nyalakan lampu satu / relay 1 | Relay 1 ON |
| Matikan lampu satu / relay 1 | Relay 1 OFF |
| Nyalakan lampu dua / relay 2 | Relay 2 ON |
| Matikan lampu dua / relay 2 | Relay 2 OFF |
| Nyalakan lampu tiga / relay 3 | Relay 3 ON |
| Matikan lampu tiga / relay 3 | Relay 3 OFF |
| Nyalakan lampu empat / relay 4 | Relay 4 ON |
| Matikan lampu empat / relay 4 | Relay 4 OFF |
| Nyalakan semua lampu | Semua relay ON |
| Matikan semua lampu | Semua relay OFF |

### Kontrol Animasi
| Perintah | Aksi |
|----------|------|
| Jalankan variasi satu | Animasi Kiri ke Kanan |
| Jalankan variasi dua | Animasi Strobo |
| Hentikan animasi | Stop semua animasi |

### Informasi Sensor
| Perintah | Aksi |
|----------|------|
| Tampilkan suhu | Menampilkan suhu saat ini |
| Tampilkan kelembapan | Menampilkan kelembapan saat ini |

---

## Skenario Pengujian

### 1. Pengujian Response Time
- Pilih relay yang diuji
- Jalankan minimal 5 percobaan
- Catat response time setiap percobaan
- Hitung rata-rata, tercepat, terlama, dan persentase keberhasilan

### 2. Pengujian Akurasi Sensor
- Bandingkan pembacaan DHT dengan alat ukur referensi
- Catat minimal 5 sampel data
- Hitung error menggunakan rumus: `Error (%) = |sensor - referensi| / referensi × 100%`

### 3. Pengujian Stabilitas
- Jalankan pengujian selama minimal 20 menit
- Sistem mencatat kondisi setiap 1 menit
- Hitung Reliability: `Perintah berhasil / Total perintah × 100%`
- Hitung Availability: `Waktu online / Total waktu × 100%`

### 4. Pengujian Kondisi Internet
- **Stabil**: Koneksi WiFi normal
- **Lambat**: Gunakan hotspot dengan bandwidth terbatas
- **Terputus**: Matikan koneksi internet sementara
- Catat response time, disconnect, dan waktu recovery

---

## Troubleshooting

| Masalah | Kemungkinan Penyebab | Solusi |
|---------|---------------------|--------|
| ESP32 tidak terhubung WiFi | SSID/password salah | Periksa konfigurasi WiFi |
| ESP32 tidak terhubung Firebase | API Key / Database URL salah | Periksa konfigurasi Firebase |
| Relay tidak merespons | Pin GPIO salah atau logika terbalik | Periksa wiring dan konfigurasi `RELAY_ACTIVE_LOW` |
| Sensor DHT menampilkan NaN | Kabel longgar atau sensor rusak | Periksa koneksi dan tambahkan pull-up resistor |
| Website tidak menampilkan data | Firebase config salah | Periksa `firebase-config.js` |
| Voice control tidak berfungsi | Browser tidak mendukung | Gunakan Google Chrome terbaru |
| Izin mikrofon ditolak | Permission belum diberikan | Klik ikon gembok di address bar → Izinkan mikrofon |
| Response time sangat lama | Koneksi internet lambat | Periksa kualitas jaringan |
| ESP32 sering disconnect | Sinyal WiFi lemah | Dekatkan ESP32 ke router atau gunakan antenna eksternal |
| Relay tidak sinkron | Stream Firebase terputus | ESP32 akan otomatis reconnect |
| `delay()` menyebabkan lag | Blocking code | Pastikan menggunakan `millis()` untuk timing |

---

## Struktur Folder Project

```
FIREBASE_IoT/
├── firebase_iot_esp32/
│   └── firebase_iot_esp32.ino          # Source code ESP32
│
├── firebase-iot-dashboard/
│   ├── public/
│   │   ├── index.html                  # Halaman utama dashboard
│   │   ├── css/
│   │   │   └── style.css              # Stylesheet
│   │   ├── js/
│   │   │   ├── firebase-config.js     # Konfigurasi Firebase
│   │   │   ├── firebase-service.js    # Layanan Firebase
│   │   │   ├── dashboard.js           # Kontroler utama
│   │   │   ├── relay-control.js       # Kontrol relay
│   │   │   ├── voice-control.js       # Kontrol suara
│   │   │   ├── chart-service.js       # Layanan grafik
│   │   │   └── testing-service.js     # Layanan pengujian
│   │   └── assets/
│   │       └── icons/
│   ├── database.rules.json            # Rules database
│   ├── firebase.json                  # Konfigurasi hosting
│   ├── .firebaserc                    # Project alias
│   ├── .gitignore                     # Git ignore
│   └── README.md                      # Dokumentasi
│
└── TEMPLATE_LAPORAN.md                 # Template laporan
```

---

## Screenshot

> *Tambahkan screenshot dashboard setelah project berjalan*

| Tampilan | Screenshot |
|----------|-----------|
| Dashboard | [Screenshot Dashboard] |
| Kontrol Relay | [Screenshot Relay] |
| Perintah Suara | [Screenshot Voice] |
| Grafik Sensor | [Screenshot Chart] |
| Pengujian | [Screenshot Testing] |
| Mobile View | [Screenshot Mobile] |

---

## Lisensi

Project ini dibuat untuk keperluan pendidikan dan penelitian.

---

## Kontribusi

Jika menemukan bug atau memiliki saran, silakan buat issue atau pull request di repository GitHub.
