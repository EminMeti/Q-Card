// ==========================================
// 🎩 Q-CARD KARŞILAMA SİHİRBAZI (Driver.js v1.x)
// ==========================================

function runOnboardingWizard(userName = "Dostum") {
    
    if (localStorage.getItem('qcard_onboarding_completed') === 'true') {
        return; 
    }

    const isTouchDevice = (('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (navigator.msMaxTouchPoints > 0));
    const isMobileLayout = window.innerWidth <= 768;

    const cardContainer = document.querySelector('.card-container');
    if (cardContainer) {
        cardContainer.style.position = 'relative'; 
        if (!document.getElementById('ghost-speak-target')) {
            const ghostTarget = document.createElement('div');
            ghostTarget.id = 'ghost-speak-target';
            ghostTarget.style.cssText = 'position: absolute; bottom: 10px; right: 25px; width: 30px; height: 25px; pointer-events: none; opacity: 0; z-index: -1;';
            cardContainer.appendChild(ghostTarget);
        }
    }

    const driverObj = window.driver.js.driver({
        showProgress: true, 
        animate: true, 
        allowClose: false, 
        overlayColor: 'rgba(0, 0, 0, 0.75)', 
        nextBtnText: 'Sıradaki ❯',
        prevBtnText: '❮ Geri',
        doneBtnText: 'Bitti 🎉',

        onHighlightStarted: (element, step) => {
            const currentIsMobile = window.innerWidth <= 768;

            if (currentIsMobile) {
                const sidebar = document.querySelector('.sidebar');
                const menuToggle = document.getElementById('menuToggle');
                
                const openMenuTitles = [
                    '1. Konular ve Dersler 📚', 
                    '6. Gözden Geçirme Modu 🎯', 
                    '7. Profil ve Ayarlar ⚙️', 
                    '8. Çıkış Yap 🚪'
                ];

                if (openMenuTitles.includes(step.popover.title)) {
                    if (sidebar) {
                        sidebar.classList.add('active');
                        sidebar.classList.remove('closed');
                        void sidebar.offsetWidth; 
                    }
                    if (menuToggle) menuToggle.classList.add('active'); 
                } else {
                    if (sidebar) {
                        sidebar.classList.remove('active');
                        sidebar.classList.add('closed');
                        void sidebar.offsetWidth; 
                    }
                    if (menuToggle) menuToggle.classList.remove('active'); 
                }
            }
        },
        
        onPopoverRendered: (popover) => {
            const footer = popover.wrapper.querySelector('.driver-popover-footer');
            if (!footer) return;

            if (!footer.querySelector('.custom-skip-btn')) {
                const skipBtn = document.createElement('button');
                skipBtn.className = 'custom-skip-btn';
                skipBtn.innerHTML = 'Atla ✖'; 
                
                skipBtn.onclick = () => {
                    localStorage.setItem('qcard_onboarding_completed', 'true');
                    
                    if (window.innerWidth <= 768) {
                        const sidebar = document.querySelector('.sidebar');
                        const menuToggle = document.getElementById('menuToggle');
                        if (sidebar) {
                            sidebar.classList.remove('active');
                            sidebar.classList.add('closed');
                        }
                        if (menuToggle) menuToggle.classList.remove('active');
                    }
                    driverObj.destroy();
                };
                
                footer.insertBefore(skipBtn, footer.firstChild);
            }

            const progress = footer.querySelector('.driver-popover-progress-text');
            const navBtns = footer.querySelector('.driver-popover-navigation-btns');
            const nextBtn = footer.querySelector('.driver-popover-next-btn');

            if (progress && navBtns && nextBtn) {
                navBtns.insertBefore(progress, nextBtn);
            }
        },
        
        onDestroyed: () => {
            localStorage.setItem('qcard_onboarding_completed', 'true');
            if (window.innerWidth <= 768) {
                const sidebar = document.querySelector('.sidebar');
                const menuToggle = document.getElementById('menuToggle');
                if (sidebar) {
                    sidebar.classList.remove('active');
                    sidebar.classList.add('closed');
                }
                if (menuToggle) menuToggle.classList.remove('active');
            }
        },

        steps: [
            {
                popover: {
                    title: `Q-Card'a Hoş Geldin, ${userName}! 🚀`,
                    description: `Sana hızlıca etrafı gezdireyim. Adımları takip edebilir veya rehberi geçmek istersen sol alttaki <b style="color:#f1c40f;">Atla</b> butonuna basabilirsin.`,
                    align: 'center'
                }
            },
            {
                element: isMobileLayout ? '#topicList' : '.sidebar', 
                popover: {
                    title: '1. Konular ve Dersler 📚',
                    description: isTouchDevice 
                        ? 'Öğrenme setlerin burada listelenir. Çalışmak istediğin konuya dokunarak kartları ekrana getirebilirsin.' 
                        : 'Tüm öğrenme setlerin burada listelenir. Çalışmak istediğin konuya tıklayarak kartları ekrana getirebilirsin.'
                }
            },
            {
                element: '#flashCard', 
                popover: {
                    title: '2. Soru Kartları 🧠',
                    description: isTouchDevice
                        ? 'Önce soruyu okursun. Cevabı görmek için karta dokunman yeterli.'
                        : 'Önce soruyu okursun. Cevabı görmek için karta tıklayabilir veya klavyendeki <b style="color:#f1c40f;">BOŞLUK (Space)</b> tuşuna basabilirsin.'
                }
            },
            {
                element: '#ghost-speak-target', 
                popover: {
                    title: '3. Dinleyerek Öğren 🎧',
                    description: isTouchDevice
                        ? 'Karttaki metni dinlemek istersen bu butona dokun. Çok hızlı okuyorsa hızı profilinden düşürebilirsin.'
                        : 'Karttaki metni sesli dinlemek istersen bu butona tıklaman yeterli. Çok hızlı okuyorsa hızı profilinden düşürebilirsin.'
                }
            },
            {
                element: '.card-controls',
                popover: {
                    title: '4. İleri ve Geri Git ⏭️',
                    description: isTouchDevice
                        ? 'Sorular arasında gezinmek için bu butonları kullanabilirsin.'
                        : 'Sorular arasında gezinmek için bu butonları veya klavyendeki <b style="color:#f1c40f;">SAĞ ve SOL OK</b> tuşlarını kullan.'
                }
            },
            {
                element: '.action-icons',
                popover: {
                    title: '5. Soruları İşaretle 📌',
                    description: isTouchDevice
                        ? 'Yanlış yaptığın veya önemli bulduğun sorulara dokun. Bunlar hesabına özel olarak kaydedilir.'
                        : 'Yanlış yaptığın sorulara (Uyarı) veya önemli bulduğun sorulara (Yıldız) tıkla. Bunlar veritabanına özel olarak kaydedilir.'
                }
            },
            {
                element: isMobileLayout ? '.sidebar .review-links' : '.review-links',
                popover: {
                    title: '6. Gözden Geçirme Modu 🎯',
                    description: 'İşaretlediğin o "Yanlış" ve "Yıldızlı" sorular burada birikir. Sınavdan hemen önce buraya bakmak hayat kurtarır!'
                }
            },
            {
                element: isMobileLayout ? '.sidebar #profileBtn' : '#profileBtn',
                popover: {
                    title: '7. Profil ve Ayarlar ⚙️',
                    description: isTouchDevice
                        ? 'Hesap bilgilerini güncellemek ve ses hızını ayarlamak için buraya dokunabilirsin.'
                        : 'Hesap bilgilerini güncellemek, ses hızını ayarlamak ve tüm <b style="color:#f1c40f;">Klavye Kısayollarına</b> göz atmak için buraya tıklayabilirsin.'
                }
            },
            {
                element: isMobileLayout ? '.sidebar #logoutBtn' : '#logoutBtn',
                popover: {
                    title: '8. Çıkış Yap 🚪',
                    description: 'Çalışmanı bitirdiğinde buradan güvenli bir şekilde çıkış yapabilirsin. Başarılar dileriz!'
                }
            }
        ]
    });

    driverObj.drive();
}