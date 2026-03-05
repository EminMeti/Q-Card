// ==========================================
// --- KLAVYE KISAYOLLARI YÖNETİMİ (hotkeys.js) ---
// ==========================================
const defaultHotkeys = {
    flip: ['Space', 'Enter', 'ArrowUp', 'ArrowDown'],
    next: ['ArrowRight', 'KeyD', 'Digit6'], 
    prev: ['ArrowLeft', 'KeyA', 'Digit4'],  
    star: ['KeyS', 'Digit1'],
    wrong: ['KeyW', 'Digit2'],
    speak: ['KeyP']
};

const actionDisplayNames = {
    flip: '<i class="fas fa-sync-alt"></i> Kartı Çevir',
    next: '<i class="fas fa-arrow-right"></i> Sonraki Soru',
    prev: '<i class="fas fa-arrow-left"></i> Önceki Soru',
    star: '<i class="fas fa-star" style="color:#f1c40f;"></i> Yıldız Ekle/Çıkar',
    wrong: '<i class="fas fa-exclamation-triangle" style="color:#e74c3c;"></i> Ünlem Ekle/Çıkar',
    speak: '<i class="fas fa-volume-up"></i> Sesli Oku'
};

function formatKeyName(code) {
    if (code === 'Space') return 'Boşluk';
    if (code === 'ArrowRight') return 'Sağ Ok';
    if (code === 'ArrowLeft') return 'Sol Ok';
    if (code === 'ArrowUp') return 'Üst Ok';
    if (code === 'ArrowDown') return 'Alt Ok';
    if (code.startsWith('Key')) return code.replace('Key', '');
    if (code.startsWith('Digit')) return code.replace('Digit', '');
    if (code.startsWith('Numpad')) return 'Num ' + code.replace('Numpad', '');
    return code;
}

let userHotkeys = JSON.parse(localStorage.getItem('userHotkeys')) || defaultHotkeys;
let currentlyListeningAction = null; 

const hotkeysModal = document.getElementById('hotkeysModal');
const openHotkeysBtn = document.getElementById('openHotkeysBtn');
const closeHotkeysBtn = document.getElementById('closeHotkeysBtn');
const hotkeysListContainer = document.getElementById('hotkeysListContainer');
const resetHotkeysBtn = document.getElementById('resetHotkeysBtn');

function renderHotkeysUI() {
    if(!hotkeysListContainer) return;
    hotkeysListContainer.innerHTML = ''; 

    for (const [actionId, keysArray] of Object.entries(userHotkeys)) {
        const keysHtml = keysArray.map(code => `
            <div class="kbd-badge">
                ${formatKeyName(code)}
                <i class="fas fa-times" onclick="removeHotkey('${actionId}', '${code}')" title="Kaldır"></i>
            </div>
        `).join('');

        const rowHtml = `
            <div class="hotkey-row">
                <div class="hotkey-action-name">${actionDisplayNames[actionId]}</div>
                <div class="hotkey-keys-area">
                    ${keysHtml}
                    <button class="add-key-btn" id="addBtn-${actionId}" onclick="startListening('${actionId}')">
                        <i class="fas fa-plus"></i> Tuş Ekle
                    </button>
                </div>
            </div>
        `;
        hotkeysListContainer.insertAdjacentHTML('beforeend', rowHtml);
    }
}

window.startListening = function(actionId) {
    document.querySelectorAll('.add-key-btn').forEach(btn => {
        btn.classList.remove('listening');
        btn.innerHTML = '<i class="fas fa-plus"></i> Tuş Ekle';
    });

    currentlyListeningAction = actionId;
    const btn = document.getElementById(`addBtn-${actionId}`);
    btn.classList.add('listening');
    btn.innerHTML = 'Tuşa Basın...';
};

window.removeHotkey = function(actionId, codeToRemove) {
    userHotkeys[actionId] = userHotkeys[actionId].filter(code => code !== codeToRemove);
    saveAndRender();
};

function checkConflict(newCode) {
    for (const [actionId, keysArray] of Object.entries(userHotkeys)) {
        if (keysArray.includes(newCode)) {
            const actionName = actionDisplayNames[actionId].replace(/(<([^>]+)>)/gi, "").trim(); 
            return actionName;
        }
    }
    return null; 
}

document.addEventListener('keydown', (e) => {
    const hotkeysModal = document.getElementById('hotkeysModal');
    
    // Modal ESC ile kapatma kontrolü
    if (e.code === 'Escape' && hotkeysModal && hotkeysModal.classList.contains('active')) {
        if (currentlyListeningAction) {
            currentlyListeningAction = null;
            renderHotkeysUI();
        } else {
            hotkeysModal.classList.remove('active');
        }
        return; 
    }

    // Modal açık değilse veya tuş atanmıyorsa normal kısayolları çalıştır
    if (!currentlyListeningAction) {
        // Input içindeyken kısayolları engelle
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

        const currentHotkeys = JSON.parse(localStorage.getItem('userHotkeys')) || defaultHotkeys;
        const code = e.code;

        if (currentHotkeys.flip.includes(code)) {
            e.preventDefault(); 
            const flashcard = document.querySelector('.flashcard');
            if(flashcard) flashcard.click();
        } 
        else if (currentHotkeys.next.includes(code)) {
            const nextBtn = document.getElementById('nextQuestion'); 
            if(nextBtn) nextBtn.click();
        } 
        else if (currentHotkeys.prev.includes(code)) {
            const prevBtn = document.getElementById('prevQuestion'); 
            if(prevBtn) prevBtn.click();
        } 
        else if (currentHotkeys.star.includes(code)) {
            const starBtn = document.querySelector('.star-btn');
            if(starBtn) starBtn.click();
        } 
        else if (currentHotkeys.wrong.includes(code)) {
            const wrongBtn = document.querySelector('.wrong-btn');
            if(wrongBtn) wrongBtn.click();
        } 
        else if (currentHotkeys.speak.includes(code)) {
            const cardElement = document.querySelector('.flashcard');
            if(cardElement && cardElement.classList.contains('is-flipped')) {
                document.getElementById('speakAnswerArea')?.click();
            } else {
                document.getElementById('speakQuestionArea')?.click();
            }
        }
        return;
    } 

    // Yeni tuş atama işlemi
    e.preventDefault(); 
    const newCode = e.code;

    const conflictAction = checkConflict(newCode);
    if (conflictAction) {
        alert(`Bu tuş (${formatKeyName(newCode)}) zaten "${conflictAction}" işlemi için atanmış! Önce oradan kaldırmalısınız.`);
    } else {
        userHotkeys[currentlyListeningAction].push(newCode);
        saveAndRender();
    }
    
    currentlyListeningAction = null;
});

function saveAndRender() {
    localStorage.setItem('userHotkeys', JSON.stringify(userHotkeys));
    renderHotkeysUI();
}

if(openHotkeysBtn) {
    openHotkeysBtn.addEventListener('click', () => {
        userHotkeys = JSON.parse(localStorage.getItem('userHotkeys')) || defaultHotkeys;
        renderHotkeysUI();
        hotkeysModal.classList.add('active');
    });
}

if(closeHotkeysBtn) {
    closeHotkeysBtn.addEventListener('click', () => {
        hotkeysModal.classList.remove('active');
        currentlyListeningAction = null; 
    });
}

if(resetHotkeysBtn) {
    resetHotkeysBtn.addEventListener('click', () => {
        if(confirm("Tüm klavye kısayolları varsayılana dönecek. Emin misiniz?")) {
            userHotkeys = JSON.parse(JSON.stringify(defaultHotkeys)); 
            saveAndRender();
        }
    });
}