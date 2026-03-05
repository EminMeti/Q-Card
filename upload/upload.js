const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

// Firebase Admin başlat
const serviceAccount = require("./webquiz-e05cf-firebase-adminsdk-fbsvc-d2f9ca4ee9.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
console.log("🔥 Firebase Admin bağlantısı kuruldu!");

// JSON dosyasını yükleme
async function uploadUnits() {
  try {
    const dataPath = path.join(__dirname, "data/units.json");
    if (!fs.existsSync(dataPath)) {
      console.error("❌ units.json bulunamadı!");
      return;
    }

    const fileData = JSON.parse(fs.readFileSync(dataPath, "utf8"));

    for (const unit of fileData) {
      const unitDocRef = db.collection("studyUnits").doc(String(unit.id));
      await unitDocRef.set({ name: unit.name });

      const questionsCollection = unitDocRef.collection("questions");

      let batch = db.batch();
      let counter = 0;

      for (const q of unit.questions) {
        const docRef = questionsCollection.doc(String(q.id));
        batch.set(docRef, q);
        counter++;

        if (counter === 500) {
          await batch.commit();
          batch = db.batch();
          counter = 0;
        }
      }

      if (counter > 0) {
        await batch.commit();
      }

      console.log(`✔ Unit ${unit.id} başarıyla yüklendi!`);
    }

    console.log("🎉 TÜM VERİLER FIRESTORE'A AKTARILDI!");
    process.exit();
  } catch (err) {
    console.error("❌ Hata:", err);
  }
}

uploadUnits();
