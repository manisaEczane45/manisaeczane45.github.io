/**
 * Eczanesi (pharmacies/{id} dokumani) kalici olarak silinmis ama Firebase Auth
 * giris hesabi hala duran "hayalet" kullanicilari bulur ve siler.
 *
 * Admin panelindeki "Kalici Olarak Sil" butonu sadece Firestore verisini
 * (pharmacies dokumani + o eczaneye ait transactions) silebiliyor; Auth
 * hesabinin kendisini silmek icin Admin SDK gerekiyor, bu script onu yapar.
 *
 * Calistirma: cd scripts && node clean-orphaned-auth.js
 */

const fs = require("fs");
const path = require("path");
const admin = require("firebase-admin");

const SERVICE_ACCOUNT_PATH = path.join(__dirname, "serviceAccountKey.json");
const LOGIN_EMAIL_DOMAIN = "manisaeczane45.local";
const RESERVED_IDS = new Set(["admin"]);

if (!fs.existsSync(SERVICE_ACCOUNT_PATH)) {
  console.error("HATA: scripts/serviceAccountKey.json bulunamadi.");
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.cert(require(SERVICE_ACCOUNT_PATH)) });
const auth = admin.auth();
const db = admin.firestore();

async function listAllUsers() {
  const users = [];
  let pageToken;
  do {
    const result = await auth.listUsers(1000, pageToken);
    users.push(...result.users);
    pageToken = result.pageToken;
  } while (pageToken);
  return users;
}

async function main() {
  const pharmaciesSnap = await db.collection("pharmacies").get();
  const existingIds = new Set(pharmaciesSnap.docs.map((d) => d.id));

  const users = await listAllUsers();
  const orphaned = users.filter((u) => {
    if (!u.email || !u.email.endsWith(`@${LOGIN_EMAIL_DOMAIN}`)) return false;
    const id = u.email.split("@")[0];
    return !RESERVED_IDS.has(id) && !existingIds.has(id);
  });

  if (orphaned.length === 0) {
    console.log("Hayalet (sahipsiz) giris hesabi bulunamadi.");
    return;
  }

  console.log("Silinecek hayalet hesaplar:");
  orphaned.forEach((u) => console.log(" -", u.email, `(uid: ${u.uid})`));

  await auth.deleteUsers(orphaned.map((u) => u.uid));
  console.log(`\n${orphaned.length} hayalet hesap silindi.`);
}

main().catch((err) => {
  console.error("Basarisiz:", err);
  process.exit(1);
});
