// ==========================================
// 1. OTURUM KONTROLÜ VE GÜVENLİK
// ==========================================
const ADMIN_EMAIL = "metiemin5555@gmail.com";

const currentPage = window.location.pathname.split("/").pop();

auth.onAuthStateChanged(function(user) {
    if (!user) {
        if (currentPage !== "index.html" && currentPage !== "login.html" && currentPage !== "") {
            console.log("Kullanıcı yok, girişe yönlendiriliyor...");
            window.location.href = "index.html";
        }
    } else {
        console.log("Kullanıcı aktif:", user.email);

        if (user.email === ADMIN_EMAIL) {
            const adminBtn = document.getElementById('adminPanelBtn');
            if (adminBtn) {
                adminBtn.style.display = "flex";
                adminBtn.onclick = function() { window.location.href = "admin.html"; };
            }
        }

        if (currentPage === "admin.html") {
            if (user.email !== ADMIN_EMAIL) {
                alert("Yetkisiz Giriş! Yönetici yetkileriniz yok.");
                window.location.href = "homepage.html";
                return;
            } else {
                if(typeof loadTopics === "function") loadTopics();
            }
        }

        if (currentPage === "index.html" || currentPage === "login.html" || currentPage === "") {
            window.location.href = "homepage.html";
        }
    }
});

// ==========================================
// 2. HATA MESAJLARI ÇEVİRİSİ
// ==========================================
function getTurkishErrorMessage(error) {
    if (error.message && error.message.includes("INVALID_LOGIN_CREDENTIALS")) return "E-posta adresi veya şifre hatalı.";
    if (error.code === 'auth/invalid-credential' || error.code === 'auth/invalid-login-credentials') return "E-posta adresi veya şifre hatalı.";
    
    switch (error.code) {
        case 'auth/user-not-found': return 'Bu e-posta adresiyle kayıtlı kullanıcı bulunamadı.';
        case 'auth/wrong-password': return 'Girdiğiniz şifre hatalı.';
        case 'auth/invalid-email': return 'Geçersiz bir e-posta adresi girdiniz.';
        case 'auth/email-already-in-use': return 'Bu e-posta adresi zaten kullanımda.';
        case 'auth/weak-password': return 'Şifre çok zayıf. En az 6 karakter olmalı.';
        case 'auth/too-many-requests': return 'Çok fazla başarısız deneme. Lütfen bekleyin.';
        case 'auth/network-request-failed': return 'İnternet bağlantınızı kontrol edin.';
        default: return 'Giriş bilgilerinizi kontrol ediniz.';
    }
}

// ==========================================
// 3. ÇIKIŞ YAP (Ortak Buton)
// ==========================================
// Bunu auth.js içine aldım çünkü her sayfada (sidebar'da) var.
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        auth.signOut().then(() => {
            window.location.href = "index.html";
        }).catch((error) => console.error("Çıkış hatası:", error));
    });
}