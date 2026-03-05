// ==========================================
// FIREBASE AYARLARI VE MOTORUN BAŞLATILMASI (v8 Compat)
// ==========================================

var firebaseConfig = {
    apiKey: "AIzaSyAj2cn7q8l80mlIkeHMCil7f1bRgJ5ulaM",
    authDomain: "webquiz-e05cf.firebaseapp.com",
    projectId: "webquiz-e05cf",
    storageBucket: "webquiz-e05cf.appspot.com",
    messagingSenderId: "336535219536",
    appId: "1:336535219536:web:6dc98ecf69a38c84e09055",
    measurementId: "G-V1HS0PJMCC"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// Global değişkenlere ata ki diğer dosyalar da görsün
window.auth = firebase.auth();
window.db = firebase.firestore();