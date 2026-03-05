console.time("Toplam Başlangıç Süresi");

// ============================================================
// --- TEMEL DEĞİŞKENLER VE ÖNBELLEK ---
// ============================================================
// Not: auth ve db artık firebaseInit.js'den otomatik geliyor.
if (window.db) {
    window.db.enablePersistence({ synchronizeTabs: true }).catch(err => console.log("Önbellek hatası:", err.code));
}

var topics = [];
var currentTopicIndex = 0;
var currentQuestionIndex = 0;
var currentTopic = null;
var currentQuestion = null;
var currentUser = null;
var userData = { favorites: [], wrongQuestions: [] };
var isTopicsLoaded = false; 

// ============================================================
// 1. HAMLE: HİBRİT YÜKLEME (ÖNCE MENÜ, SONRA İÇERİK)
// ============================================================
const topicsUnsubscribe = db.collection("studyUnits").onSnapshot(snapshot => {
    if (snapshot.empty) return;

    let tempTopics = [];
    let promises = [];

    // 1. ADIM: İskelet
    snapshot.forEach(unitDoc => {
        let unitData = { id: unitDoc.id, name: unitDoc.data().name, questions: [] };
        tempTopics.push(unitData);
    });

    // 2. ADIM: Sıralama ve Sidebar
    tempTopics.sort((a,b) => a.name.localeCompare(b.name, undefined, {numeric: true, sensitivity: 'base'}));
    
    topics = tempTopics; 
    isTopicsLoaded = true;
    populateSidebar(); 

    // 3. ADIM: Soruları Çekme
    snapshot.forEach((unitDoc) => {
        let targetTopic = topics.find(t => t.id === unitDoc.id);
        
        let p = unitDoc.ref.collection("questions")
            .orderBy("createdAt", "asc") 
            .get() 
            .then(qSnap => {
                qSnap.forEach(qDoc => {
                    let qData = qDoc.data();
                    qData.id = qDoc.id;
                    if(targetTopic) targetTopic.questions.push(new Question(qData));
                });
            })
            .catch(() => {
                // Tarih yoksa sıralamasız çek (Yedek Plan)
                return unitDoc.ref.collection("questions").get().then(qSnap => {
                    qSnap.forEach(qDoc => {
                        let qData = qDoc.data();
                        qData.id = qDoc.id;
                        if(targetTopic) targetTopic.questions.push(new Question(qData));
                    });
                });
            });
            
        promises.push(p);
    });

    // 4. ADIM: Güncelleme
    Promise.all(promises).then(() => {
        if(currentUser) {
            applyUserMarks();
            
            const urlParams = new URLSearchParams(window.location.search);
            const reviewParam = urlParams.get('openReview');

            if (reviewParam) {
                changeView('review', reviewParam);
            } else {
                const studyView = document.getElementById('studyView');
                if(studyView && studyView.style.display !== 'none') {
                    updateCardContent(); 
                }
            }
        }
    });
});

// ============================================================
// 2. HAMLE: VERİ YÜKLEME (SADECE AUTH TETİKLEYİCİSİ)
// ============================================================
auth.onAuthStateChanged(function(user) {
    if(user) {
        currentUser = user;

        if(document.getElementById('displayFullName')) loadSimpleProfile();

        fetchUserData().then(() => {
            applyUserMarks();
            const urlParams = new URLSearchParams(window.location.search);
            
            if(urlParams.get('openReview')) {
                changeView('review', urlParams.get('openReview')); 
            }
            else if(urlParams.has('openTopic')) {
                const tIndex = parseInt(urlParams.get('openTopic'));
                if(topics.length > tIndex) loadTopic(tIndex);
            }

            console.timeEnd("Toplam Başlangıç Süresi");
        });

        // 🌟 KULLANICI GİRİŞ YAPTI, SİHİRBAZI ÇALIŞTIR! 🌟
        // Kullanıcının ismini biliyorsak ismini yolluyoruz, yoksa varsayılan isimle açılıyor.
        db.collection('users').doc(user.uid).get().then(doc => {
            if(doc.exists && doc.data().name) {
                runOnboardingWizard(doc.data().name); // İsmiyle hitap et
            } else {
                runOnboardingWizard(); // İsim yoksa standart aç
            }
        });

    } else {
        window.location.href = "index.html";
    }
    // NOT: Yönlendirme işlemi auth.js tarafından yapıldığı için buradaki "else" bloğunu sildik.
});

// ============================================================
// --- FONKSİYONLAR ---
// ============================================================
function fetchUserData() {
    if(!currentUser) return Promise.resolve();
    return db.collection('users').doc(currentUser.uid).get().then((doc) => {
        if (doc.exists) {
            let data = doc.data();
            userData.favorites = data.favorites || [];
            userData.wrongQuestions = data.wrongQuestions || [];
        }
    });
}

function loadSimpleProfile() {
    db.collection('users').doc(currentUser.uid).get({source: 'cache'})
        .catch(() => db.collection('users').doc(currentUser.uid).get())
        .then(doc => {
            if(doc.exists) {
                document.getElementById('displayFullName').textContent = (doc.data().name + " " + doc.data().surname).toUpperCase();
            }
        });
}

function populateSidebar(){
    const sidebarList = document.getElementById('topicList');
    if(!sidebarList) return;
    sidebarList.innerHTML = "";
    
    if(topics.length === 0) {
        sidebarList.innerHTML = "<li style='padding:10px; color:#aaa;'>Yükleniyor...</li>";
        return;
    }
    
    topics.forEach(function(topic, index){
        var li = document.createElement("li");
        li.textContent = topic.name;
        li.addEventListener("click", function(){ loadTopic(index); });
        sidebarList.appendChild(li);
    });
}

function Question(data) {
    this.id = data.id; this.q = data.q; this.a = data.a;
    this.isWrong = false; this.isStarred = false; 
}

function applyUserMarks() {
    topics.forEach(topic => {
        topic.questions.forEach(q => {
            if (userData.wrongQuestions.includes(q.id)) q.isWrong = true;
            if (userData.favorites.includes(q.id)) q.isStarred = true;
        });
    });
    if(currentQuestion) updateCardContent();
}

function loadTopic(index){
    if(!document.getElementById('studyView')) return;
    currentTopicIndex = index;
    currentTopic = topics[index];
    currentQuestionIndex = 0;
    
    const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname + '?openTopic=' + index;
    window.history.pushState({path:newUrl},'',newUrl);

    const items = document.querySelectorAll("#topicList li");
    items.forEach((li, i) => li.classList.toggle('active', i === index));
    document.querySelectorAll('.review-link').forEach(l => l.classList.remove('active'));
    
    const title = document.getElementById('topicTitle');
    title.textContent = currentTopic.name;
    title.style.color = ""; 

    changeView('study');
    updateCardContent();

    if (window.innerWidth <= 768 && sidebar.classList.contains('active')) {
        sidebar.classList.remove('active');
        sidebar.classList.add('closed'); 
        syncMenuIcon();
    }
}

function updateCardContent(){
    const qt = document.getElementById('questionText');
    if(!qt) return;

    if(!currentTopic || !currentTopic.questions || currentTopic.questions.length === 0) {
        qt.textContent = "Başlamak için sol menüden bir konu seçin.";
        return;
    }
    
    currentQuestion = currentTopic.questions[currentQuestionIndex];
    document.getElementById('topicTitle').textContent = currentTopic.name;
    qt.textContent = currentQuestion.q;
    document.getElementById('answerText').textContent = currentQuestion.a;
    
    document.getElementById('flashCard').classList.remove('is-flipped');
    document.getElementById('questionCounter').textContent = (currentQuestionIndex + 1) + " / " + currentTopic.questions.length;
    
    let wrongBtn = document.getElementById('markWrong');
    let starBtn = document.getElementById('markStar');
    if(wrongBtn) wrongBtn.classList.toggle('active', currentQuestion.isWrong);
    if(starBtn) starBtn.classList.toggle('active', currentQuestion.isStarred);
}

function changeView(viewType, filterType){
    const sView = document.getElementById('studyView');
    const rView = document.getElementById('reviewView');
    if(!sView || !rView) return;

    if(viewType === "review" && filterType){
        const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname + '?openReview=' + filterType;
        window.history.pushState({path:newUrl},'',newUrl);
    }

    if(viewType === "study"){
        sView.style.display = "block"; rView.style.display = "none";
        sView.classList.add('active'); rView.classList.remove('active');
    } else {
        rView.style.display = "block"; sView.style.display = "none";
        rView.classList.add('active'); sView.classList.remove('active');
        if(filterType) loadReviewList(filterType);
    }
}

function loadReviewList(filterType){
    const rList = document.getElementById('reviewList');
    const title = document.getElementById('topicTitle'); 
    
    if(!rList) return;
    rList.innerHTML = "";
    
    if (filterType === "wrong") {
        if(title) { title.textContent = "Yapamadığım Sorular"; title.style.color = "#dc3545"; }
        document.getElementById('reviewView').classList.remove('theme-star'); 
        document.getElementById('reviewView').classList.add('theme-wrong');
    } else {
        if(title) { title.textContent = "Yıldızlı Sorular"; title.style.color = "#f1c40f"; }
        document.getElementById('reviewView').classList.remove('theme-wrong'); 
        document.getElementById('reviewView').classList.add('theme-star');
    }

    let hasContent = false;
    topics.forEach((topic, index) => {
        let filtered = topic.questions.filter(q => filterType === "wrong" ? q.isWrong : q.isStarred);
        if(filtered.length > 0){
            hasContent = true;
            let group = document.createElement("div"); 
            group.className = "review-topic-group";
            group.innerHTML = `
                <div class="review-group-header">
                    <h3>${topic.name}</h3>
                    <button class="delete-topic-btn" onclick="removeTopicFromReview(${index}, '${filterType}')"><i class="fas fa-trash"></i></button>
                </div>`;
            filtered.forEach(q => {
                let item = document.createElement("div"); 
                item.className = "review-item";
                item.innerHTML = `
                    <div class="review-content">
                        <p class="review-question" style="font-weight:bold;">${q.q}</p>
                        <p class="review-answer" style="color:#666;">${q.a}</p>
                    </div>
                    <button class="delete-review-btn" onclick="removeFromReview('${q.id}', '${filterType}')"><i class="fas fa-trash"></i></button>`;
                group.appendChild(item);
            });
            rList.appendChild(group);
        }
    });
    if(!hasContent) rList.innerHTML = "<p style='text-align:center; padding:20px; color:#666;'>Bu listede henüz soru yok.</p>";
}

function toggleStatusInDB(questionId, listName, isAdding) {
    if(!currentUser) return;
    const atom = isAdding 
        ? firebase.firestore.FieldValue.arrayUnion(questionId)
        : firebase.firestore.FieldValue.arrayRemove(questionId);
    let updateData = {}; updateData[listName] = atom;
    db.collection('users').doc(currentUser.uid).update(updateData);
    
    if(isAdding) { 
        if(!userData[listName].includes(questionId)) userData[listName].push(questionId); 
    } else { 
        userData[listName] = userData[listName].filter(id => id !== questionId); 
    }
}

window.removeFromReview = function(qId, type) {
    topics.forEach(t => t.questions.forEach(q => {
        if(q.id === qId) {
            if(type==='wrong') q.isWrong = false;
            else q.isStarred = false;
        }
    }));
    toggleStatusInDB(qId, type==='wrong'?'wrongQuestions':'favorites', false);
    loadReviewList(type);
};

window.removeTopicFromReview = function(tIndex, type) {
    if(!confirm("Bu ünitedeki tüm sorular silinsin mi?")) return;
    const topic = topics[tIndex];
    const listName = type==='wrong'?'wrongQuestions':'favorites';
    
    topic.questions.forEach(q => {
        if((type==='wrong' && q.isWrong) || (type==='star' && q.isStarred)) {
            if(type==='wrong') q.isWrong = false; else q.isStarred = false;
            toggleStatusInDB(q.id, listName, false);
        }
    });
    loadReviewList(type);
};

// ============================================================
// --- BUTON VE ARAYÜZ OLAYLARI ---
// ============================================================
const markWrongBtn = document.getElementById('markWrong');
if(markWrongBtn) markWrongBtn.addEventListener("click", function(e) { 
    e.stopPropagation(); if(!currentQuestion) return; 
    currentQuestion.isWrong = !currentQuestion.isWrong; 
    this.classList.toggle('active', currentQuestion.isWrong); 
    toggleStatusInDB(currentQuestion.id, 'wrongQuestions', currentQuestion.isWrong); 
});

const markStarBtn = document.getElementById('markStar');
if(markStarBtn) markStarBtn.addEventListener("click", function(e) { 
    e.stopPropagation(); if(!currentQuestion) return; 
    currentQuestion.isStarred = !currentQuestion.isStarred; 
    this.classList.toggle('active', currentQuestion.isStarred); 
    toggleStatusInDB(currentQuestion.id, 'favorites', currentQuestion.isStarred); 
});

const prevQBtn = document.getElementById('prevQuestion');
if(prevQBtn) {
    prevQBtn.addEventListener("click", () => {
        if(currentQuestionIndex > 0) { currentQuestionIndex--; updateCardContent(); }
    });
}

const nextQBtn = document.getElementById('nextQuestion');
if(nextQBtn) {
    nextQBtn.addEventListener("click", () => {
        if(currentTopic && currentTopic.questions && currentQuestionIndex < currentTopic.questions.length - 1) {
            currentQuestionIndex++; updateCardContent();
        }
    });
}

const flashCard = document.getElementById('flashCard');
if(flashCard) flashCard.addEventListener("click", () => flashCard.classList.toggle("is-flipped"));

// Review Linkleri (Birleştirilmiş ve Düzeltilmiş Hali)
const reviewLinks = document.querySelectorAll('.review-link');
if(reviewLinks) {
    reviewLinks.forEach(link => { 
        link.addEventListener("click", function() { 
            const viewType = this.dataset.view;
            
            if(document.getElementById('displayFullName')) {
                window.location.href = "homepage.html?openReview=" + viewType;
            } else {
                changeView("review", viewType); 
                document.querySelectorAll('#topicList li').forEach(l => l.classList.remove('active'));
                document.querySelectorAll('.review-link').forEach(l => l.classList.remove('active'));
                this.classList.add('active');
            }

            // MOBİLDE MENÜ KAPATMA KONTROLÜ (Aynı click olayına bağladık)
            if (window.innerWidth <= 768) {
                const sidebar = document.querySelector('.sidebar');
                const overlay = document.querySelector('.sidebar-overlay');
                const menuToggle = document.querySelector('.menu-toggle');
                
                if (sidebar) sidebar.classList.remove('active');
                if (overlay) overlay.classList.remove('active');
                if (menuToggle) menuToggle.classList.remove('active');
            }
        }); 
    });
}

// ============================================================
// --- MENÜ VE SIDEBAR KONTROLLERİ ---
// ============================================================
const menuBtn = document.getElementById('menuToggle');
const sidebar = document.querySelector('.sidebar');

function syncMenuIcon() {
    if(!sidebar || !menuBtn) return;
    const isMobile = window.innerWidth <= 768;
    const isOpen = isMobile ? sidebar.classList.contains('active') : !sidebar.classList.contains('closed');

    if (isOpen) {
        menuBtn.classList.add('active'); 
    } else {
        menuBtn.classList.remove('active'); 
    }
}

if (menuBtn) {
    menuBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        if(sidebar) {
            if (window.innerWidth <= 768) {
                sidebar.classList.toggle('active');
                if (sidebar.classList.contains('active')) sidebar.classList.remove('closed');
            } else {
                sidebar.classList.toggle('closed');
            }
            syncMenuIcon();
        }
    });
}

document.addEventListener('click', function(e) {
    if (window.innerWidth <= 768 && sidebar && sidebar.classList.contains('active')) {
        if (!sidebar.contains(e.target) && e.target !== menuBtn && !menuBtn.contains(e.target)) {
            sidebar.classList.remove('active');
            syncMenuIcon();
        }
    }
});

window.addEventListener('load', syncMenuIcon);
window.addEventListener('resize', syncMenuIcon);

const profileBtn = document.getElementById('profileBtn');
if(profileBtn) profileBtn.addEventListener('click', () => window.location.href = "usersPage.html");

function checkUrlParams() {
    const urlParams = new URLSearchParams(window.location.search);
    if(urlParams.get('openReview')) loadReviewList(urlParams.get('openReview'));
}

window.onload = function() {
    syncMenuIcon();
    checkUrlParams();
};

// ============================================================
// --- SESLİ OKUMA FONKSİYONU ---
// ============================================================
function speakText(text) {
    if (!('speechSynthesis' in window)) {
        alert("Tarayıcınız sesli okumayı desteklemiyor.");
        return;
    }
    const savedSpeed = localStorage.getItem('ttsSpeed') || 1;
    window.speechSynthesis.cancel(); 
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'tr-TR'; 
    utterance.rate = parseFloat(savedSpeed); 
    window.speechSynthesis.speak(utterance);
}

const speakQArea = document.getElementById('speakQuestionArea');
if(speakQArea) {
    speakQArea.addEventListener('click', (e) => {
        e.stopPropagation(); 
        const text = document.getElementById('questionText').textContent;
        speakText(text);
    });
}

const speakAArea = document.getElementById('speakAnswerArea');
if(speakAArea) {
    speakAArea.addEventListener('click', (e) => {
        e.stopPropagation(); 
        const text = document.getElementById('answerText').textContent;
        speakText(text);
    });
}