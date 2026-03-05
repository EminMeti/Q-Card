// ==========================================
// ADMIN PANELİ YÖNETİMİ (admin.js)
// ==========================================

let currentTopicId = null;

// --- KONULAR (TOPICS) ---
function loadTopics() {
    db.collection("studyUnits").onSnapshot(snapshot => {
        renderTopics(snapshot);
    }, (error) => {
        console.warn("Veri çekme hatası:", error);
    });
}

function renderTopics(snapshot) {
    const list = document.getElementById("adminTopicList");
    if(!list) return;
    list.innerHTML = "";
    
    let tempDocs = [];
    snapshot.forEach(doc => tempDocs.push({id: doc.id, data: doc.data()}));
    
    tempDocs.sort((a,b) => a.data.name.localeCompare(b.data.name, undefined, {numeric: true, sensitivity: 'base'}));

    tempDocs.forEach(item => {
        let data = item.data;
        let docId = item.id;
        
        let safeName = (data.name || "").replace(/'/g, "\\'").replace(/"/g, '&quot;');

        let li = document.createElement("li");
        li.innerHTML = `
            <span>${data.name}</span>
            <div style="display:flex; gap:5px;">
                <button class="btn-icon btn-edit" onclick="openTopicEditModal('${docId}', '${safeName}', event)" title="Adı Düzenle" style="width:28px; height:28px; font-size:0.8rem;">
                    <i class="fas fa-pen"></i>
                </button>
                <button class="btn-icon btn-del" onclick="deleteTopic('${docId}', event)" title="Sil" style="width:28px; height:28px; font-size:0.8rem;">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        
        if(currentTopicId === docId) li.classList.add("active");
        
        li.onclick = () => selectTopic(docId, data.name, li);
        list.appendChild(li);
    });
}

window.addTopic = function() {
    const name = document.getElementById("newTopicName").value.trim();
    if(!name) return alert("Konu adı boş olamaz!");

    db.collection("studyUnits").add({
        name: name,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        document.getElementById("newTopicName").value = "";
    }).catch(err => alert("Hata: " + err.message));
};

window.deleteTopic = function(id, e) {
    e.stopPropagation();
    if(!confirm("DİKKAT: Konuyu silersen soruları erişilemez olur. Onaylıyor musun?")) return;
    
    db.collection("studyUnits").doc(id).delete().then(() => {
        if(currentTopicId === id) resetRightPanel();
    });
};

// --- YARDIMCI: KONUYU DÜRTME FONKSİYONU ---
function touchTopic(topicId) {
    db.collection("studyUnits").doc(topicId).update({
        lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(err => console.log("Konu güncelleme hatası (Önemsiz):", err));
}

// --- SORULAR (QUESTIONS) ---
function selectTopic(id, name, liElement) {
    currentTopicId = id;
    document.querySelectorAll("#adminTopicList li").forEach(l => l.classList.remove("active"));
    liElement.classList.add("active");

    document.getElementById("noSelectionOverlay").style.display = "none";
    document.getElementById("questionsContent").style.display = "flex";
    document.getElementById("selectedTopicTitle").textContent = name;
    
    loadQuestions(id);
}

function resetRightPanel() {
    currentTopicId = null;
    document.getElementById("noSelectionOverlay").style.display = "flex";
    document.getElementById("questionsContent").style.display = "none";
}

function loadQuestions(topicId) {
    db.collection("studyUnits").doc(topicId).collection("questions")
        .orderBy("createdAt", "asc")
        .onSnapshot(snapshot => {
            renderQuestions(snapshot);
        }, () => {
            db.collection("studyUnits").doc(topicId).collection("questions").onSnapshot(renderQuestions);
        });
}

function renderQuestions(snapshot) {
    const list = document.getElementById("adminQuestionList");
    if(!list) return;
    list.innerHTML = "";

    if(snapshot.empty) {
        list.innerHTML = "<p style='text-align:center; color:#999; margin-top:20px;'>Bu konuda soru yok.</p>";
        return;
    }

    snapshot.forEach(doc => {
        let q = doc.data();
        let safeQ = (q.q || "").replace(/'/g, "\\'").replace(/"/g, '&quot;');
        let safeA = (q.a || "").replace(/'/g, "\\'").replace(/"/g, '&quot;');

        let card = document.createElement("div");
        card.className = "question-card";
        card.innerHTML = `
            <div class="q-content">
                <div class="q-text">${q.q}</div>
                <div class="a-text"><i class="fas fa-check-circle"></i> ${q.a}</div>
            </div>
            <div style="display:flex;">
                <button class="btn-icon btn-edit" onclick="openEditModal('${doc.id}', '${safeQ}', '${safeA}')"><i class="fas fa-pen"></i></button>
                <button class="btn-icon btn-del" onclick="deleteQuestion('${doc.id}')"><i class="fas fa-trash"></i></button>
            </div>
        `;
        list.appendChild(card);
    });
}

window.addQuestion = function() {
    if(!currentTopicId) return;
    const qInp = document.getElementById("newQuestionText");
    const aInp = document.getElementById("newAnswerText");
    
    if(!qInp.value.trim() || !aInp.value.trim()) return alert("Eksik bilgi!");

    db.collection("studyUnits").doc(currentTopicId).collection("questions").add({
        q: qInp.value.trim(),
        a: aInp.value.trim(),
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        touchTopic(currentTopicId); 
        qInp.value = ""; aInp.value = ""; qInp.focus();
    }).catch(err => alert("Hata: " + err.message));
};

window.deleteQuestion = function(qId) {
    if(!confirm("Soru silinsin mi?")) return;
    
    db.collection("studyUnits").doc(currentTopicId).collection("questions").doc(qId).delete()
        .then(() => touchTopic(currentTopicId))
        .catch(err => alert("Hata: " + err.message));
};

window.saveEditedQuestion = function() {
    const id = document.getElementById('editQId').value;
    const newQ = document.getElementById('editQText').value.trim();
    const newA = document.getElementById('editAText').value.trim();

    if(!newQ || !newA) return alert("Boş olamaz");

    db.collection("studyUnits").doc(currentTopicId).collection("questions").doc(id).update({
        q: newQ,
        a: newA
    }).then(() => {
        touchTopic(currentTopicId);
        closeEditModal();
    }).catch(err => alert("Hata: " + err.message));
};

// --- MODAL FONKSİYONLARI ---
window.openEditModal = function(id, q, a) {
    document.getElementById('editQId').value = id;
    document.getElementById('editQText').value = q;
    document.getElementById('editAText').value = a;
    document.getElementById('editModal').classList.add('active');
};
window.closeEditModal = function() {
    document.getElementById('editModal').classList.remove('active');
};

window.openTopicEditModal = function(id, currentName, e) {
    if(e) e.stopPropagation(); 
    document.getElementById('editTopicId').value = id;
    document.getElementById('editTopicName').value = currentName;
    document.getElementById('editTopicModal').classList.add('active');
    document.getElementById('editTopicName').focus();
};

window.closeTopicEditModal = function() {
    document.getElementById('editTopicModal').classList.remove('active');
};

window.saveEditedTopic = function() {
    const id = document.getElementById('editTopicId').value;
    const newName = document.getElementById('editTopicName').value.trim();

    if(!newName) return alert("Konu adı boş olamaz!");

    db.collection("studyUnits").doc(id).update({
        name: newName
    }).then(() => {
        closeTopicEditModal();
        if(currentTopicId === id) {
            document.getElementById('selectedTopicTitle').textContent = newName;
        }
    }).catch(err => alert("Hata: " + err.message));
};

// --- JSON TOPLU YÜKLEME ---
window.openJsonModal = function() {
    if(!currentTopicId) return alert("Lütfen önce bir konu seçin!");
    document.getElementById('jsonModal').classList.add('active');
    document.getElementById('jsonInput').value = ""; 
    document.getElementById('jsonInput').focus();
};

window.closeJsonModal = function() {
    document.getElementById('jsonModal').classList.remove('active');
};

window.uploadJsonData = function() {
    const rawData = document.getElementById('jsonInput').value.trim();
    if(!rawData) return alert("Lütfen veri yapıştırın.");

    let questionsArray;
    try {
        questionsArray = JSON.parse(rawData);
    } catch (e) {
        return alert("HATA: JSON formatı bozuk!\n\nLütfen en başta ve en sonda köşeli parantez [] olduğundan ve tırnak işaretlerinin düzgün olduğundan emin olun.");
    }

    if (!Array.isArray(questionsArray)) return alert("HATA: Veri bir dizi (Array) olmalı.");
    if (questionsArray.length === 0) return alert("Liste boş.");
    
    for (let i = 0; i < questionsArray.length; i++) {
        if (!questionsArray[i].q || !questionsArray[i].a) {
            return alert(`HATA: ${i + 1}. soruda 'q' veya 'a' alanı eksik.`);
        }
    }

    if(!confirm(`${questionsArray.length} adet soru eklenecek. Onaylıyor musunuz?`)) return;

    const batch = db.batch();
    const collectionRef = db.collection("studyUnits").doc(currentTopicId).collection("questions");

    questionsArray.forEach(item => {
        const newDocRef = collectionRef.doc(); 
        batch.set(newDocRef, {
            q: String(item.q).trim(),
            a: String(item.a).trim(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    });

    batch.commit().then(() => {
        touchTopic(currentTopicId);
        alert("Başarılı! Tüm sorular eklendi.");
        closeJsonModal();
    }).catch(err => alert("Hata: " + err.message));
};

// --- MOBİL MENÜ KONTROLLERİ ---
const menuBtn = document.getElementById('adminMenuToggle');
const sidebarPanel = document.querySelector('.sidebar-panel');
const overlay = document.getElementById('sidebarOverlay');

if(menuBtn) {
    menuBtn.addEventListener('click', () => {
        sidebarPanel.classList.toggle('active');
        overlay.classList.toggle('active');
    });
}

if(overlay) {
    overlay.addEventListener('click', () => {
        sidebarPanel.classList.remove('active');
        overlay.classList.remove('active');
    });
}

const adminTopicList = document.getElementById('adminTopicList');
if(adminTopicList) {
    adminTopicList.addEventListener('click', (e) => {
        if(window.innerWidth <= 768 && (e.target.tagName === 'LI' || e.target.closest('li'))) {
            sidebarPanel.classList.remove('active');
            overlay.classList.remove('active');
        }
    });
}