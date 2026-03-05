# 🚀 Q-Card: Akıllı Öğrenme Asistanı

Q-Card, kullanıcıların kendi öğrenme setlerini oluşturabileceği, konuları flashcard (soru-cevap kartları) mantığıyla tekrar edebileceği ve öğrenme süreçlerini takip edebileceği modern bir web uygulamasıdır.

## ✨ Öne Çıkan Özellikler
* **Dinamik Karşılama Sihirbazı (Onboarding):** Cihazın dokunmatik veya klavyeli olduğunu otomatik algılayan, akıllı menü etkileşimli Driver.js entegrasyonu.
* **Üst Düzey Güvenlik (SecOps):** Askeri sınıf Firebase Firestore güvenlik kuralları ve Google Cloud API kısıtlamaları.
* **Akıllı Sesli Okuma (TTS):** Soruları ve cevapları sesli dinleme imkanı.
* **Gözden Geçirme Modu:** Sadece yanlış yapılan veya yıldızlanan (önemli) soruları filtreleyerek sınava yönelik nokta atışı çalışma imkanı.
* **Tam Responsive Tasarım:** Telefon, tablet ve bilgisayarlarda kusursuz çalışan esnek karanlık tema (Dark Mode) UI/UX.

## 🛠️ Kullanılan Teknolojiler
* **Frontend:** HTML5, CSS3, Vanilla JavaScript
* **Backend & Veritabanı:** Firebase (Auth & Firestore)
* **Kütüphaneler:** Driver.js (Rehber), EmailJS, SweetAlert2

## 🔒 Güvenlik Notu
Bu projenin veritabanı, izinsiz okuma/yazma işlemlerine karşı Firestore kuralları ile %100 oranında zırhlanmış olup, API anahtarları yalnızca belirlenen domainlerde çalışacak şekilde kısıtlanmıştır.