// ==========================================
// LOGIN SAYFASI ARAYÜZ VE İŞLEMLERİ (login.js)
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
    
    // --- ELEMENTLER ---
    const cardElement = document.getElementById('cardElement');
    const showRegisterBtn = document.getElementById('showRegisterBtn');
    const showLoginBtn = document.getElementById('showLoginBtn');

    const loginEmail = document.getElementById('loginEmail');
    const loginPassword = document.getElementById('loginPassword');
    const authMessage = document.getElementById('authMessage');

    const registerName = document.getElementById('registerName');
    const registerSurname = document.getElementById('registerSurname');
    const registerEmail = document.getElementById('registerEmail');
    const registerPhone = document.getElementById('registerPhone');
    const registerPassword = document.getElementById('registerPassword');
    const authMessageBack = document.getElementById('authMessageBack');

    // ==========================================
    // YENİ: AKILLI MESAJ SİSTEMİ (3 Saniye & Animasyon)
    // ==========================================
    function displayMessage(element, text, color) {
        if(!element) return;
        
        element.textContent = text;
        element.style.color = color;
        element.style.opacity = "1"; // Görünür yap

        // Animasyonu her tıklamada zorla yeniden oynatmak için (Tarayıcı Reflow Hilesi)
        element.classList.remove('error-shake');
        void element.offsetWidth; // Sihirli satır: Tarayıcıyı güncelletir
        element.classList.add('error-shake');

        // Varsa eski silme sayacını durdur
        if(element.timeoutId) clearTimeout(element.timeoutId);

        // 3 Saniye sonra yavaşça kaybet (Eğer yeşil/başarılı mesajı değilse)
        if (color !== "#2ecc71") {
            element.timeoutId = setTimeout(() => {
                element.style.opacity = "0"; // Yavaşça silikleşir (CSS transition sayesinde)
                setTimeout(() => element.textContent = "", 400); // Animasyon bitince metni temizle
            }, 3000);
        }
    }
    // ==========================================

    // --- KART ÇEVİRME ---
    if(showRegisterBtn && cardElement) {
        showRegisterBtn.addEventListener('click', () => {
            cardElement.classList.add('flipped');
            if(authMessage) { authMessage.textContent = ''; authMessage.style.opacity = "1"; }
            if(authMessageBack) { authMessageBack.textContent = ''; authMessageBack.style.opacity = "1"; }
        });
    }

    if(showLoginBtn && cardElement) {
        showLoginBtn.addEventListener('click', () => {
            cardElement.classList.remove('flipped');
            if(authMessage) { authMessage.textContent = ''; authMessage.style.opacity = "1"; }
            if(authMessageBack) { authMessageBack.textContent = ''; authMessageBack.style.opacity = "1"; }
        });
    }

    // --- ŞİFRE GÖSTER/GİZLE ---
    function setupPasswordToggle(inputId, iconId) {
        const input = document.getElementById(inputId);
        const icon = document.getElementById(iconId);
        if(input && icon) {
            icon.style.cursor = "pointer";
            icon.style.pointerEvents = "auto"; 
            
            icon.addEventListener('click', function(e) {
                e.preventDefault(); 
                const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
                input.setAttribute('type', type);
                this.classList.toggle('fa-eye');
                this.classList.toggle('fa-eye-slash');
            });
        }
    }
    setupPasswordToggle('loginPassword', 'toggleLoginPass');
    setupPasswordToggle('registerPassword', 'toggleRegisterPass');

    // --- TELEFON MASKELEME ---
    if(registerPhone) {
        registerPhone.addEventListener('input', function (e) {
            let x = e.target.value.replace(/\D/g, '').match(/(\d{0,1})(\d{0,3})(\d{0,3})(\d{0,2})(\d{0,2})/);
            if (!x[2]) { e.target.value = x[1] ? x[1] : ''; return; }
            e.target.value = (x[1] ? x[1] : '0') + ' (' + x[2] + (x[3] ? ') ' + x[3] : '') + (x[4] ? ' ' + x[4] : '') + (x[5] ? ' ' + x[5] : '');
        });
    }

    // --- İSİM DOĞRULAMA FONKSİYONU ---
    function isValidName(text) {
        const re = /^[a-zA-ZğüşıöçĞÜŞİÖÇ\s]+$/;
        return re.test(text);
    }

    function getTurkishErrorMessage(error) {
        if (error.message && error.message.includes("INVALID_LOGIN_CREDENTIALS")) return "E-posta veya şifre hatalı.";
        switch (error.code) {
            case 'auth/user-not-found': return 'Kullanıcı bulunamadı.';
            case 'auth/wrong-password': return 'Şifre hatalı.';
            case 'auth/invalid-email': return 'Geçersiz e-posta formatı.';
            case 'auth/email-already-in-use': return 'Bu e-posta zaten kullanımda.';
            case 'auth/weak-password': return 'Şifre en az 6 karakter olmalı.';
            case 'auth/too-many-requests': return 'Çok fazla deneme! Biraz bekleyin.';
            default: return 'Bir hata oluştu: ' + error.message;
        }
    }

    // --- GİRİŞ YAP BUTONU ---
    const loginBtn = document.getElementById("loginBtn");
    if(loginBtn) {
        loginBtn.addEventListener("click", () => {
            const email = loginEmail.value;
            const password = loginPassword.value;
            
            if(email.trim() === "" || password.trim() === "") {
                displayMessage(authMessage, "Lütfen bilgilerinizi girin.", "#e74c3c");
                return;
            }

            auth.signInWithEmailAndPassword(email, password)
                .then(() => {
                    displayMessage(authMessage, "Giriş başarılı! Yönlendiriliyorsunuz...", "#2ecc71");
                    setTimeout(() => window.location.href = "homepage.html", 1000);
                })
                .catch((error) => {
                    displayMessage(authMessage, getTurkishErrorMessage(error), "#e74c3c");
                });
        });
    }

    // --- KAYIT OL BUTONU ---
    const registerBtn = document.getElementById('registerBtn');
    if(registerBtn) {
        registerBtn.addEventListener('click', () => {
            const name = registerName.value.trim();
            const surname = registerSurname.value.trim();
            const email = registerEmail.value.trim();
            const phone = registerPhone.value.trim();
            const password = registerPassword.value;

            if (name === "" || surname === "") {
                displayMessage(authMessageBack, "Ad ve Soyad alanları boş bırakılamaz.", "#e74c3c");
                return;
            }

            if (!isValidName(name) || !isValidName(surname)) {
                displayMessage(authMessageBack, "Ad/Soyad rakam veya sembol içeremez.", "#e74c3c");
                return;
            }
            
            if (name.length < 2 || surname.length < 2) {
                displayMessage(authMessageBack, "Ad ve Soyad en az 2 karakter olmalıdır.", "#e74c3c");
                return;
            }

            if (email === "" || password === "") {
                displayMessage(authMessageBack, "E-posta ve şifre zorunludur.", "#e74c3c");
                return;
            }

            displayMessage(authMessageBack, "Kayıt işlemi yapılıyor...", "#3498db");

            auth.createUserWithEmailAndPassword(email, password)
                .then((userCredential) => {
                    return db.collection('users').doc(userCredential.user.uid).set({
                        name: name,
                        surname: surname,
                        phone: phone, 
                        email: email,
                        favorites: [],
                        wrongQuestions: []
                    });
                })
                .then(() => {
                    displayMessage(authMessageBack, "Kayıt Başarılı! Yönlendiriliyorsunuz...", "#2ecc71");
                    setTimeout(() => window.location.href = "homepage.html", 1500);
                })
                .catch((error) => {
                    displayMessage(authMessageBack, getTurkishErrorMessage(error), "#e74c3c");
                });
        });
    }
});