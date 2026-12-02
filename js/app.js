import { firebaseConfig, LOGIN_EMAIL_DOMAIN } from "./firebase-config.js?v=40";
import { initializeApp, deleteApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, createUserWithEmailAndPassword,
  updatePassword, reauthenticateWithCredential, EmailAuthProvider
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, collection, doc, onSnapshot, query, orderBy, where,
  runTransaction, addDoc, serverTimestamp, getDocs, writeBatch, increment, updateDoc, setDoc, deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const loginScreen = document.getElementById("login-screen");
const appScreen = document.getElementById("app-screen");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const currentUserLabel = document.getElementById("current-user-label");
const logoutBtn = document.getElementById("logout-btn");
const changePasswordBtn = document.getElementById("change-password-btn");
const changePasswordPanel = document.getElementById("change-password-panel");
const currentPasswordInput = document.getElementById("current-password-input");
const newPasswordInput = document.getElementById("new-password-input");
const confirmPasswordInput = document.getElementById("confirm-password-input");
const savePasswordBtn = document.getElementById("save-password-btn");
const cancelPasswordBtn = document.getElementById("cancel-password-btn");
const changePasswordError = document.getElementById("change-password-error");
const changePasswordSuccess = document.getElementById("change-password-success");
const netRankingListEl = document.getElementById("net-ranking-list");
const paidRankingListEl = document.getElementById("paid-ranking-list");
const totalRankingListEl = document.getElementById("total-ranking-list");
const monthlyEarnedListEl = document.getElementById("monthly-earned-list");
const netSumValueEl = document.getElementById("net-sum-value");
const paidSumValueEl = document.getElementById("paid-sum-value");
const totalSumValueEl = document.getElementById("total-sum-value");
const supportFundBalanceEl = document.getElementById("support-fund-balance");
const supportFundMonthCollectedEl = document.getElementById("support-fund-month-collected");
const supportPayoutRankingListEl = document.getElementById("support-payout-ranking-list");
const adminCardsEl = document.getElementById("admin-cards");
const adminError = document.getElementById("admin-error");
const txLogEl = document.getElementById("transaction-log");
const txSearchInput = document.getElementById("tx-search-input");
const clearLogBtn = document.getElementById("clear-log-btn");
const resetDataBtn = document.getElementById("reset-data-btn");
const adminCardTemplate = document.getElementById("admin-card-template");
const newPharmacyNameInput = document.getElementById("new-pharmacy-name");
const addPharmacyBtn = document.getElementById("add-pharmacy-btn");
const addPharmacyError = document.getElementById("add-pharmacy-error");

const distDrugNameInput = document.getElementById("dist-drug-name");
const distTotalUnitsInput = document.getElementById("dist-total-units");
const distTotalAmountInput = document.getElementById("dist-total-amount");
const distRowsEl = document.getElementById("dist-rows");
const distAddRowBtn = document.getElementById("dist-add-row-btn");
const distSubmitBtn = document.getElementById("dist-submit-btn");
const distError = document.getElementById("dist-error");
const distRowTemplate = document.getElementById("dist-row-template");

const budgetTotalAmountInput = document.getElementById("budget-total-amount");
const budgetRowsEl = document.getElementById("budget-rows");
const budgetAddRowBtn = document.getElementById("budget-add-row-btn");
const budgetResetBtn = document.getElementById("budget-reset-btn");
const budgetRowTemplate = document.getElementById("budget-row-template");

const receivableRankingListEl = document.getElementById("receivable-ranking-list");
const totalReceivableValueEl = document.getElementById("total-receivable-value");
const totalReceivableValueDashboardEl = document.getElementById("total-receivable-value-dashboard");
const receivableAdminCardsEl = document.getElementById("receivable-admin-cards");
const receivableAdminCardTemplate = document.getElementById("receivable-admin-card-template");
const receivableCompanyNameInput = document.getElementById("receivable-company-name");
const receivableContactNameInput = document.getElementById("receivable-contact-name");
const receivableInitialAmountInput = document.getElementById("receivable-initial-amount");
const receivableAddBtn = document.getElementById("receivable-add-btn");
const receivableFormError = document.getElementById("receivable-form-error");

const supportMonthInput = document.getElementById("support-month-input");
const supportMonthCollectedAdminEl = document.getElementById("support-month-collected-admin");
const supportCollectAllBtn = document.getElementById("support-collect-all-btn");
const supportDueListEl = document.getElementById("support-due-list");
const supportError = document.getElementById("support-error");
const supportFundBalanceAdminEl = document.getElementById("support-fund-balance-admin");
const supportPayoutPharmacySelect = document.getElementById("support-payout-pharmacy-select");
const supportPayoutAmountInput = document.getElementById("support-payout-amount");
const supportPayoutNoteInput = document.getElementById("support-payout-note");
const supportPayoutBtn = document.getElementById("support-payout-btn");
const supportPayoutError = document.getElementById("support-payout-error");
const supportSpendListEl = document.getElementById("support-spend-list");
const supportSpendError = document.getElementById("support-spend-error");
const supportSpendCardTemplate = document.getElementById("support-spend-card-template");

const trashListEl = document.getElementById("trash-list");

const tabButtons = document.querySelectorAll(".tab-btn");
const adminTabBtn = document.getElementById("admin-tab-btn");
const tabPanels = {
  pharmacies: document.getElementById("tab-panel-pharmacies"),
  receivables: document.getElementById("tab-panel-receivables"),
  admin: document.getElementById("tab-panel-admin"),
  log: document.getElementById("tab-panel-log"),
};

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.classList.contains("hidden")) return;
    activateTab(btn.dataset.tab);
  });
});

function activateTab(tabKey) {
  tabButtons.forEach((b) => b.classList.toggle("active", b.dataset.tab === tabKey));
  Object.entries(tabPanels).forEach(([key, panel]) => {
    panel.classList.toggle("hidden", key !== tabKey);
  });
}

const adminSubtabButtons = document.querySelectorAll(".subtab-btn");
const adminSubpanels = {
  pharmacies: document.getElementById("admin-subpanel-pharmacies"),
  drugs: document.getElementById("admin-subpanel-drugs"),
  receivables: document.getElementById("admin-subpanel-receivables"),
  support: document.getElementById("admin-subpanel-support"),
  trash: document.getElementById("admin-subpanel-trash"),
};

adminSubtabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    adminSubtabButtons.forEach((b) => b.classList.toggle("active", b === btn));
    Object.entries(adminSubpanels).forEach(([key, panel]) => {
      panel.classList.toggle("hidden", key !== btn.dataset.subtab);
    });
  });
});

const pharmaciesCache = new Map();
const receivablesCache = new Map();
let isAdmin = false;
let unsubPharmacies = null;
let unsubTransactions = null;
let unsubReceivables = null;
let unsubDeletedTx = null;
let deletedTxDocs = [];

let distRows = [];
let distRowRefs = [];

let budgetRows = [];
let budgetRowRefs = [];

const currency = (n) =>
  (n || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " TL";

const currencyInt = (n) => Math.round(n || 0).toLocaleString("tr-TR") + " TL";

const dateFmt = (ts) => {
  if (!ts || !ts.toDate) return "";
  return ts.toDate().toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });
};

function buildPaymentNote(pharmacyName, amount, info) {
  if (info) {
    return amount > 0
      ? `${pharmacyName} için ${info} ${currency(amount)} yemek kesildi`
      : `${pharmacyName} için ${info} ${currency(Math.abs(amount))} yemek eklendi (düzeltme)`;
  }
  return amount > 0
    ? `${pharmacyName}: ${currency(amount)} yemek kesildi`
    : `${pharmacyName}: ${currency(Math.abs(amount))} yemek eklendi (düzeltme)`;
}

function buildTotalUpdateNote(pharmacyName, newTotal) {
  return `${pharmacyName}: Toplam cari ${currency(newTotal)} olarak güncellendi`;
}

function buildDistributionNote(pharmacyName, drugName, unitsTaken, totalUnits, amount) {
  return `${pharmacyName}: ${drugName} (${unitsTaken}/${totalUnits} adet) karşılığı ${currency(amount)} yemek cari eklendi`;
}

function receivableLabel(companyName, contactName) {
  return contactName ? `${companyName} (${contactName})` : companyName;
}

function buildReceivableCreateNote(label, amount) {
  return `${label}: ${currency(amount)} borç ile yeni alacaklı olarak eklendi`;
}

function buildReceivableAddNote(label, amount, newBalance) {
  return `${label}: ${currency(amount)} borç eklendi (kalan borç: ${currency(newBalance)})`;
}

function buildReceivableCollectNote(label, amount, newBalance) {
  return `${label}: ${currency(amount)} tahsil edildi (kalan borç: ${currency(newBalance)})`;
}

function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabelTr(monthKey) {
  const [year, month] = (monthKey || "").split("-");
  const idx = parseInt(month, 10) - 1;
  if (!year || Number.isNaN(idx) || !TR_MONTHS[idx]) return monthKey || "";
  return `${TR_MONTHS[idx]} ${year}`;
}

function buildSupportCollectNote(pharmacyName, monthKey) {
  return `${pharmacyName}: destek ekibi ortak bütçesi için ${monthLabelTr(monthKey)} payı ${currency(SUPPORT_MONTHLY_AMOUNT)} tahsil edildi`;
}

function buildSupportPayoutNote(pharmacyName, amount, note) {
  const base = `Destek ekibi ortak bütçesinden ${pharmacyName} eczanesine ${currency(amount)} ayrıldı`;
  return note ? `${base} (${note})` : base;
}

function buildSupportSpendNote(pharmacyName, amount, info) {
  if (info) {
    return `${pharmacyName} eczanesinin destek payından ${info} ${currency(amount)} ödendi`;
  }
  return `${pharmacyName} eczanesinin destek payından ${currency(amount)} ödendi/kullanıldı olarak işaretlendi`;
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.textContent = "";
  const id = document.getElementById("login-id").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value;
  if (!id || !password) return;
  const email = `${id}@${LOGIN_EMAIL_DOMAIN}`;
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    loginError.textContent = "Giriş başarısız. ID veya şifre hatalı.";
  }
});

logoutBtn.addEventListener("click", () => signOut(auth));

function resetChangePasswordForm() {
  currentPasswordInput.value = "";
  newPasswordInput.value = "";
  confirmPasswordInput.value = "";
  changePasswordError.textContent = "";
  changePasswordSuccess.classList.add("hidden");
}

changePasswordBtn.addEventListener("click", () => {
  changePasswordPanel.classList.toggle("hidden");
  if (!changePasswordPanel.classList.contains("hidden")) resetChangePasswordForm();
});

cancelPasswordBtn.addEventListener("click", () => {
  changePasswordPanel.classList.add("hidden");
  resetChangePasswordForm();
});

savePasswordBtn.addEventListener("click", async () => {
  changePasswordError.textContent = "";
  changePasswordSuccess.classList.add("hidden");

  const currentPassword = currentPasswordInput.value;
  const newPassword = newPasswordInput.value;
  const confirmPassword = confirmPasswordInput.value;

  if (!currentPassword || !newPassword || !confirmPassword) {
    changePasswordError.textContent = "Tüm alanları doldurun.";
    return;
  }
  if (newPassword.length < 6) {
    changePasswordError.textContent = "Yeni şifre en az 6 karakter olmalı.";
    return;
  }
  if (newPassword !== confirmPassword) {
    changePasswordError.textContent = "Yeni şifreler eşleşmiyor.";
    return;
  }

  savePasswordBtn.disabled = true;
  try {
    const user = auth.currentUser;
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
    currentPasswordInput.value = "";
    newPasswordInput.value = "";
    confirmPasswordInput.value = "";
    changePasswordSuccess.classList.remove("hidden");
  } catch (err) {
    if (err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
      changePasswordError.textContent = "Mevcut şifre yanlış.";
    } else if (err.code === "auth/weak-password") {
      changePasswordError.textContent = "Yeni şifre çok zayıf.";
    } else if (err.code === "auth/too-many-requests") {
      changePasswordError.textContent = "Çok fazla deneme yapıldı, biraz sonra tekrar deneyin.";
    } else {
      changePasswordError.textContent = "Şifre değiştirilemedi.";
    }
    console.error(err);
  } finally {
    savePasswordBtn.disabled = false;
  }
});

onAuthStateChanged(auth, async (user) => {
  if (unsubPharmacies) { unsubPharmacies(); unsubPharmacies = null; }
  if (unsubTransactions) { unsubTransactions(); unsubTransactions = null; }
  if (unsubReceivables) { unsubReceivables(); unsubReceivables = null; }
  if (unsubDeletedTx) { unsubDeletedTx(); unsubDeletedTx = null; }
  pharmaciesCache.clear();
  receivablesCache.clear();
  allTxDocs = [];
  deletedTxDocs = [];
  txSearchInput.value = "";

  if (!user) {
    isAdmin = false;
    loginScreen.classList.remove("hidden");
    appScreen.classList.add("hidden");
    loginForm.reset();
    changePasswordPanel.classList.add("hidden");
    resetChangePasswordForm();
    return;
  }

  const tokenResult = await user.getIdTokenResult();
  isAdmin = tokenResult.claims.admin === true;

  loginScreen.classList.add("hidden");
  appScreen.classList.remove("hidden");
  currentUserLabel.textContent = user.email.split("@")[0];
  adminTabBtn.classList.toggle("hidden", !isAdmin);
  clearLogBtn.classList.toggle("hidden", !isAdmin);
  changePasswordBtn.classList.toggle("hidden", isAdmin);
  activateTab("pharmacies");

  subscribePharmacies();
  subscribeTransactions();
  subscribeReceivables();
  if (isAdmin) subscribeDeletedTransactions();
});

function subscribePharmacies() {
  const q = query(collection(db, "pharmacies"), orderBy("order"));
  unsubPharmacies = onSnapshot(q, (snapshot) => {
    pharmaciesCache.clear();
    snapshot.forEach((docSnap) => pharmaciesCache.set(docSnap.id, docSnap.data()));
    renderPharmacyRankings();
    renderSupportFund();
    if (isAdmin) {
      renderAdminList();
      renderDistRows();
      renderSupportPayoutSelect();
    }
  }, (err) => {
    [netRankingListEl, paidRankingListEl, totalRankingListEl].forEach((el) => {
      el.innerHTML = `<li class="error-text">Veriler yüklenemedi.</li>`;
    });
    if (isAdmin) {
      adminCardsEl.innerHTML = `<p class="error-text">Veriler yüklenemedi.</p>`;
    }
    console.error(err);
  });
}

function subscribeReceivables() {
  const q = collection(db, "receivables");
  unsubReceivables = onSnapshot(q, (snapshot) => {
    receivablesCache.clear();
    snapshot.forEach((docSnap) => receivablesCache.set(docSnap.id, docSnap.data()));
    renderReceivableRankings();
    if (isAdmin) renderReceivableAdminList();
  }, (err) => {
    receivableRankingListEl.innerHTML = `<li class="error-text">Veriler yüklenemedi.</li>`;
    if (isAdmin) {
      receivableAdminCardsEl.innerHTML = `<p class="error-text">Veriler yüklenemedi.</p>`;
    }
    console.error(err);
  });
}

const EDITABLE_KINDS = ["payment", "distribution", "total_update"];
const DELETABLE_KINDS = [
  "payment", "distribution", "receivable_create", "receivable_add", "receivable_collect", "receivable_delete",
  "support_collect", "support_payout", "support_spend"
];

const SUPPORT_MONTHLY_AMOUNT = 1000;

let allTxDocs = [];

function subscribeTransactions() {
  const q = query(collection(db, "transactions"), orderBy("createdAt", "desc"));
  unsubTransactions = onSnapshot(q, (snapshot) => {
    allTxDocs = snapshot.docs.map((d) => ({ id: d.id, data: d.data() }));
    refreshTxView();
    renderMonthlyEarned();
    renderSupportFund();
  }, (err) => {
    txLogEl.innerHTML = `<li class="error-text">İşlem geçmişi yüklenemedi.</li>`;
    console.error(err);
  });
}

function renderTxList(docs) {
  if (docs.length === 0) {
    txLogEl.innerHTML = `<li class="muted">Henüz işlem yok.</li>`;
    return;
  }
  txLogEl.innerHTML = "";
  docs.forEach(({ id, data }) => {
    txLogEl.appendChild(buildTxListItem(id, data));
  });
}

const TX_RECENT_LIMIT = 100;
const TX_SEARCH_RESULT_LIMIT = 200;

function refreshTxView() {
  const term = txSearchInput.value.trim().toLocaleLowerCase("tr");

  if (!term) {
    renderTxList(allTxDocs.slice(0, TX_RECENT_LIMIT));
    return;
  }

  const matches = allTxDocs.filter(({ data }) =>
    (data.note || "").toLocaleLowerCase("tr").includes(term)
  );

  if (matches.length === 0) {
    txLogEl.innerHTML = `<li class="muted">Sonuç bulunamadı.</li>`;
    return;
  }

  renderTxList(matches.slice(0, TX_SEARCH_RESULT_LIMIT));
  if (matches.length > TX_SEARCH_RESULT_LIMIT) {
    const info = document.createElement("li");
    info.className = "muted";
    info.textContent = `${matches.length} sonuçtan ilk ${TX_SEARCH_RESULT_LIMIT} tanesi gösteriliyor, aramanızı daraltın.`;
    txLogEl.appendChild(info);
  }
}

txSearchInput.addEventListener("input", refreshTxView);

const TR_MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

function renderMonthlyEarned() {
  const sums = new Map();
  for (const { data } of allTxDocs) {
    if (data.kind !== "distribution" || !data.createdAt?.toDate) continue;
    const d = data.createdAt.toDate();
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    sums.set(key, (sums.get(key) || 0) + (data.amount || 0));
  }

  if (sums.size === 0) {
    monthlyEarnedListEl.innerHTML = `<li class="muted">Henüz veri yok.</li>`;
    return;
  }

  monthlyEarnedListEl.innerHTML = "";
  [...sums.keys()].sort().forEach((key) => {
    const [year, month] = key.split("-");
    const label = `${TR_MONTHS[parseInt(month, 10) - 1]} '${year.slice(2)}`;
    const value = sums.get(key);

    const li = document.createElement("li");
    li.className = "rank-row";

    const left = document.createElement("span");
    left.className = "rank-left";
    const nameSpan = document.createElement("span");
    nameSpan.className = "rank-name";
    nameSpan.textContent = label;
    left.appendChild(nameSpan);

    const valueSpan = document.createElement("span");
    valueSpan.className = "balance-pill balance-positive";
    valueSpan.textContent = currencyInt(value);

    li.appendChild(left);
    li.appendChild(valueSpan);
    monthlyEarnedListEl.appendChild(li);
  });
}

function buildTxListItem(txId, tx) {
  const li = document.createElement("li");
  li.className = "tx-item";

  const row = document.createElement("div");
  row.className = "tx-row";

  const noteSpan = document.createElement("span");
  noteSpan.className = "tx-note";
  noteSpan.textContent = tx.note || "";
  if (tx.edited) {
    const badge = document.createElement("span");
    badge.className = "tx-edited-badge muted";
    badge.textContent = " (düzenlendi)";
    noteSpan.appendChild(badge);
  }
  row.appendChild(noteSpan);

  const rightGroup = document.createElement("div");
  rightGroup.className = "tx-right";
  row.appendChild(rightGroup);

  const dateSpan = document.createElement("span");
  dateSpan.className = "tx-date";
  dateSpan.textContent = dateFmt(tx.createdAt);
  rightGroup.appendChild(dateSpan);

  const canEdit = isAdmin && tx.pharmacyId && EDITABLE_KINDS.includes(tx.kind);
  const canDelete = isAdmin && DELETABLE_KINDS.includes(tx.kind);
  let editForm = null;

  if (canEdit) {
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-secondary tx-edit-btn";
    editBtn.textContent = "Düzenle";
    rightGroup.appendChild(editBtn);

    editForm = buildTxEditForm(txId, tx, () => editForm.classList.add("hidden"));
    editForm.classList.add("hidden");

    editBtn.addEventListener("click", () => {
      editForm.classList.toggle("hidden");
    });
  }

  if (canDelete) {
    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-danger tx-delete-btn";
    deleteBtn.textContent = "Sil";
    deleteBtn.addEventListener("click", async () => {
      const confirmed = confirm("Bu işlem kaydı kalıcı olarak silinecek. Emin misiniz?");
      if (!confirmed) return;
      deleteBtn.disabled = true;
      try {
        await deleteTransaction(txId, tx);
      } catch (err) {
        adminError.textContent = "İşlem silinemedi.";
        console.error(err);
      } finally {
        deleteBtn.disabled = false;
      }
    });
    rightGroup.appendChild(deleteBtn);
  }

  li.appendChild(row);
  if (editForm) li.appendChild(editForm);

  return li;
}

async function deleteTransaction(txId, tx) {
  const batch = writeBatch(db);

  if (tx.kind === "payment" && tx.pharmacyId) {
    batch.update(doc(db, "pharmacies", tx.pharmacyId), { paidCari: increment(-(tx.amount || 0)) });
  } else if (tx.kind === "support_collect" && tx.pharmacyId) {
    batch.update(doc(db, "pharmacies", tx.pharmacyId), { paidCari: increment(-(tx.amount || 0)) });
  } else if (tx.kind === "distribution" && tx.pharmacyId) {
    batch.update(doc(db, "pharmacies", tx.pharmacyId), { totalCari: increment(-(tx.amount || 0)) });
  } else if (
    (tx.kind === "receivable_add" || tx.kind === "receivable_collect") &&
    tx.receivableId && receivablesCache.has(tx.receivableId)
  ) {
    batch.update(doc(db, "receivables", tx.receivableId), { amount: increment(-(tx.amount || 0)) });
  }

  batch.set(doc(collection(db, "deleted_transactions")), {
    ...tx,
    originalId: txId,
    deletedAt: serverTimestamp(),
    deletedBy: auth.currentUser?.email || null,
  });
  batch.delete(doc(db, "transactions", txId));
  await batch.commit();
}

const TRASH_RETENTION_DAYS = 90;

function subscribeDeletedTransactions() {
  const cutoff = new Date(Date.now() - TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const q = query(
    collection(db, "deleted_transactions"),
    where("deletedAt", ">=", cutoff),
    orderBy("deletedAt", "desc")
  );
  unsubDeletedTx = onSnapshot(q, (snapshot) => {
    deletedTxDocs = snapshot.docs.map((d) => ({ id: d.id, data: d.data() }));
    renderTrashList();
  }, (err) => {
    if (trashListEl) trashListEl.innerHTML = `<li class="error-text">Silinenler yüklenemedi.</li>`;
    console.error(err);
  });
}

function renderTrashList() {
  if (!trashListEl) return;
  if (deletedTxDocs.length === 0) {
    trashListEl.innerHTML = `<li class="muted">Son ${TRASH_RETENTION_DAYS} günde silinen işlem yok.</li>`;
    return;
  }
  trashListEl.innerHTML = "";
  deletedTxDocs.forEach(({ data }) => {
    const li = document.createElement("li");
    li.className = "tx-item";

    const row = document.createElement("div");
    row.className = "tx-row";

    const noteSpan = document.createElement("span");
    noteSpan.className = "tx-note";
    noteSpan.textContent = data.note || "";
    const badge = document.createElement("span");
    badge.className = "tx-edited-badge muted";
    badge.textContent = ` (silen: ${data.deletedBy ? data.deletedBy.split("@")[0] : "bilinmiyor"})`;
    noteSpan.appendChild(badge);
    row.appendChild(noteSpan);

    const rightGroup = document.createElement("div");
    rightGroup.className = "tx-right";
    const dateSpan = document.createElement("span");
    dateSpan.className = "tx-date";
    dateSpan.textContent = dateFmt(data.deletedAt);
    rightGroup.appendChild(dateSpan);
    row.appendChild(rightGroup);

    li.appendChild(row);
    trashListEl.appendChild(li);
  });
}

function buildTxEditForm(txId, tx, closeForm) {
  const form = document.createElement("div");
  form.className = "tx-edit-form";

  const amountLabel = tx.kind === "total_update" ? "Yeni Toplam Cari (TL)" : "Tutar (TL)";
  const amountInput = document.createElement("input");
  amountInput.type = "number";
  amountInput.step = "0.01";
  amountInput.value = tx.amount ?? 0;
  amountInput.placeholder = amountLabel;

  const amountGroup = document.createElement("div");
  amountGroup.className = "field-group";
  const amountLbl = document.createElement("label");
  amountLbl.textContent = amountLabel;
  amountGroup.appendChild(amountLbl);
  amountGroup.appendChild(amountInput);
  form.appendChild(amountGroup);

  let infoInput = null;
  if (tx.kind === "payment") {
    const infoGroup = document.createElement("div");
    infoGroup.className = "field-group";
    const infoLbl = document.createElement("label");
    infoLbl.textContent = "Bilgi";
    infoInput = document.createElement("input");
    infoInput.type = "text";
    infoInput.value = tx.info || "";
    infoGroup.appendChild(infoLbl);
    infoGroup.appendChild(infoInput);
    form.appendChild(infoGroup);
  }

  const actions = document.createElement("div");
  actions.className = "dist-actions";

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "btn btn-primary";
  saveBtn.textContent = "Kaydet";
  saveBtn.addEventListener("click", async () => {
    const newAmount = parseFloat(amountInput.value);
    if (!Number.isFinite(newAmount)) return;
    saveBtn.disabled = true;
    try {
      await editTransaction(txId, tx, newAmount, infoInput ? infoInput.value.trim() : undefined);
      closeForm();
    } catch (err) {
      adminError.textContent = "İşlem düzenlenemedi.";
      console.error(err);
    } finally {
      saveBtn.disabled = false;
    }
  });

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "btn btn-secondary";
  cancelBtn.textContent = "İptal";
  cancelBtn.addEventListener("click", closeForm);

  actions.appendChild(saveBtn);
  actions.appendChild(cancelBtn);
  form.appendChild(actions);

  return form;
}

async function editTransaction(txId, tx, newAmount, newInfo) {
  const pharmacyRef = doc(db, "pharmacies", tx.pharmacyId);
  const txRef = doc(db, "transactions", txId);
  const oldAmount = tx.amount || 0;
  const batch = writeBatch(db);

  if (tx.kind === "total_update") {
    batch.update(pharmacyRef, { totalCari: newAmount });
    batch.update(txRef, {
      amount: newAmount,
      note: buildTotalUpdateNote(tx.pharmacyName, newAmount),
      edited: true,
      editedAt: serverTimestamp()
    });
  } else if (tx.kind === "payment") {
    const diff = newAmount - oldAmount;
    batch.update(pharmacyRef, { paidCari: increment(diff) });
    batch.update(txRef, {
      amount: newAmount,
      info: newInfo || null,
      note: buildPaymentNote(tx.pharmacyName, newAmount, newInfo),
      edited: true,
      editedAt: serverTimestamp()
    });
  } else if (tx.kind === "distribution") {
    const diff = newAmount - oldAmount;
    batch.update(pharmacyRef, { totalCari: increment(diff) });
    batch.update(txRef, {
      amount: newAmount,
      note: buildDistributionNote(tx.pharmacyName, tx.drugName, tx.unitsTaken, tx.totalUnits, newAmount),
      edited: true,
      editedAt: serverTimestamp()
    });
  } else {
    return;
  }

  await batch.commit();
}

function netCariOf(data) {
  return (data.totalCari || 0) - (data.paidCari || 0);
}

const RANK_MEDALS = ["🥇", "🥈", "🥉"];

function renderRankingList(container, sortedValues) {
  if (sortedValues.length === 0) {
    container.innerHTML = `<li class="muted">Veri yok.</li>`;
    return;
  }
  container.innerHTML = "";
  sortedValues.forEach(({ name, value }, idx) => {
    const li = document.createElement("li");
    li.className = "rank-row";

    const left = document.createElement("span");
    left.className = "rank-left";
    const rankMark = document.createElement("span");
    rankMark.className = RANK_MEDALS[idx] ? "rank-medal" : "rank-number";
    rankMark.textContent = RANK_MEDALS[idx] || `${idx + 1}.`;
    const nameSpan = document.createElement("span");
    nameSpan.className = "rank-name";
    nameSpan.textContent = name;
    left.appendChild(rankMark);
    left.appendChild(nameSpan);

    const valueSpan = document.createElement("span");
    valueSpan.className = "balance-pill " + (value >= 0 ? "balance-positive" : "balance-negative");
    valueSpan.textContent = currencyInt(value);

    li.appendChild(left);
    li.appendChild(valueSpan);
    container.appendChild(li);
  });
}

function shortPharmacyName(name) {
  return (name || "").replace(/\s*eczanesi\s*$/i, "");
}

function isPharmacyActive(data) {
  return data.active !== false;
}

function renderPharmacyRankings() {
  const entries = [...pharmaciesCache.values()].filter(isPharmacyActive);

  const byNet = entries
    .map((data) => ({ name: shortPharmacyName(data.name), value: netCariOf(data) }))
    .sort((a, b) => b.value - a.value);
  renderRankingList(netRankingListEl, byNet);
  if (netSumValueEl) netSumValueEl.textContent = currencyInt(byNet.reduce((sum, { value }) => sum + value, 0));

  const byPaid = entries
    .map((data) => ({ name: shortPharmacyName(data.name), value: data.paidCari || 0 }))
    .sort((a, b) => b.value - a.value);
  renderRankingList(paidRankingListEl, byPaid);
  if (paidSumValueEl) paidSumValueEl.textContent = currencyInt(byPaid.reduce((sum, { value }) => sum + value, 0));

  const byTotal = entries
    .map((data) => ({ name: shortPharmacyName(data.name), value: data.totalCari || 0 }))
    .sort((a, b) => b.value - a.value);
  renderRankingList(totalRankingListEl, byTotal);
  if (totalSumValueEl) totalSumValueEl.textContent = currencyInt(byTotal.reduce((sum, { value }) => sum + value, 0));
}

function renderAdminList() {
  if (pharmaciesCache.size === 0) {
    adminCardsEl.innerHTML = `<p class="muted">Eczane bulunamadı.</p>`;
    return;
  }
  adminCardsEl.innerHTML = "";
  const sorted = [...pharmaciesCache.entries()].sort((a, b) => {
    const aActive = isPharmacyActive(a[1]);
    const bActive = isPharmacyActive(b[1]);
    if (aActive !== bActive) return aActive ? -1 : 1;
    return netCariOf(b[1]) - netCariOf(a[1]);
  });
  for (const [id, data] of sorted) {
    const net = netCariOf(data);
    const active = isPharmacyActive(data);
    const card = adminCardTemplate.content.cloneNode(true);
    card.querySelector(".admin-card-name").textContent = data.name;
    card.querySelector(".archive-badge").classList.toggle("hidden", active);
    card.querySelector(".admin-card").classList.toggle("is-archived", !active);
    card.querySelector(".admin-card-actions").classList.toggle("hidden", !active);

    const netPill = card.querySelector(".ph-net");
    netPill.textContent = currency(net);
    netPill.classList.add(net >= 0 ? "balance-positive" : "balance-negative");

    card.querySelector(".ph-total").textContent = currency(data.totalCari || 0);
    card.querySelector(".ph-paid").textContent = currency(data.paidCari || 0);

    const contributorCb = card.querySelector(".support-contributor-checkbox");
    contributorCb.checked = data.supportContributor !== false;
    contributorCb.addEventListener("change", () => {
      updateDoc(doc(db, "pharmacies", id), { supportContributor: contributorCb.checked }).catch((err) => {
        adminError.textContent = "Güncellenemedi.";
        console.error(err);
      });
    });

    const recipientCb = card.querySelector(".support-recipient-checkbox");
    recipientCb.checked = data.supportRecipient === true;
    recipientCb.addEventListener("change", () => {
      updateDoc(doc(db, "pharmacies", id), { supportRecipient: recipientCb.checked }).catch((err) => {
        adminError.textContent = "Güncellenemedi.";
        console.error(err);
      });
    });

    const archiveBtn = card.querySelector(".archive-pharmacy-btn");
    archiveBtn.textContent = active ? "Eczaneyi Çıkar" : "Tekrar Aktif Et";
    archiveBtn.classList.toggle("btn-danger", active);
    archiveBtn.classList.toggle("btn-secondary", !active);
    archiveBtn.addEventListener("click", async () => {
      const confirmMsg = active
        ? `${data.name} aktif eczane listelerinden/sıralamalardan çıkarılacak. Geçmiş verileri silinmez, istendiğinde geri eklenebilir. Emin misiniz?`
        : `${data.name} tekrar aktif eczane olarak eklenecek. Emin misiniz?`;
      if (!confirm(confirmMsg)) return;
      archiveBtn.disabled = true;
      try {
        await updateDoc(doc(db, "pharmacies", id), { active: !active });
      } catch (err) {
        adminError.textContent = "Güncellenemedi.";
        console.error(err);
      } finally {
        archiveBtn.disabled = false;
      }
    });

    const permDeleteBtn = card.querySelector(".permanent-delete-pharmacy-btn");
    permDeleteBtn.classList.toggle("hidden", active);
    permDeleteBtn.addEventListener("click", async () => {
      const confirmed = confirm(
        `"${data.name}" ve bu eczaneye ait TÜM işlem geçmişi (yemek kesintileri, dağıtımlar, ` +
        `destek ekibi kayıtları) kalıcı olarak silinecek. Bu işlem GERİ ALINAMAZ ve çöp ` +
        `kutusuna da düşmez. Gerçekten kalıcı olarak silmek istediğinize emin misiniz?`
      );
      if (!confirmed) return;
      permDeleteBtn.disabled = true;
      try {
        await permanentlyDeletePharmacy(id);
      } catch (err) {
        adminError.textContent = "Eczane kalıcı olarak silinemedi.";
        console.error(err);
      } finally {
        permDeleteBtn.disabled = false;
      }
    });

    const paymentInfoInput = card.querySelector(".payment-info-input");
    const paymentInput = card.querySelector(".payment-input");
    card.querySelector(".add-payment-btn").addEventListener("click", async () => {
      const amount = parseFloat(paymentInput.value);
      if (Number.isNaN(amount) || amount === 0) return;
      const info = paymentInfoInput.value.trim();
      await addPayment(id, data.name, amount, info);
      paymentInput.value = "";
      paymentInfoInput.value = "";
    });

    adminCardsEl.appendChild(card);
  }
}

async function addPayment(pharmacyId, pharmacyName, amount, info) {
  adminError.textContent = "";
  try {
    const ref = doc(db, "pharmacies", pharmacyId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const current = snap.data() || {};
      const newPaid = (current.paidCari || 0) + amount;
      tx.update(ref, { paidCari: newPaid });
    });
    await addDoc(collection(db, "transactions"), {
      pharmacyId,
      pharmacyName,
      kind: "payment",
      amount,
      info: info || null,
      note: buildPaymentNote(pharmacyName, amount, info),
      createdAt: serverTimestamp()
    });
  } catch (err) {
    adminError.textContent = "İşlem başarısız oldu.";
    console.error(err);
  }
}

async function permanentlyDeletePharmacy(pharmacyId) {
  adminError.textContent = "";
  const txSnap = await getDocs(query(collection(db, "transactions"), where("pharmacyId", "==", pharmacyId)));
  const txDocs = txSnap.docs;
  const CHUNK_SIZE = 400;
  for (let i = 0; i < txDocs.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    txDocs.slice(i, i + CHUNK_SIZE).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  await deleteDoc(doc(db, "pharmacies", pharmacyId));
}

function slugifyPharmacyName(name) {
  const map = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  const withoutSuffix = (name || "").replace(/eczanesi/i, "").trim();
  let result = "";
  for (const ch of withoutSuffix.toLowerCase()) {
    result += map[ch] || ch;
  }
  return result.replace(/[^a-z0-9]/g, "");
}

// Admin'in kendi oturumunu bozmadan yeni bir Auth kullanicisi olusturmak icin
// gecici, ikincil bir Firebase App ornegi kullanir (ayni projede, ayri oturum).
async function createPharmacyAuthUser(email, password) {
  const secondaryApp = initializeApp(firebaseConfig, `Secondary-${Date.now()}`);
  const secondaryAuth = getAuth(secondaryApp);
  try {
    await createUserWithEmailAndPassword(secondaryAuth, email, password);
  } finally {
    await signOut(secondaryAuth).catch(() => {});
    await deleteApp(secondaryApp).catch(() => {});
  }
}

addPharmacyBtn.addEventListener("click", async () => {
  addPharmacyError.textContent = "";
  const name = newPharmacyNameInput.value.trim();
  if (!name) { addPharmacyError.textContent = "Eczane adı girin."; return; }

  const id = slugifyPharmacyName(name);
  if (!id) { addPharmacyError.textContent = "Geçerli bir isim girin."; return; }
  if (pharmaciesCache.has(id)) {
    addPharmacyError.textContent = "Bu isimde (veya aynı ID'ye denk gelen) bir eczane zaten var.";
    return;
  }

  const password = `${id}4545`;
  const email = `${id}@${LOGIN_EMAIL_DOMAIN}`;
  const maxOrder = Math.max(0, ...[...pharmaciesCache.values()].map((d) => d.order || 0));

  addPharmacyBtn.disabled = true;
  try {
    await createPharmacyAuthUser(email, password);
    await setDoc(doc(db, "pharmacies", id), {
      name,
      order: maxOrder + 1,
      totalCari: 0,
      paidCari: 0,
      active: true,
    });
    newPharmacyNameInput.value = "";
    alert(`Eczane eklendi.\n\nID: ${id}\nŞifre: ${password}\n\nBu bilgiyi eczaneye iletin.`);
  } catch (err) {
    if (err.code === "auth/email-already-in-use") {
      addPharmacyError.textContent = "Bu isme denk gelen ID zaten kullanımda.";
    } else {
      addPharmacyError.textContent = "Eczane eklenemedi.";
    }
    console.error(err);
  } finally {
    addPharmacyBtn.disabled = false;
  }
});

clearLogBtn.addEventListener("click", async () => {
  if (!isAdmin) return;
  const confirmed = confirm("Tüm işlem geçmişi kalıcı olarak silinecek. Emin misiniz?");
  if (!confirmed) return;
  clearLogBtn.disabled = true;
  try {
    const snap = await getDocs(collection(db, "transactions"));
    const docs = snap.docs;
    const CHUNK_SIZE = 400;
    for (let i = 0; i < docs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      docs.slice(i, i + CHUNK_SIZE).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (err) {
    alert("İşlem geçmişi silinemedi.");
    console.error(err);
  } finally {
    clearLogBtn.disabled = false;
  }
});

resetDataBtn.addEventListener("click", async () => {
  if (!isAdmin) return;
  const confirmed = confirm(
    "Tüm eczanelerin Toplam ve Ödenen cari bakiyeleri sıfırlanacak. Bu işlem geri alınamaz, emin misiniz?"
  );
  if (!confirmed) return;
  resetDataBtn.disabled = true;
  try {
    const snap = await getDocs(collection(db, "pharmacies"));
    const docs = snap.docs;
    const CHUNK_SIZE = 400;
    for (let i = 0; i < docs.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      docs.slice(i, i + CHUNK_SIZE).forEach((d) => batch.update(d.ref, { totalCari: 0, paidCari: 0 }));
      await batch.commit();
    }
    await addDoc(collection(db, "transactions"), {
      pharmacyId: null,
      pharmacyName: null,
      kind: "reset",
      amount: 0,
      note: "Tüm eczanelerin cari bakiyeleri sıfırlandı",
      createdAt: serverTimestamp()
    });
  } catch (err) {
    alert("Bakiyeler sıfırlanamadı.");
    console.error(err);
  } finally {
    resetDataBtn.disabled = false;
  }
});

function computeDistPreview(adet) {
  const totalUnits = parseFloat(distTotalUnitsInput.value);
  const totalAmount = parseFloat(distTotalAmountInput.value);
  if (!adet || !Number.isFinite(totalUnits) || totalUnits <= 0 || !Number.isFinite(totalAmount) || totalAmount <= 0) {
    return "";
  }
  return "≈ " + currency((adet / totalUnits) * totalAmount);
}

function updateAllDistPreviews() {
  distRowRefs.forEach((ref, idx) => {
    ref.previewSpan.textContent = computeDistPreview(distRows[idx].adet);
  });
}

distTotalUnitsInput.addEventListener("input", updateAllDistPreviews);
distTotalAmountInput.addEventListener("input", updateAllDistPreviews);

function renderDistRows() {
  distRowsEl.innerHTML = "";
  distRowRefs = [];

  distRows.forEach((row, idx) => {
    const frag = distRowTemplate.content.cloneNode(true);
    const select = frag.querySelector(".dist-pharmacy-select");
    const adetInput = frag.querySelector(".dist-adet-input");
    const previewSpan = frag.querySelector(".dist-preview");
    const removeBtn = frag.querySelector(".dist-remove-btn");

    const alphabetical = [...pharmaciesCache.entries()]
      .filter(([, data]) => isPharmacyActive(data))
      .sort((a, b) => a[1].name.localeCompare(b[1].name, "tr"));
    for (const [id, data] of alphabetical) {
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = data.name;
      select.appendChild(opt);
    }
    if (!row.pharmacyId && select.options.length > 0) {
      row.pharmacyId = select.options[0].value;
    }
    select.value = row.pharmacyId || "";
    select.addEventListener("change", () => {
      row.pharmacyId = select.value;
    });

    adetInput.value = row.adet || "";
    adetInput.addEventListener("input", () => {
      row.adet = parseFloat(adetInput.value) || 0;
      previewSpan.textContent = computeDistPreview(row.adet);
    });

    removeBtn.addEventListener("click", () => {
      distRows.splice(idx, 1);
      renderDistRows();
    });

    distRowsEl.appendChild(frag);
    distRowRefs.push({ adetInput, previewSpan, select });
  });

  updateAllDistPreviews();
}

distAddRowBtn.addEventListener("click", () => {
  distRows.push({ pharmacyId: null, adet: 0 });
  renderDistRows();
});

distSubmitBtn.addEventListener("click", async () => {
  distError.textContent = "";

  const drugName = distDrugNameInput.value.trim();
  const totalUnits = parseFloat(distTotalUnitsInput.value);
  const totalAmount = parseFloat(distTotalAmountInput.value);

  if (!drugName) { distError.textContent = "İlaç adı girin."; return; }
  if (!Number.isFinite(totalUnits) || totalUnits <= 0) { distError.textContent = "Toplam ilaç adedi geçerli olmalı."; return; }
  if (!Number.isFinite(totalAmount) || totalAmount <= 0) { distError.textContent = "Toplam yemek tutarı geçerli olmalı."; return; }
  if (distRows.length === 0) { distError.textContent = "En az bir eczane ekleyin."; return; }

  const seen = new Set();
  let sumAdet = 0;
  for (const row of distRows) {
    if (!row.pharmacyId) { distError.textContent = "Her satırda bir eczane seçili olmalı."; return; }
    if (seen.has(row.pharmacyId)) { distError.textContent = "Aynı eczane birden fazla kez eklenemez."; return; }
    seen.add(row.pharmacyId);
    if (!row.adet || row.adet <= 0) { distError.textContent = "Her satırda geçerli bir adet girin."; return; }
    sumAdet += row.adet;
  }
  if (sumAdet > totalUnits + 0.0001) {
    distError.textContent = `Girilen adetler toplamı (${sumAdet}) toplam ilaç adedini (${totalUnits}) aşamaz.`;
    return;
  }

  distSubmitBtn.disabled = true;
  try {
    const batch = writeBatch(db);
    for (const row of distRows) {
      const amount = (row.adet / totalUnits) * totalAmount;
      const pharmacyName = pharmaciesCache.get(row.pharmacyId)?.name || row.pharmacyId;

      batch.update(doc(db, "pharmacies", row.pharmacyId), { totalCari: increment(amount) });
      batch.set(doc(collection(db, "transactions")), {
        pharmacyId: row.pharmacyId,
        pharmacyName,
        kind: "distribution",
        amount,
        drugName,
        unitsTaken: row.adet,
        totalUnits,
        note: buildDistributionNote(pharmacyName, drugName, row.adet, totalUnits, amount),
        createdAt: serverTimestamp()
      });
    }
    await batch.commit();

    distDrugNameInput.value = "";
    distTotalUnitsInput.value = "";
    distTotalAmountInput.value = "";
    distRows = [];
    renderDistRows();
  } catch (err) {
    distError.textContent = "Dağıtım başarısız oldu.";
    console.error(err);
  } finally {
    distSubmitBtn.disabled = false;
  }
});

function updateAllBudgetPreviews() {
  const totalAmount = parseFloat(budgetTotalAmountInput.value);
  const lineValues = budgetRows.map((row) => (row.qty || 0) * (row.price || 0));
  const sumLineValues = lineValues.reduce((a, b) => a + b, 0);

  budgetRowRefs.forEach((ref, idx) => {
    const lineValue = lineValues[idx];
    if (!Number.isFinite(totalAmount) || totalAmount <= 0 || sumLineValues <= 0 || !lineValue) {
      ref.previewSpan.textContent = "";
      return;
    }
    const share = (lineValue / sumLineValues) * totalAmount;
    ref.previewSpan.textContent = "≈ " + currency(share);
  });
}

budgetTotalAmountInput.addEventListener("input", updateAllBudgetPreviews);

function renderBudgetRows() {
  budgetRowsEl.innerHTML = "";
  budgetRowRefs = [];

  budgetRows.forEach((row, idx) => {
    const frag = budgetRowTemplate.content.cloneNode(true);
    const nameInput = frag.querySelector(".budget-drug-name");
    const qtyInput = frag.querySelector(".budget-qty-input");
    const priceInput = frag.querySelector(".budget-price-input");
    const previewSpan = frag.querySelector(".dist-preview");
    const removeBtn = frag.querySelector(".dist-remove-btn");

    nameInput.value = row.drugName || "";
    nameInput.addEventListener("input", () => {
      row.drugName = nameInput.value;
    });

    qtyInput.value = row.qty || "";
    qtyInput.addEventListener("input", () => {
      if (qtyInput.value.includes(".") || qtyInput.value.includes(",")) {
        qtyInput.value = qtyInput.value.split(/[.,]/)[0];
      }
      row.qty = parseInt(qtyInput.value, 10) || 0;
      updateAllBudgetPreviews();
    });

    priceInput.value = row.price || "";
    priceInput.addEventListener("input", () => {
      row.price = parseFloat(priceInput.value) || 0;
      updateAllBudgetPreviews();
    });

    removeBtn.addEventListener("click", () => {
      budgetRows.splice(idx, 1);
      renderBudgetRows();
    });

    budgetRowsEl.appendChild(frag);
    budgetRowRefs.push({ nameInput, qtyInput, priceInput, previewSpan });
  });

  updateAllBudgetPreviews();
}

budgetAddRowBtn.addEventListener("click", () => {
  budgetRows.push({ drugName: "", qty: 0, price: 0 });
  renderBudgetRows();
});

budgetResetBtn.addEventListener("click", () => {
  budgetTotalAmountInput.value = "";
  budgetRows = [];
  renderBudgetRows();
});

function renderReceivableRankings() {
  const byAmount = [...receivablesCache.values()]
    .map((data) => ({ name: receivableLabel(data.companyName, data.contactName), value: data.amount || 0 }))
    .sort((a, b) => b.value - a.value);
  renderRankingList(receivableRankingListEl, byAmount);

  const total = byAmount.reduce((sum, { value }) => sum + value, 0);
  if (totalReceivableValueEl) totalReceivableValueEl.textContent = currencyInt(total);
  if (totalReceivableValueDashboardEl) totalReceivableValueDashboardEl.textContent = currencyInt(total);
}

function renderReceivableAdminList() {
  if (receivablesCache.size === 0) {
    receivableAdminCardsEl.innerHTML = `<p class="muted">Henüz alacaklı eklenmedi.</p>`;
    return;
  }
  receivableAdminCardsEl.innerHTML = "";
  const sorted = [...receivablesCache.entries()].sort((a, b) => (b[1].amount || 0) - (a[1].amount || 0));
  for (const [id, data] of sorted) {
    const amount = data.amount || 0;
    const label = receivableLabel(data.companyName, data.contactName);
    const card = receivableAdminCardTemplate.content.cloneNode(true);
    card.querySelector(".admin-card-name").textContent = label;

    const pill = card.querySelector(".ph-net");
    pill.textContent = currency(amount);
    pill.classList.add(amount >= 0 ? "balance-positive" : "balance-negative");

    const addInput = card.querySelector(".receivable-add-input");
    card.querySelector(".receivable-add-debt-btn").addEventListener("click", async () => {
      const value = parseFloat(addInput.value);
      if (!Number.isFinite(value) || value <= 0) return;
      await adjustReceivable(id, data.companyName, data.contactName, value, "add");
      addInput.value = "";
    });

    const collectInput = card.querySelector(".receivable-collect-input");
    card.querySelector(".receivable-collect-btn").addEventListener("click", async () => {
      const value = parseFloat(collectInput.value);
      if (!Number.isFinite(value) || value <= 0) return;
      await adjustReceivable(id, data.companyName, data.contactName, -value, "collect");
      collectInput.value = "";
    });

    card.querySelector(".receivable-delete-btn").addEventListener("click", async () => {
      const confirmed = confirm(`${label} alacaklı kaydı kalıcı olarak silinecek. Emin misiniz?`);
      if (!confirmed) return;
      await deleteReceivable(id, data.companyName, data.contactName);
    });

    receivableAdminCardsEl.appendChild(card);
  }
}

receivableAddBtn.addEventListener("click", async () => {
  receivableFormError.textContent = "";
  const companyName = receivableCompanyNameInput.value.trim();
  const contactName = receivableContactNameInput.value.trim();
  const initialAmount = parseFloat(receivableInitialAmountInput.value);

  if (!companyName) { receivableFormError.textContent = "Firma adı girin."; return; }
  if (!Number.isFinite(initialAmount) || initialAmount < 0) { receivableFormError.textContent = "Geçerli bir başlangıç borcu girin."; return; }

  receivableAddBtn.disabled = true;
  try {
    const label = receivableLabel(companyName, contactName);
    const batch = writeBatch(db);
    const receivableRef = doc(collection(db, "receivables"));
    batch.set(receivableRef, { companyName, contactName: contactName || null, amount: initialAmount });
    batch.set(doc(collection(db, "transactions")), {
      kind: "receivable_create",
      receivableId: receivableRef.id,
      companyName,
      contactName: contactName || null,
      amount: initialAmount,
      note: buildReceivableCreateNote(label, initialAmount),
      createdAt: serverTimestamp()
    });
    await batch.commit();

    receivableCompanyNameInput.value = "";
    receivableContactNameInput.value = "";
    receivableInitialAmountInput.value = "";
  } catch (err) {
    receivableFormError.textContent = "Alacaklı eklenemedi.";
    console.error(err);
  } finally {
    receivableAddBtn.disabled = false;
  }
});

async function adjustReceivable(id, companyName, contactName, delta, action) {
  receivableFormError.textContent = "";
  try {
    const label = receivableLabel(companyName, contactName);
    const current = receivablesCache.get(id)?.amount || 0;
    const newBalance = current + delta;
    const note = action === "add"
      ? buildReceivableAddNote(label, delta, newBalance)
      : buildReceivableCollectNote(label, Math.abs(delta), newBalance);

    const batch = writeBatch(db);
    batch.update(doc(db, "receivables", id), { amount: increment(delta) });
    batch.set(doc(collection(db, "transactions")), {
      kind: action === "add" ? "receivable_add" : "receivable_collect",
      receivableId: id,
      companyName,
      contactName: contactName || null,
      amount: delta,
      note,
      createdAt: serverTimestamp()
    });
    await batch.commit();
  } catch (err) {
    receivableFormError.textContent = "İşlem başarısız oldu.";
    console.error(err);
  }
}

async function deleteReceivable(id, companyName, contactName) {
  receivableFormError.textContent = "";
  try {
    const label = receivableLabel(companyName, contactName);
    const batch = writeBatch(db);
    batch.delete(doc(db, "receivables", id));
    batch.set(doc(collection(db, "transactions")), {
      kind: "receivable_delete",
      receivableId: id,
      companyName,
      contactName: contactName || null,
      amount: 0,
      note: `${label}: alacaklı kaydı silindi`,
      createdAt: serverTimestamp()
    });
    await batch.commit();
  } catch (err) {
    receivableFormError.textContent = "Alacaklı silinemedi.";
    console.error(err);
  }
}

// --- Destek Ekibi Ortak Bütçesi ---
// Katkı (support_collect): katkı sağlayan eczanenin paidCari'sini artırır (normal kesinti gibi).
// Aktarım (support_payout): sadece işlem geçmişine yazılır; alıcı eczanenin Toplam/Güncel
// Cari'sine KARIŞMAZ, ayrı bir "destek ekibi payı" olarak işlem geçmişinden hesaplanır.

function supportContributorPharmacies() {
  return [...pharmaciesCache.entries()].filter(([, data]) => isPharmacyActive(data) && data.supportContributor !== false);
}

function supportRecipientPharmacies() {
  return [...pharmaciesCache.entries()].filter(([, data]) => isPharmacyActive(data) && data.supportRecipient === true);
}

function supportCollectedKeysForMonth(monthKey) {
  const set = new Set();
  for (const { data } of allTxDocs) {
    if (data.kind === "support_collect" && data.month === monthKey && data.pharmacyId) {
      set.add(data.pharmacyId);
    }
  }
  return set;
}

function computeSupportFundTotals() {
  let balance = 0;
  const monthCollected = new Map();
  const recipientAllocated = new Map();
  const recipientSpent = new Map();

  for (const { data } of allTxDocs) {
    if (data.kind === "support_collect") {
      balance += data.amount || 0;
      if (data.month) {
        monthCollected.set(data.month, (monthCollected.get(data.month) || 0) + (data.amount || 0));
      }
    } else if (data.kind === "support_payout") {
      balance -= data.amount || 0;
      const key = data.pharmacyName || "Bilinmiyor";
      recipientAllocated.set(key, (recipientAllocated.get(key) || 0) + (data.amount || 0));
    } else if (data.kind === "support_spend") {
      // Ortak butce bakiyesini ETKILEMEZ (para ayrildiginda zaten dusmustu);
      // sadece o eczanenin Guncel (Toplam - Odenen) degerini azaltir.
      const key = data.pharmacyName || "Bilinmiyor";
      recipientSpent.set(key, (recipientSpent.get(key) || 0) + (data.amount || 0));
    }
  }

  return { balance, monthCollected, recipientAllocated, recipientSpent };
}

function renderSupportFund() {
  const { balance, monthCollected, recipientAllocated, recipientSpent } = computeSupportFundTotals();

  if (supportFundBalanceEl) supportFundBalanceEl.textContent = currencyInt(balance);
  if (supportFundMonthCollectedEl) {
    supportFundMonthCollectedEl.textContent = currencyInt(monthCollected.get(currentMonthKey()) || 0);
  }
  if (supportFundBalanceAdminEl) supportFundBalanceAdminEl.textContent = currencyInt(balance);

  renderSupportRecipientList(recipientAllocated, recipientSpent);

  if (isAdmin) {
    renderSupportDueList();
    renderSupportSpendList(recipientAllocated, recipientSpent);
  }
}

// Ana sayfadaki "Destek Ekibine Aktarılan Paylar" listesi: Toplam (hic azalmaz,
// her pay ayirmada artar) ve Guncel (Toplam - Odenen, odeme girildikce azalir).
function renderSupportRecipientList(recipientAllocated, recipientSpent) {
  if (!supportPayoutRankingListEl) return;

  const rows = [...recipientAllocated.entries()]
    .map(([name, total]) => {
      const spent = recipientSpent.get(name) || 0;
      return { name: shortPharmacyName(name), total, remaining: total - spent };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.remaining - a.remaining);

  if (rows.length === 0) {
    supportPayoutRankingListEl.innerHTML = `<li class="muted">Henüz pay ayrılmadı.</li>`;
    return;
  }

  supportPayoutRankingListEl.innerHTML = "";
  rows.forEach(({ name, total, remaining }, idx) => {
    const li = document.createElement("li");
    li.className = "rank-row";

    const left = document.createElement("span");
    left.className = "rank-left";
    const rankMark = document.createElement("span");
    rankMark.className = RANK_MEDALS[idx] ? "rank-medal" : "rank-number";
    rankMark.textContent = RANK_MEDALS[idx] || `${idx + 1}.`;
    const nameSpan = document.createElement("span");
    nameSpan.className = "rank-name";
    nameSpan.textContent = name;
    left.appendChild(rankMark);
    left.appendChild(nameSpan);

    const stats = document.createElement("span");
    stats.className = "support-recipient-stats";

    const totalPair = document.createElement("span");
    totalPair.className = "stat-pair";
    const totalLabel = document.createElement("span");
    totalLabel.className = "muted";
    totalLabel.textContent = "Toplam";
    const totalValue = document.createElement("strong");
    totalValue.textContent = currencyInt(total);
    totalPair.appendChild(totalLabel);
    totalPair.appendChild(totalValue);

    const remainingPair = document.createElement("span");
    remainingPair.className = "stat-pair";
    const remainingLabel = document.createElement("span");
    remainingLabel.className = "muted";
    remainingLabel.textContent = "Güncel";
    const remainingValue = document.createElement("strong");
    if (remaining > 0) remainingValue.classList.add("balance-positive");
    remainingValue.textContent = currencyInt(remaining);
    remainingPair.appendChild(remainingLabel);
    remainingPair.appendChild(remainingValue);

    stats.appendChild(totalPair);
    stats.appendChild(remainingPair);

    li.appendChild(left);
    li.appendChild(stats);
    supportPayoutRankingListEl.appendChild(li);
  });
}

function renderSupportSpendList(recipientAllocated, recipientSpent) {
  if (!supportSpendListEl) return;
  const recipients = supportRecipientPharmacies().sort((a, b) => a[1].name.localeCompare(b[1].name, "tr"));

  if (recipients.length === 0) {
    supportSpendListEl.innerHTML = `<p class="muted">Destek ekibinden pay alan eczane yok.</p>`;
    return;
  }

  supportSpendListEl.innerHTML = "";
  recipients.forEach(([id, data]) => {
    const total = recipientAllocated.get(data.name) || 0;
    const spent = recipientSpent.get(data.name) || 0;
    const remaining = total - spent;

    const card = supportSpendCardTemplate.content.cloneNode(true);
    card.querySelector(".admin-card-name").textContent = data.name;

    const netPill = card.querySelector(".ph-net");
    netPill.textContent = currency(remaining);
    netPill.classList.add(remaining >= 0 ? "balance-positive" : "balance-negative");

    card.querySelector(".ph-total").textContent = currency(total);
    card.querySelector(".ph-paid").textContent = currency(spent);

    const infoInput = card.querySelector(".spend-info-input");
    const amountInput = card.querySelector(".spend-amount-input");
    card.querySelector(".spend-save-btn").addEventListener("click", async () => {
      supportSpendError.textContent = "";
      const amount = parseFloat(amountInput.value);
      if (!Number.isFinite(amount) || amount <= 0) {
        supportSpendError.textContent = "Geçerli bir tutar girin.";
        return;
      }
      const info = infoInput.value.trim();
      if (amount > remaining + 0.01) {
        const proceed = confirm(
          `Girilen tutar (${currency(amount)}), ${data.name} için Güncel değerden ` +
          `(${currency(remaining)}) fazla. Yine de devam edilsin mi?`
        );
        if (!proceed) return;
      }
      try {
        await addDoc(collection(db, "transactions"), {
          pharmacyId: id,
          pharmacyName: data.name,
          kind: "support_spend",
          amount,
          info: info || null,
          note: buildSupportSpendNote(data.name, amount, info),
          createdAt: serverTimestamp()
        });
        amountInput.value = "";
        infoInput.value = "";
      } catch (err) {
        supportSpendError.textContent = "İşlem başarısız oldu.";
        console.error(err);
      }
    });

    supportSpendListEl.appendChild(card);
  });
}

function renderSupportDueList() {
  if (!supportDueListEl) return;
  if (!supportMonthInput.value) supportMonthInput.value = currentMonthKey();
  const monthKey = supportMonthInput.value;

  const { monthCollected } = computeSupportFundTotals();
  if (supportMonthCollectedAdminEl) {
    supportMonthCollectedAdminEl.textContent = currencyInt(monthCollected.get(monthKey) || 0);
  }

  const members = supportContributorPharmacies().sort((a, b) => a[1].name.localeCompare(b[1].name, "tr"));
  if (members.length === 0) {
    supportDueListEl.innerHTML = `<li class="muted">Destek ekibine katkı sağlayan eczane yok.</li>`;
    return;
  }

  const collectedIds = supportCollectedKeysForMonth(monthKey);

  supportDueListEl.innerHTML = "";
  members.forEach(([id, data]) => {
    const li = document.createElement("li");
    li.className = "rank-row";

    const left = document.createElement("span");
    left.className = "rank-left";
    const nameSpan = document.createElement("span");
    nameSpan.className = "rank-name";
    nameSpan.textContent = data.name;
    left.appendChild(nameSpan);
    li.appendChild(left);

    if (collectedIds.has(id)) {
      const badge = document.createElement("span");
      badge.className = "balance-pill balance-positive";
      badge.textContent = "Ödendi";
      li.appendChild(badge);
    } else {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-primary tx-edit-btn";
      btn.textContent = "Tahsil Et";
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        try {
          await collectSupportDue(id, data.name, monthKey);
        } catch (err) {
          supportError.textContent = "Tahsilat başarısız oldu.";
          console.error(err);
        } finally {
          btn.disabled = false;
        }
      });
      li.appendChild(btn);
    }

    supportDueListEl.appendChild(li);
  });
}

function renderSupportPayoutSelect() {
  if (!supportPayoutPharmacySelect) return;
  const prevValue = supportPayoutPharmacySelect.value;
  const recipients = supportRecipientPharmacies().sort((a, b) => a[1].name.localeCompare(b[1].name, "tr"));

  supportPayoutPharmacySelect.innerHTML = "";
  if (recipients.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "Destek ekibinden pay alan eczane yok";
    supportPayoutPharmacySelect.appendChild(opt);
    supportPayoutPharmacySelect.disabled = true;
    return;
  }

  supportPayoutPharmacySelect.disabled = false;
  for (const [id, data] of recipients) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = data.name;
    supportPayoutPharmacySelect.appendChild(opt);
  }
  if (prevValue && recipients.some(([id]) => id === prevValue)) {
    supportPayoutPharmacySelect.value = prevValue;
  }
}

supportMonthInput.addEventListener("change", renderSupportDueList);

async function collectSupportDue(pharmacyId, pharmacyName, monthKey) {
  supportError.textContent = "";
  const batch = writeBatch(db);
  batch.update(doc(db, "pharmacies", pharmacyId), { paidCari: increment(SUPPORT_MONTHLY_AMOUNT) });
  batch.set(doc(collection(db, "transactions")), {
    pharmacyId,
    pharmacyName,
    kind: "support_collect",
    amount: SUPPORT_MONTHLY_AMOUNT,
    month: monthKey,
    note: buildSupportCollectNote(pharmacyName, monthKey),
    createdAt: serverTimestamp()
  });
  await batch.commit();
}

supportCollectAllBtn.addEventListener("click", async () => {
  supportError.textContent = "";
  if (!supportMonthInput.value) supportMonthInput.value = currentMonthKey();
  const monthKey = supportMonthInput.value;

  const members = supportContributorPharmacies();
  const collectedIds = supportCollectedKeysForMonth(monthKey);
  const pending = members.filter(([id]) => !collectedIds.has(id));

  if (pending.length === 0) {
    supportError.textContent = "Bu ay için tahsil edilecek eczane kalmadı.";
    return;
  }

  supportCollectAllBtn.disabled = true;
  try {
    const batch = writeBatch(db);
    for (const [id, data] of pending) {
      batch.update(doc(db, "pharmacies", id), { paidCari: increment(SUPPORT_MONTHLY_AMOUNT) });
      batch.set(doc(collection(db, "transactions")), {
        pharmacyId: id,
        pharmacyName: data.name,
        kind: "support_collect",
        amount: SUPPORT_MONTHLY_AMOUNT,
        month: monthKey,
        note: buildSupportCollectNote(data.name, monthKey),
        createdAt: serverTimestamp()
      });
    }
    await batch.commit();
  } catch (err) {
    supportError.textContent = "Toplu tahsilat başarısız oldu.";
    console.error(err);
  } finally {
    supportCollectAllBtn.disabled = false;
  }
});

supportPayoutBtn.addEventListener("click", async () => {
  supportPayoutError.textContent = "";
  const pharmacyId = supportPayoutPharmacySelect.value;
  const pharmacyName = pharmaciesCache.get(pharmacyId)?.name;
  const amount = parseFloat(supportPayoutAmountInput.value);
  const note = supportPayoutNoteInput.value.trim();

  if (!pharmacyId || !pharmacyName) { supportPayoutError.textContent = "Bir eczane seçin."; return; }
  if (!Number.isFinite(amount) || amount <= 0) { supportPayoutError.textContent = "Geçerli bir tutar girin."; return; }

  supportPayoutBtn.disabled = true;
  try {
    await addDoc(collection(db, "transactions"), {
      pharmacyId,
      pharmacyName,
      kind: "support_payout",
      amount,
      note: buildSupportPayoutNote(pharmacyName, amount, note),
      createdAt: serverTimestamp()
    });
    supportPayoutAmountInput.value = "";
    supportPayoutNoteInput.value = "";
  } catch (err) {
    supportPayoutError.textContent = "Aktarım başarısız oldu.";
    console.error(err);
  } finally {
    supportPayoutBtn.disabled = false;
  }
});
