/**
 * Tek seferlik script: mevcut eczanelere DOKUNMADAN yeni eczane(ler) ekler.
 *
 * seed.js'i yeniden calistirmak yerine bunu kullanin: seed.js tum eczanelerin
 * totalCari/paidCari alanlarini 0'a sifirlar (merge:true olsa bile bu alanlar
 * acikca 0 olarak yazilir), bu script ise SADECE asagidaki listedeki yeni
 * eczaneleri olusturur, var olanlara hic dokunmaz.
 *
 * Calistirma: cd scripts && node add-pharmacies.js
 */

const fs = require("fs");
const path = require("path");
const admin = require("firebase-admin");

const SERVICE_ACCOUNT_PATH = path.join(__dirname, "serviceAccountKey.json");
const LOGIN_EMAIL_DOMAIN = "manisaeczane45.local";

// Eklenecek yeni eczaneler (sirayla, mevcut en yuksek order'dan devam eder).
const NEW_PHARMACY_NAMES = [
  "Ege Sema Eczanesi",
  "Tunç Eczanesi",
  "Duru Eczanesi",
];

if (!fs.existsSync(SERVICE_ACCOUNT_PATH)) {
  console.error("HATA: scripts/serviceAccountKey.json bulunamadi.");
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.cert(require(SERVICE_ACCOUNT_PATH)) });
const auth = admin.auth();
const db = admin.firestore();

function slugify(name) {
  const map = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  const withoutSuffix = name.replace(/eczanesi/i, "").trim();
  let result = "";
  for (const ch of withoutSuffix.toLowerCase()) {
    result += map[ch] || ch;
  }
  return result.replace(/[^a-z0-9]/g, "");
}

async function main() {
  const existingSnap = await db.collection("pharmacies").get();
  let maxOrder = 0;
  const existingIds = new Set();
  existingSnap.forEach((doc) => {
    existingIds.add(doc.id);
    const order = doc.data().order || 0;
    if (order > maxOrder) maxOrder = order;
  });

  const lines = [];
  let nextOrder = maxOrder + 1;

  for (const name of NEW_PHARMACY_NAMES) {
    const id = slugify(name);

    if (existingIds.has(id)) {
      console.log(`Atlandi (zaten var): ${name} -> ${id}`);
      continue;
    }

    const password = `${id}4545`;
    const email = `${id}@${LOGIN_EMAIL_DOMAIN}`;

    await auth.createUser({ email, password, emailVerified: true });
    await auth.setCustomUserClaims((await auth.getUserByEmail(email)).uid, { admin: false });

    // Var olan dokuman YOK, bu yuzden set() guvenli (merge gerekmiyor,
    // mevcut hicbir eczaneye dokunmuyor).
    await db.collection("pharmacies").doc(id).set({
      name,
      order: nextOrder,
      totalCari: 0,
      paidCari: 0,
    });

    lines.push(`${name.padEnd(24)} | ID: ${id.padEnd(14)} | Sifre: ${password}`);
    nextOrder++;
  }

  if (lines.length === 0) {
    console.log("Eklenecek yeni eczane yok (hepsi zaten mevcut).");
    return;
  }

  console.log("Eklendi:\n" + lines.join("\n"));

  // credentials.txt'ye ekle (mevcut icerigi SILMEDEN sonuna ekler).
  const credPath = path.join(__dirname, "credentials.txt");
  fs.appendFileSync(credPath, "\n" + lines.join("\n") + "\n", "utf8");
  console.log(`\n${credPath} dosyasinin sonuna eklendi.`);
}

main().catch((err) => {
  console.error("Basarisiz:", err);
  process.exit(1);
});
