// ==========================================
// KULLANICI PROFİL SAYFASI (userPages.js)
// ==========================================

let currentUser = null;

// Sadece Kullanıcı Bilgilerini Yüklemek İçin Dinliyoruz
// (Yönlendirmeleri ve Admin kontrolünü auth.js yapıyor)
auth.onAuthStateChanged(function(user) {
    if (user) {
        currentUser = user;
        loadFullProfileData(); // Formları doldur
        loadSidebarTopics();   // Sidebar'ı Doldur
    }
});


// ==========================================
// 1. SIDEBAR DOLDURMA & MENÜ
// ==========================================
function loadSidebarTopics() {
    const list = document.getElementById('topicList');
    if (!list) return;
    
    list.innerHTML = "<li style='color:#ccc; padding:10px;'>Yükleniyor...</li>";

    db.collection("studyUnits").get().then(snapshot => {
        list.innerHTML = "";
        let tempTopics = [];

        snapshot.forEach(doc => {
            tempTopics.push({ id: doc.id, name: doc.data().name });
        });

        tempTopics.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

        tempTopics.forEach((topic, index) => {
            let li = document.createElement("li");
            li.textContent = topic.name;
            li.addEventListener("click", () => {
                window.location.href = "homepage.html?openTopic=" + index;
            });
            list.appendChild(li);
        });
    });
}

// Review Linkleri
const reviewLinks = document.querySelectorAll('.review-link');
if (reviewLinks.length > 0) {
    reviewLinks.forEach(link => {
        link.addEventListener("click", function() {
            const viewType = this.dataset.view;
            window.location.href = "homepage.html?openReview=" + viewType;
        });
    });
}


// ==========================================
// 2. PROFİL VERİLERİNİ DOLDURMA
// ==========================================
function loadFullProfileData() {
    if (!currentUser) return;
    
    // Email Inputunu Doldur
    const emailInput = document.getElementById('displayEmail');
    if (emailInput) {
        emailInput.value = currentUser.email;
    }

    // E-POSTA DURUM İKONLARI
    const statusArea = document.getElementById('emailStatusArea');
    if (statusArea) {
        if (currentUser.emailVerified) {
            statusArea.innerHTML = `
                <i class="fas fa-check-circle" 
                   style="color: #2ecc71; font-size: 1rem; cursor: help;" 
                   title="Email adresiniz doğrulanmıştır ✅">
                </i>
            `;
        } else {
            statusArea.innerHTML = `
                <i class="fas fa-times-circle" style="color: #e74c3c; font-size: 1rem;" title="Doğrulanmamış"></i>
                <button id="miniVerifyBtn" style="
                    background: none; border: 1px solid #e74c3c; color: #e74c3c; 
                    padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; 
                    cursor: pointer; transition: 0.2s; font-weight: bold;">
                    Doğrula
                </button>
                <span id="miniMsg" style="font-size: 0.9rem; color: #666;"></span>
            `;

            setTimeout(() => {
                const btn = document.getElementById('miniVerifyBtn');
                if (btn) {
                    btn.addEventListener('click', function() {
                        const msg = document.getElementById('miniMsg');
                        this.disabled = true;
                        this.textContent = "...";
                        
                        currentUser.sendEmailVerification()
                            .then(() => {
                                this.style.display = 'none';
                                msg.textContent = "Link gönderildi! (Sayfayı Yenile)";
                                msg.style.color = "#27ae60";
                            })
                            .catch((error) => {
                                msg.textContent = "Hata oluştu";
                                msg.style.color = "red";
                                this.disabled = false;
                                this.textContent = "Doğrula";
                            });
                    });
                }
            }, 100);
        }
    }

    // Diğer Profil Bilgilerini Çek
    db.collection('users').doc(currentUser.uid).get().then(doc => {
        if (doc.exists) {
            const data = doc.data();
            const fullNameEl = document.getElementById('displayFullName');
            const phoneInput = document.getElementById('displayPhone');
            
            if (fullNameEl) fullNameEl.textContent = (data.name + " " + data.surname).toUpperCase();
            if (phoneInput) phoneInput.value = data.phone || "0 (5xx) xxx xx xx";
        }
    });
}


// ==========================================
// 3. MODAL YÖNETİMİ & ORTAK FONKSİYONLAR
// ==========================================
window.openModal = (id) => {
    document.getElementById(id).classList.add('active');
};

window.closeModal = (id) => {
    const modal = document.getElementById(id);
    modal.classList.remove('active');
    
    // İnputları ve mesajları temizle
    modal.querySelectorAll('input').forEach(input => input.value = "");
    const msg = modal.querySelector('.modal-msg');
    if (msg) msg.textContent = "";
    
    // Özel UI sıfırlamaları
    if (id === 'emailModal') resetEmailUI();
    if (id === 'phoneModal') resetPhoneUI();
};

// Dışarı tıklayınca modalı kapat
window.onclick = (e) => {
    if (e.target.classList.contains('modal')) {
        window.closeModal(e.target.id);
    }
};

// ESC Tuşu ile Modalları Kapatma
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape' || event.key === 'Esc') {
        const openModals = document.querySelectorAll('.modal.active');
        openModals.forEach(modal => {
            modal.classList.remove('active');
        });
    }
});


// ==========================================
// 4. TELEFON GÜNCELLEME (RECAPTCHA & SMS) - 503 HATASINA KARŞI GÜÇLENDİRİLDİ
// ==========================================
let confirmationResult = null;
let pendingNewPhone = null;

function setupRecaptcha() {
    // Eğer önceden var olan ama çökmüş (destroyed) bir reCAPTCHA varsa, önce onun enkazını temizle
    if (window.recaptchaVerifier) {
        try {
            window.recaptchaVerifier.clear();
        } catch (e) {
            console.warn("Eski reCAPTCHA temizlenirken ufak bir sorun oldu (önemsiz):", e);
        }
        window.recaptchaVerifier = null;
    }

    // Yepyeni, taze bir reCAPTCHA oluştur (Her denemede sıfırdan başla)
    window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier('recaptcha-container', {
        'size': 'invisible',
        'callback': (response) => {},
        'expired-callback': () => {
             // Zaman aşımına uğrarsa butonu tekrar aktif et
             const btn = document.getElementById('sendPhoneCodeBtn');
             if(btn) {
                 btn.disabled = false;
                 btn.textContent = "Tekrar Dene";
             }
        }
    });
}

const phoneInputModal = document.getElementById('newPhoneInput');
if (phoneInputModal) {
    phoneInputModal.addEventListener('input', function (e) {
        let input = e.target.value.replace(/\D/g, '');
        if (input.length > 0 && input[0] !== '0') input = '0' + input;
        input = input.substring(0, 11);
        
        let formatted = "";
        if (input.length > 0) formatted = input.substring(0, 1);
        if (input.length > 1) formatted += " (" + input.substring(1, 4);
        if (input.length > 4) formatted += ") " + input.substring(4, 7);
        if (input.length > 7) formatted += " " + input.substring(7, 9);
        if (input.length > 9) formatted += " " + input.substring(9, 11);
        
        e.target.value = formatted;
    });
}

const sendPhoneBtn = document.getElementById('sendPhoneCodeBtn');
if (sendPhoneBtn) {
    sendPhoneBtn.addEventListener('click', () => {
        const rawPhone = document.getElementById('newPhoneInput').value;
        const msg = document.getElementById('phoneMsg');
        const cleanPhone = rawPhone.replace(/\D/g, '');
        
        if (cleanPhone.length < 11) {
            msg.textContent = "Lütfen telefon numarasını eksiksiz girin.";
            msg.style.color = "red";
            return;
        }

        const formattedPhone = "+90" + cleanPhone.substring(1);
        sendPhoneBtn.disabled = true;
        sendPhoneBtn.textContent = "SMS Gönderiliyor...";
        msg.textContent = "Sunucuyla iletişim kuruluyor...";
        msg.style.color = "#666";

        // Her tıklamada sıfırdan taze reCAPTCHA kur (503 çökmesini engeller)
        setupRecaptcha();
        const appVerifier = window.recaptchaVerifier;

        auth.signInWithPhoneNumber(formattedPhone, appVerifier)
            .then((result) => {
                confirmationResult = result;
                pendingNewPhone = rawPhone;

                msg.textContent = "";
                document.getElementById('step1-phone').style.display = 'none';
                document.getElementById('step2-phone-code').style.display = 'block';
                
                sendPhoneBtn.textContent = "SMS Kodu Gönder";
                sendPhoneBtn.disabled = false;
            })
            .catch((error) => {
                sendPhoneBtn.disabled = false;
                sendPhoneBtn.textContent = "Tekrar Dene";
                
                // Hata yakalama mesajları detaylandırıldı (Özellikle 503 Backend Error için)
                if (error.code === 'auth/quota-exceeded') {
                    msg.textContent = "SMS kotası doldu. Lütfen daha sonra tekrar deneyin.";
                } else if (error.code === 'auth/invalid-phone-number') {
                    msg.textContent = "Geçersiz numara. Lütfen kontrol edin.";
                } else if (error.message.includes('503') || error.message.includes('Error code: 39') || error.code === 'auth/internal-error') {
                    msg.textContent = "Sunucu/Operatör SMS gönderimini engelledi. (Spam Koruması). Lütfen daha sonra tekrar deneyin.";
                } else {
                    msg.textContent = "Hata: " + error.message;
                }
                
                msg.style.color = "red";
                
                // Hata alındığında bozulan reCAPTCHA'yı tamamen sil ki diğer denemede JS çökmesin!
                if (window.recaptchaVerifier) {
                    try { window.recaptchaVerifier.clear(); } catch(e){}
                    window.recaptchaVerifier = null;
                }
            });
    });
}

const verifyAndSavePhoneBtn = document.getElementById('verifyAndSavePhoneBtn');
if (verifyAndSavePhoneBtn) {
    verifyAndSavePhoneBtn.addEventListener('click', () => {
        const userCode = document.getElementById('phoneVerifyInput').value.trim();
        const msg = document.getElementById('phoneMsg');

        if (!userCode) {
            msg.textContent = "Kodu girin.";
            msg.style.color = "red";
            return;
        }

        verifyAndSavePhoneBtn.disabled = true;
        verifyAndSavePhoneBtn.textContent = "Doğrulanıyor...";

        if (!confirmationResult) {
            msg.textContent = "Hata: Oturum yok.";
            verifyAndSavePhoneBtn.disabled = false;
            return;
        }

        const credential = firebase.auth.PhoneAuthProvider.credential(confirmationResult.verificationId, userCode);

        currentUser.updatePhoneNumber(credential)
            .then(() => {
                msg.textContent = "Veritabanı güncelleniyor...";
                return db.collection('users').doc(currentUser.uid).set({ phone: pendingNewPhone }, { merge: true });
            })
            .then(() => {
                document.getElementById('displayPhone').value = pendingNewPhone;
                msg.textContent = "Telefon başarıyla güncellendi! ✅";
                msg.style.color = "green";
                
                setTimeout(() => {
                    window.closeModal('phoneModal');
                    verifyAndSavePhoneBtn.disabled = false;
                    verifyAndSavePhoneBtn.textContent = "Doğrula ve Kaydet";
                }, 1500);
            })
            .catch((error) => {
                verifyAndSavePhoneBtn.disabled = false;
                verifyAndSavePhoneBtn.textContent = "Doğrula ve Kaydet";

                if (error.code === 'auth/credential-already-in-use') {
                    msg.textContent = "Bu numara zaten kullanımda.";
                } else if (error.code === 'auth/invalid-verification-code') {
                    msg.textContent = "Hatalı SMS kodu.";
                } else {
                    msg.textContent = "Hata: " + error.message;
                }
                msg.style.color = "red";
            });
    });
}

function resetPhoneUI() {
    const s1 = document.getElementById('step1-phone');
    const s2 = document.getElementById('step2-phone-code');
    const btn = document.getElementById('sendPhoneCodeBtn');
    const verifyBtn = document.getElementById('verifyAndSavePhoneBtn');
    const input = document.getElementById('newPhoneInput');
    const codeInput = document.getElementById('phoneVerifyInput');
    const msg = document.getElementById('phoneMsg');

    if (s1 && s2) {
        s1.style.display = 'block';
        s2.style.display = 'none';
    }
    
    pendingNewPhone = null;
    confirmationResult = null;
    
    if (btn) { btn.disabled = false; btn.textContent = "SMS Kodu Gönder"; }
    if (verifyBtn) { verifyBtn.disabled = false; verifyBtn.textContent = "Doğrula ve Kaydet"; }
    if (input) input.value = "";
    if (codeInput) codeInput.value = "";
    if (msg) msg.textContent = "";
    
    // Modal kapanırken o anki reCAPTCHA izlerini sil (RAM tasarrufu ve temiz başlangıç)
    if (window.recaptchaVerifier) {
        try { window.recaptchaVerifier.clear(); } catch(e){}
        window.recaptchaVerifier = null;
    }
}


// ==========================================
// 5. EMAIL GÜNCELLEME (EMAILJS)
// ==========================================
let generatedCode = null;
let pendingNewEmail = null;

const sendEmailBtn = document.getElementById('sendCodeBtn');
if (sendEmailBtn) {
    sendEmailBtn.addEventListener('click', function() {
        const newEmail = document.getElementById('newEmailInput').value;
        const msg = document.getElementById('emailMsg');

        if (!newEmail || !newEmail.includes('@')) {
            msg.textContent = "Lütfen geçerli bir email adresi giriniz.";
            msg.style.color = "red";
            return;
        }

        if (newEmail === currentUser.email) {
            msg.textContent = "Yeni mail adresi eskisiyle aynı olamaz.";
            msg.style.color = "red";
            return;
        }

        this.disabled = true;
        this.textContent = "Gönderiliyor...";
        msg.textContent = "Kod oluşturuluyor, lütfen bekleyin...";
        msg.style.color = "#666";

        generatedCode = Math.floor(100000 + Math.random() * 900000);
        pendingNewEmail = newEmail;

        const templateParams = {
            to_email: newEmail,
            code: generatedCode,
            new_email: newEmail
        };

        const serviceID = "service_k3488vc";
        const templateID = "template_dvugypy";

        emailjs.send(serviceID, templateID, templateParams)
            .then(() => {
                msg.textContent = "";
                document.getElementById('step1-email').style.display = 'none';
                document.getElementById('step2-code').style.display = 'block';
                document.getElementById('codeTimer').textContent = `Doğrulama kodu ${newEmail} adresine gönderildi.`;
            })
            .catch((err) => {
                msg.textContent = "Mail gönderilemedi! Hata: " + JSON.stringify(err);
                msg.style.color = "red";
                this.disabled = false;
                this.textContent = "Tekrar Dene";
            });
    });
}

const verifyAndSaveEmailBtn = document.getElementById('verifyAndSaveEmailBtn');
if (verifyAndSaveEmailBtn) {
    verifyAndSaveEmailBtn.addEventListener('click', function() {
        const userCode = document.getElementById('verificationCodeInput').value;
        const msg = document.getElementById('emailMsg');

        if (String(userCode).trim() !== String(generatedCode)) {
            msg.textContent = "❌ Hatalı kod! Lütfen kontrol edin.";
            msg.style.color = "red";
            return;
        }

        this.disabled = true;
        this.textContent = "Güncelleniyor...";
        msg.textContent = "Kod doğru! İşlem yapılıyor...";
        msg.style.color = "orange";
        
        currentUser.updateEmail(pendingNewEmail)
            .then(() => {
                return db.collection('users').doc(currentUser.uid).update({ email: pendingNewEmail });
            })
            .then(() => {
                alert("✅ E-POSTA GÜNCELLENDİ!\n\nGüvenlik gereği oturumunuz kapatılıyor.\nLütfen YENİ e-posta adresinizle giriş yapın ve profil sayfasındaki 'Doğrula' butonunu kullanın.");
                auth.signOut().then(() => window.location.href = "index.html");
            })
            .catch((error) => {
                this.disabled = false;
                this.textContent = "Doğrula ve Kaydet";
                
                if (error.code === 'auth/requires-recent-login') {
                    alert("⚠️ GÜVENLİK UYARISI:\n\nOturum süreniz dolmuş. Lütfen çıkış yapıp tekrar girdikten sonra deneyin.");
                    auth.signOut().then(() => window.location.href = "index.html");
                } else if (error.code === 'auth/email-already-in-use') {
                    msg.textContent = "Bu e-posta adresi zaten kullanımda.";
                } else {
                    msg.textContent = "Hata: " + error.message;
                }
                msg.style.color = "red";
            });
    });
}

function resetEmailUI() {
    const s1 = document.getElementById('step1-email');
    const s2 = document.getElementById('step2-code');
    const btn = document.getElementById('sendCodeBtn');
    const verifyBtn = document.getElementById('verifyAndSaveEmailBtn');
    const msg = document.getElementById('emailMsg');
    const emailInput = document.getElementById('newEmailInput');
    const codeInput = document.getElementById('verificationCodeInput');

    if (s1 && s2) {
        s1.style.display = 'block';
        s2.style.display = 'none';
    }

    if (btn) { btn.disabled = false; btn.textContent = "Doğrulama Kodu Gönder"; }
    if (verifyBtn) { verifyBtn.disabled = false; verifyBtn.textContent = "Doğrula ve Kaydet"; }
    if (msg) msg.textContent = "";
    if (emailInput) emailInput.value = "";
    if (codeInput) codeInput.value = "";

    generatedCode = null;
    pendingNewEmail = null;
}


// ==========================================
// 6. ŞİFRE GÜNCELLEME & ŞİFRE GÖSTERME (GÖZ)
// ==========================================
const passBtn = document.getElementById('savePassBtn');
if (passBtn) {
    passBtn.addEventListener('click', () => {
        const p1 = document.getElementById('newPass1').value;
        const p2 = document.getElementById('newPass2').value;
        const msg = document.getElementById('passMsg');
        
        if (p1 === "" || p2 === "") {
            msg.textContent = "Lütfen tüm alanları doldurun.";
            msg.style.color = "red";
            return;
        }
        if (p1.length < 6) {
            msg.textContent = "Şifre en az 6 karakter olmalı.";
            msg.style.color = "red";
            return;
        }
        if (p1 !== p2) {
            msg.textContent = "Şifreler uyuşmuyor.";
            msg.style.color = "red";
            return;
        }
        
        msg.textContent = "Güncelleniyor...";
        msg.style.color = "blue";
        passBtn.disabled = true;
        
        currentUser.updatePassword(p1)
            .then(() => {
                msg.textContent = "Şifreniz değiştirildi!";
                msg.style.color = "green";
                document.getElementById('newPass1').value = "";
                document.getElementById('newPass2').value = "";
                
                setTimeout(() => {
                    window.closeModal('passwordModal');
                    passBtn.disabled = false;
                    msg.textContent = "";
                }, 1500);
            })
            .catch(err => {
                passBtn.disabled = false;
                msg.style.color = "red";
                if (err.code === 'auth/requires-recent-login') {
                    msg.textContent = "Güvenlik: Lütfen çıkış yapıp tekrar girdikten sonra deneyin.";
                } else {
                    msg.textContent = "Hata: " + err.message;
                }
            });
    });
}

const eyes = document.querySelectorAll('.toggle-modal-pass');
if (eyes.length > 0) {
    eyes.forEach(eye => {
        eye.style.cursor = "pointer";
        eye.onclick = function() {
            const targetId = this.getAttribute('data-target');
            const inp = document.getElementById(targetId);
            if (!inp) return;

            if (inp.type === 'password') {
                inp.type = 'text';
                this.classList.remove('fa-eye');
                this.classList.add('fa-eye-slash');
                this.style.color = "#34495e";
            } else {
                inp.type = 'password';
                this.classList.remove('fa-eye-slash');
                this.classList.add('fa-eye');
                this.style.color = "";
            }
        };
    });
}


// ==========================================
// 7. ORTAK BUTONLAR & MENÜ KONTROLÜ
// ==========================================
const homepageBtn = document.getElementById('homepageBtn');
if (homepageBtn) {
    homepageBtn.addEventListener('click', () => window.location.href = "homepage.html");
}

const menuBtn = document.getElementById('menuToggle');
const sidebar = document.querySelector('.sidebar');

function syncMenuIcon() {
    if (!sidebar || !menuBtn) return;
    const isMobile = window.innerWidth <= 768;
    const isOpen = isMobile ? sidebar.classList.contains('active') : !sidebar.classList.contains('closed');
    
    if (isOpen) {
        menuBtn.classList.add('active');
    } else {
        menuBtn.classList.remove('active');
    }
}

if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (window.innerWidth <= 768) {
            sidebar.classList.toggle('active');
            if (sidebar.classList.contains('active')) sidebar.classList.remove('closed');
        } else {
            sidebar.classList.toggle('closed');
        }
        syncMenuIcon();
    });

    document.addEventListener('click', function(e) {
        if (sidebar.classList.contains('active') && !sidebar.contains(e.target) && e.target !== menuBtn && !menuBtn.contains(e.target)) {
            sidebar.classList.remove('active');
            sidebar.classList.add('closed');
            syncMenuIcon();
        }
    });

    syncMenuIcon();
    window.addEventListener('resize', syncMenuIcon);
}


// ==========================================
// 8. SES HIZI AYARLARI (DİNAMİK LABEL)
// ==========================================
const speedRangeInput = document.getElementById('voiceSpeedRange');
const speedValueLabel = document.getElementById('speedValueLabel');
const testBtn = document.getElementById('testVoiceBtn');
const allLabels = document.querySelectorAll('.slider-labels span');

const speedMap = { "1": 0.25, "2": 0.50, "3": 1.0, "4": 1.50, "5": 2.0 };

function updateLabels(sliderVal) {
    const activeIndex = sliderVal - 1;
    allLabels.forEach((label, index) => {
        if (index === activeIndex) {
            label.classList.add('active-label');
        } else {
            label.classList.remove('active-label');
        }
    });
}

function getSliderValueFromSpeed(speed) {
    const keys = Object.keys(speedMap);
    let bestKey = "3";
    let minDiff = 100;
    
    keys.forEach(key => {
        const diff = Math.abs(speedMap[key] - speed);
        if (diff < minDiff) { 
            minDiff = diff; 
            bestKey = key; 
        }
    });
    return parseInt(bestKey);
}

const savedSpeed = parseFloat(localStorage.getItem('ttsSpeed')) || 1.0;

if (speedRangeInput) {
    const startVal = getSliderValueFromSpeed(savedSpeed);
    speedRangeInput.value = startVal;
    speedValueLabel.textContent = savedSpeed + 'x';
    updateLabels(startVal);

    speedRangeInput.addEventListener('input', (e) => {
        const sliderVal = parseInt(e.target.value);
        const realSpeed = speedMap[sliderVal];
        speedValueLabel.textContent = realSpeed + 'x';
        updateLabels(sliderVal);
    });

    speedRangeInput.addEventListener('change', (e) => {
        const sliderVal = e.target.value;
        const realSpeed = speedMap[sliderVal];
        localStorage.setItem('ttsSpeed', realSpeed);
    });

    if (testBtn) {
        testBtn.addEventListener('click', () => {
            const sliderVal = speedRangeInput.value;
            const speedToTest = speedMap[sliderVal];
            const utterance = new SpeechSynthesisUtterance(`Hız testi: ${speedToTest} çarpı.`);
            utterance.lang = 'tr-TR';
            utterance.rate = speedToTest;
            
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utterance);
        });
    }
}