# TEMPLATE LAPORAN

# Analisa Kinerja Sistem IoT Berbasis Firebase Realtime Database Menggunakan ESP32, Sensor DHT, dan Empat Relay

---

## Halaman Identitas

| | |
|---|---|
| **Judul** | Analisa Kinerja Sistem IoT Berbasis Firebase Realtime Database Menggunakan ESP32, Sensor DHT, dan Empat Relay |
| **Nama Mahasiswa** | [Masukkan nama mahasiswa] |
| **NIM** | [Masukkan NIM] |
| **Mata Kuliah** | [Masukkan nama mata kuliah] |
| **Dosen Pengampu** | [Masukkan nama dosen] |
| **Program Studi** | [Masukkan nama program studi] |
| **Fakultas** | [Masukkan nama fakultas] |
| **Universitas** | [Masukkan nama universitas] |
| **Tahun Akademik** | [Masukkan tahun akademik] |

---

## BAB I — Hasil Pengujian

### 1.1 Deskripsi Sistem

Sistem IoT ini terdiri dari mikrokontroler **ESP32 DevKit V1** yang terhubung ke **Firebase Realtime Database** melalui koneksi WiFi. ESP32 membaca data suhu dan kelembapan dari sensor **DHT22**, mengontrol **empat modul relay**, dan mengirimkan data secara realtime ke cloud Firebase.

Sisi pengguna menggunakan **website dashboard** yang dibangun dengan HTML5, CSS3, dan JavaScript modular. Website terhubung ke Firebase Realtime Database yang sama sehingga perubahan data dari ESP32 langsung terlihat pada dashboard, dan perintah dari dashboard langsung diterima oleh ESP32.

Sistem juga dilengkapi dengan fitur **kontrol suara** berbahasa Indonesia menggunakan Web Speech API, **dua variasi animasi lampu** (Kiri ke Kanan dan Strobo), serta berbagai fitur pengujian untuk menganalisis kinerja sistem.

**Arsitektur komunikasi:**
```
ESP32 ←→ WiFi ←→ Firebase Realtime Database ←→ Website Dashboard
```

Setiap perintah dari website menggunakan mekanisme **command-acknowledgement** untuk mengukur response time secara akurat. Website mengirim perintah beserta ID unik dan timestamp, kemudian ESP32 mengirimkan acknowledgement setelah perintah berhasil dijalankan.

---

### 1.2 Pengujian Response Time

Pengujian response time dilakukan untuk mengukur waktu yang dibutuhkan sejak perintah dikirim dari website hingga ESP32 mengirim acknowledgement bahwa perintah telah dijalankan.

**Rumus:**
```
Response Time = Waktu Acknowledgement Diterima − Waktu Perintah Dikirim
```

#### Tabel Hasil Pengujian Response Time

| No | Relay | Perintah | Waktu Kirim | Waktu Respons | Response Time (ms) | Response Time (s) | Status |
|----|-------|----------|-------------|---------------|--------------------|--------------------|--------|
| 1 | [Masukkan relay] | [ON/OFF] | [Masukkan waktu] | [Masukkan waktu] | [Masukkan hasil] | [Masukkan hasil] | [Berhasil/Timeout] |
| 2 | | | | | | | |
| 3 | | | | | | | |
| 4 | | | | | | | |
| 5 | | | | | | | |

> **Catatan:** Data di atas harus diperoleh dari pengujian nyata menggunakan perangkat yang terhubung. Jangan mengisi data tanpa melakukan pengujian.

#### Analisis Response Time

| Parameter | Nilai |
|-----------|-------|
| Rata-rata Response Time | [Masukkan hasil rata-rata response time] |
| Response Time Tercepat | [Masukkan waktu tercepat] |
| Response Time Terlama | [Masukkan waktu terlama] |
| Jumlah Berhasil | [Masukkan jumlah] |
| Jumlah Gagal/Timeout | [Masukkan jumlah] |
| Persentase Keberhasilan | [Masukkan persentase] |

---

### 1.3 Pengujian Akurasi Sensor

Pengujian akurasi sensor DHT dilakukan dengan membandingkan pembacaan sensor terhadap alat ukur referensi (termometer/higrometer standar).

**Rumus Error:**
```
Error Suhu (%) = |Suhu Sensor − Suhu Referensi| / Suhu Referensi × 100%
Error Kelembapan (%) = |Kelembapan Sensor − Kelembapan Referensi| / Kelembapan Referensi × 100%
```

#### Tabel Pengujian Suhu

| No | Suhu Sensor (°C) | Suhu Referensi (°C) | Selisih (°C) | Error (%) |
|----|------------------:|--------------------:|-------------:|----------:|
| 1 | [Masukkan data] | [Masukkan data] | [Hitung] | [Hitung] |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |
| **Rata-rata** | | | | **[Hitung rata-rata error]** |

#### Tabel Pengujian Kelembapan

| No | Kelembapan Sensor (%) | Kelembapan Referensi (%) | Selisih (%) | Error (%) |
|----|----------------------:|-------------------------:|------------:|----------:|
| 1 | [Masukkan data] | [Masukkan data] | [Hitung] | [Hitung] |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |
| **Rata-rata** | | | | **[Hitung rata-rata error]** |

> **Catatan:** Data harus diisi berdasarkan hasil pengukuran nyata menggunakan alat ukur referensi yang terkalibrasi.

---

### 1.4 Pengujian Stabilitas

Pengujian stabilitas dilakukan selama minimal 20 menit untuk mengamati konsistensi koneksi dan performa sistem.

**Rumus Reliability:**
```
Reliability (%) = Jumlah Perintah Berhasil / Jumlah Seluruh Perintah × 100%
```

**Rumus Availability:**
```
Availability (%) = Waktu Sistem Online / Total Waktu Pengujian × 100%
```

#### Tabel Pengujian Stabilitas

| Menit | ESP32 | Firebase | Suhu (°C) | Kelembapan (%) | RSSI (dBm) | Disconnect | Relay Berhasil | Relay Gagal |
|------:|-------|----------|----------:|--------------:|-----------:|-----------:|---------------:|------------:|
| 1 | [Online/Offline] | [Terhubung/Terputus] | [Data] | [Data] | [Data] | [Data] | [Data] | [Data] |
| 2 | | | | | | | | |
| 3 | | | | | | | | |
| ... | | | | | | | | |
| 20 | | | | | | | | |

#### Ringkasan Stabilitas

| Parameter | Nilai |
|-----------|-------|
| Durasi Pengujian | [Masukkan durasi] menit |
| Reliability | [Masukkan hasil]% |
| Availability | [Masukkan hasil]% |
| Total Disconnect | [Masukkan jumlah] |
| Total Perintah Relay | [Masukkan jumlah] |
| Perintah Berhasil | [Masukkan jumlah] |
| Perintah Gagal | [Masukkan jumlah] |

---

### 1.5 Pengujian Kondisi Internet

Pengujian dilakukan pada tiga kondisi internet yang berbeda. Kondisi internet diubah secara nyata (bukan simulasi).

| Kondisi Internet | Response Time (ms) | Pengiriman Sensor | Disconnect | Waktu Recovery (detik) | Keterangan |
|------------------:|-------------------:|-------------------|----------:|----------------------:|------------|
| Internet Stabil | [Masukkan data] | [Berhasil/Gagal/Terlambat] | [Data] | [Data] | [Catatan] |
| Internet Lambat | [Masukkan data] | [Berhasil/Gagal/Terlambat] | [Data] | [Data] | [Catatan] |
| Internet Terputus | [Masukkan data] | [Berhasil/Gagal/Terlambat] | [Data] | [Data] | [Catatan] |

> **Catatan:** Kondisi internet harus diubah secara nyata, misalnya:
> - **Stabil:** Koneksi WiFi router normal
> - **Lambat:** Menggunakan hotspot ponsel dengan bandwidth terbatas atau throttling
> - **Terputus:** Mematikan WiFi sementara kemudian menyalakan kembali

---

## BAB II — Analisa dan Pembahasan

### 2.1 Analisis Response Time

[Masukkan analisis response time berdasarkan data pengujian. Jelaskan apakah response time yang diperoleh memenuhi kebutuhan kontrol realtime. Bandingkan dengan standar atau referensi yang relevan.]

Berdasarkan hasil pengujian, rata-rata response time yang diperoleh adalah [masukkan hasil] ms. Nilai ini menunjukkan bahwa [masukkan analisis apakah cukup cepat atau lambat untuk kebutuhan kontrol IoT].

### 2.2 Analisis Akurasi Sensor

[Masukkan analisis akurasi sensor. Bandingkan error yang diperoleh dengan spesifikasi sensor DHT22 (akurasi ±0.5°C untuk suhu dan ±2-5% untuk kelembapan).]

Rata-rata error suhu sebesar [masukkan hasil]% dan rata-rata error kelembapan sebesar [masukkan hasil]%. Berdasarkan datasheet sensor DHT22, akurasi suhu adalah ±0.5°C dan akurasi kelembapan adalah ±2-5%. [Masukkan perbandingan dan kesimpulan.]

### 2.3 Analisis Stabilitas Koneksi

[Masukkan analisis stabilitas berdasarkan data pengujian. Jelaskan apakah koneksi antara ESP32 dan Firebase stabil selama durasi pengujian.]

Selama pengujian [masukkan durasi] menit, sistem menunjukkan availability sebesar [masukkan hasil]% dengan [masukkan jumlah] kali disconnect. [Masukkan analisis lebih lanjut.]

### 2.4 Analisis Reliability

[Masukkan analisis reliability sistem berdasarkan rumus yang telah ditetapkan.]

Reliability sistem tercatat sebesar [masukkan hasil]%. Nilai ini menunjukkan bahwa [masukkan analisis keandalan sistem].

### 2.5 Dampak Kondisi Internet

[Masukkan analisis dampak kondisi internet terhadap kinerja sistem. Bandingkan response time dan keberhasilan pada kondisi stabil, lambat, dan terputus.]

Pada kondisi internet stabil, response time rata-rata adalah [masukkan hasil] ms. Pada kondisi lambat, meningkat menjadi [masukkan hasil] ms. Pada kondisi terputus, [masukkan analisis recovery].

### 2.6 Kendala yang Ditemukan

[Daftar kendala yang ditemukan selama pengujian, misalnya:]

1. [Masukkan kendala 1]
2. [Masukkan kendala 2]
3. [Masukkan kendala 3]

### 2.7 Penyebab Masalah

[Jelaskan penyebab dari setiap kendala yang ditemukan.]

### 2.8 Solusi atau Perbaikan

[Jelaskan solusi atau perbaikan yang dilakukan atau direkomendasikan untuk setiap kendala.]

### 2.9 Keterbatasan Sistem

Sistem ini memiliki beberapa keterbatasan:

1. Sensor DHT22 memiliki interval pembacaan minimum 2 detik.
2. Komunikasi bergantung sepenuhnya pada koneksi internet.
3. Firebase Realtime Database memiliki kuota gratis yang terbatas.
4. Web Speech API hanya berfungsi optimal pada Google Chrome.
5. [Masukkan keterbatasan lain yang ditemukan.]

---

## BAB III — Kesimpulan

Berdasarkan hasil pengujian dan analisis yang telah dilakukan, dapat disimpulkan:

1. **Integrasi ESP32 dan Firebase**: [Masukkan kesimpulan tentang keberhasilan integrasi. Jangan menyimpulkan 100% berhasil tanpa data pendukung.]

2. **Kecepatan Response Relay**: Rata-rata response time sebesar [masukkan hasil] ms menunjukkan bahwa [masukkan kesimpulan apakah cukup cepat untuk kebutuhan kontrol].

3. **Akurasi Sensor DHT**: Error rata-rata suhu sebesar [masukkan hasil]% dan kelembapan sebesar [masukkan hasil]% [masukkan kesimpulan apakah sesuai spesifikasi].

4. **Stabilitas Koneksi**: Selama pengujian [masukkan durasi] menit, sistem menunjukkan availability [masukkan hasil]% [masukkan kesimpulan tentang kestabilan].

5. **Reliability Sistem**: Reliability sebesar [masukkan hasil]% menunjukkan [masukkan kesimpulan tentang keandalan].

6. **Kemampuan Recovery**: Setelah internet terputus, sistem [masukkan kesimpulan tentang kemampuan reconnect dan recovery].

> **Penting:** Kesimpulan di atas harus diisi berdasarkan data pengujian nyata. Jangan mengklaim keberhasilan 100% tanpa didukung data pengujian yang valid.

---

## Naskah Video Demonstrasi

Durasi target: 5–10 menit

### 1. Pembukaan (0:00 – 0:30)
"Assalamualaikum warahmatullahi wabarakatuh. Perkenalkan, nama saya [nama mahasiswa], NIM [NIM], dari Program Studi [program studi]. Pada video ini saya akan mendemonstrasikan project yang berjudul Analisa Kinerja Sistem IoT Berbasis Firebase Realtime Database Menggunakan ESP32, Sensor DHT, dan Empat Relay."

### 2. Tujuan Project (0:30 – 1:00)
"Tujuan dari project ini adalah membangun sistem IoT yang dapat memonitor suhu dan kelembapan secara realtime, mengontrol empat relay dari website, serta menganalisis kinerja sistem meliputi response time, akurasi sensor, dan stabilitas koneksi."

### 3. Komponen Hardware (1:00 – 2:00)
"Komponen yang digunakan meliputi ESP32 DevKit V1 sebagai mikrokontroler utama, sensor DHT22 untuk membaca suhu dan kelembapan, modul relay 4 channel untuk mengontrol beban, serta empat LED sebagai beban demonstrasi."

### 4. Wiring dan Rangkaian (2:00 – 3:00)
"Sensor DHT terhubung ke GPIO 4, Relay 1 ke GPIO 14, Relay 2 ke GPIO 27, Relay 3 ke GPIO 26, dan Relay 4 ke GPIO 25. Semua komponen menggunakan ground bersama."

### 5. Firebase Realtime Database (3:00 – 3:30)
"Data disimpan pada Firebase Realtime Database dengan struktur yang terdiri dari node devices untuk menyimpan data sensor, status relay, mode animasi, dan status koneksi ESP32."

### 6. Tampilan Website Dashboard (3:30 – 4:30)
"Ini adalah tampilan website dashboard yang menampilkan nilai suhu dan kelembapan, status ESP32, status keempat relay, serta grafik sensor secara realtime. Dashboard ini mendukung mode terang dan gelap."

### 7. Monitoring Sensor (4:30 – 5:00)
"Pada halaman grafik, kita dapat melihat perubahan suhu dan kelembapan dalam bentuk grafik garis, beserta nilai minimum, maksimum, dan rata-rata."

### 8. Kontrol Relay (5:00 – 6:00)
"Sekarang saya akan mengontrol relay dari website. Ketika tombol ditekan, perintah dikirim ke Firebase dan diteruskan ke ESP32. Setelah ESP32 menjalankan perintah, ESP32 mengirimkan acknowledgement dan website menampilkan response time."

### 9. Animasi Lampu (6:00 – 6:30)
"Terdapat dua variasi animasi. Variasi satu adalah kiri ke kanan, di mana lampu menyala bergantian dari relay 1 hingga relay 4. Variasi dua adalah strobo, di mana semua lampu menyala dan mati secara bersamaan."

### 10. Kontrol Suara (6:30 – 7:30)
"Sistem juga mendukung kontrol suara berbahasa Indonesia. Saya akan memberikan perintah: nyalakan lampu satu... matikan lampu satu... nyalakan semua lampu... hentikan animasi."

### 11. Pengujian Response Time (7:30 – 8:30)
"Pada menu pengujian, saya menjalankan 5 percobaan response time. Hasilnya menunjukkan rata-rata response time sebesar [sebutkan hasil] milidetik dengan persentase keberhasilan [sebutkan hasil] persen."

### 12. Pengujian Disconnect dan Recovery (8:30 – 9:30)
"Sekarang saya akan memutuskan koneksi WiFi ESP32. Dashboard menunjukkan status offline. Setelah koneksi dipulihkan, ESP32 melakukan reconnect otomatis dan kembali mengirimkan data ke Firebase."

### 13. Kesimpulan (9:30 – 10:00)
"Berdasarkan pengujian, sistem IoT ini berhasil mengintegrasikan ESP32 dengan Firebase Realtime Database untuk monitoring dan kontrol secara realtime. Demikian demonstrasi project ini. Terima kasih. Wassalamualaikum warahmatullahi wabarakatuh."

---

*Dokumen ini merupakan template. Semua data pengujian harus diisi berdasarkan hasil pengujian nyata.*
