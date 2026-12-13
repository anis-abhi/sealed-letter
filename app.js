const letterSelect = document.getElementById("letter-select");
const activeLetterLabel = document.getElementById("active-letter-label");
const stampNumberEl = document.querySelector(".envelope-stamp strong");

const passphraseInput = document.getElementById("passphrase-input");
const togglePasswordBtn = document.getElementById("toggle-password-btn");
const unlockBtn = document.getElementById("unlock-btn");
const resealBtn = document.getElementById("reseal-btn");
const statusMsg = document.getElementById("status-msg");

const unsealedSection = document.getElementById("unsealed-section");
const letterTitleEl = document.getElementById("letter-title");
const letterBodyEl = document.getElementById("letter-body");

const audioBlock = document.getElementById("audio-block");
const letterAudio = document.getElementById("letter-audio");

const photoBlock = document.getElementById("photo-block");
const photoFrame = document.getElementById("photo-frame");
const letterCanvas = document.getElementById("letter-canvas");

const MAX_LETTERS_TO_SCAN = 50;
const DEFAULT_ITERATIONS = 250000;

let availableLetters = [];

function getSelectedLetterId() {
  return letterSelect && letterSelect.value ? letterSelect.value : "";
}

function clearDecryptedMedia() {
  if (letterAudio) {
    letterAudio.pause();
    letterAudio.removeAttribute("src");
    letterAudio.load();
  }
  if (audioBlock) {
    audioBlock.classList.add("hidden");
  }

  if (letterCanvas) {
    const ctx = letterCanvas.getContext("2d");
    if (ctx && letterCanvas.width > 0 && letterCanvas.height > 0) {
      ctx.clearRect(0, 0, letterCanvas.width, letterCanvas.height);
    }
    letterCanvas.width = 0;
    letterCanvas.height = 0;
  }
  if (photoBlock) {
    photoBlock.classList.add("hidden");
  }
}

function lockLetterView(clearPassphrase = false) {
  clearDecryptedMedia();
  if (letterTitleEl) letterTitleEl.textContent = "চিঠি";
  if (letterBodyEl) letterBodyEl.textContent = "";
  if (unsealedSection) unsealedSection.classList.add("hidden");
  if (clearPassphrase && passphraseInput) {
    passphraseInput.value = "";
  }
  if (statusMsg) {
    statusMsg.textContent = "";
  }
}

function syncLetterSelectionUI() {
  const id = getSelectedLetterId();
  if (!id) {
    if (activeLetterLabel) activeLetterLabel.textContent = "(--)";
    if (stampNumberEl) stampNumberEl.textContent = "--";
    if (unlockBtn) unlockBtn.disabled = true;
    return;
  }

  if (unlockBtn) unlockBtn.disabled = false;
  if (activeLetterLabel) {
    activeLetterLabel.textContent = `(Letter ${id})`;
  }
  if (stampNumberEl) {
    stampNumberEl.textContent = id;
  }
}

async function bundleExists(id) {
  try {
    const res = await fetch(`./${encodeURIComponent(id)}.enc`, {
      method: "HEAD",
      cache: "no-store"
    });
    if (res.ok) return true;
    if (res.status === 405) {
      const getRes = await fetch(`./${encodeURIComponent(id)}.enc`, {
        cache: "no-store"
      });
      return getRes.ok;
    }
    return false;
  } catch (_) {
    return false;
  }
}

function renderDropdownOptions(ids, preferredValue = "") {
  if (!letterSelect) return;

  availableLetters = ids;
  letterSelect.innerHTML = "";

  if (!ids.length) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "কোনো চিঠি আপলোড করা নেই";
    letterSelect.appendChild(opt);
    letterSelect.disabled = true;
    syncLetterSelectionUI();
    return;
  }

  letterSelect.disabled = false;
  for (const id of ids) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = `Letter ${id}`;
    letterSelect.appendChild(option);
  }

  if (preferredValue && ids.includes(preferredValue)) {
    letterSelect.value = preferredValue;
  } else {
    letterSelect.value = ids[0];
  }

  syncLetterSelectionUI();
}

async function populateAvailableLetters() {
  if (!letterSelect) return;

  const previousValue = letterSelect.value || "";
  const foundIds = [];

  for (let i = 1; i <= MAX_LETTERS_TO_SCAN; i += 1) {
    const id = String(i).padStart(2, "0");
    if (await bundleExists(id)) {
      foundIds.push(id);
    }
  }

  renderDropdownOptions(foundIds, previousValue);
}

function base64ToBytes(b64) {
  const clean = String(b64 || "").replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(passphrase, saltBytes, iterations = DEFAULT_ITERATIONS) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations,
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
}

async function decryptJsonBundle(bundleJson, passphrase) {
  const saltB64 = bundleJson.salt || bundleJson.s;
  const ivB64 = bundleJson.iv || bundleJson.nonce || bundleJson.n;
  const dataB64 = bundleJson.data || bundleJson.ciphertext || bundleJson.ct || bundleJson.payload;

  if (!saltB64 || !ivB64 || !dataB64) {
    throw new Error("Unsupported JSON bundle fields");
  }

  const salt = base64ToBytes(saltB64);
  const iv = base64ToBytes(ivB64);
  const cipherBytes = base64ToBytes(dataB64);
  const iterations = Number(bundleJson.iterations || bundleJson.iter) || DEFAULT_ITERATIONS;

  const key = await deriveAesKey(passphrase, salt, iterations);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    cipherBytes
  );

  const decoder = new TextDecoder();
  return JSON.parse(decoder.decode(plainBuffer));
}

async function decryptBinaryBundle(arrayBuffer, passphrase) {
  const bytes = new Uint8Array(arrayBuffer);
  if (bytes.length < 16 + 12 + 16) {
    throw new Error("Bundle too short");
  }

  const salt = bytes.slice(0, 16);
  const iv = bytes.slice(16, 28);
  const cipherBytes = bytes.slice(28);

  const key = await deriveAesKey(passphrase, salt, DEFAULT_ITERATIONS);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    cipherBytes
  );

  const decoder = new TextDecoder();
  return JSON.parse(decoder.decode(plainBuffer));
}

async function decryptBundle(rawTextOrBuffer, passphrase) {
  const text = new TextDecoder().decode(rawTextOrBuffer).trim();
  if (text.startsWith("{")) {
    const parsedJson = JSON.parse(text);
    return decryptJsonBundle(parsedJson, passphrase);
  }
  return decryptBinaryBundle(rawTextOrBuffer, passphrase);
}

function renderPhotoToCanvas(photoSrc) {
  if (!photoSrc || !letterCanvas || !photoBlock) return;

  const ctx = letterCanvas.getContext("2d");
  const img = new Image();

  img.onload = () => {
    letterCanvas.width = img.naturalWidth || img.width;
    letterCanvas.height = img.naturalHeight || img.height;
    ctx.clearRect(0, 0, letterCanvas.width, letterCanvas.height);
    ctx.drawImage(img, 0, 0);
    photoBlock.classList.remove("hidden");
  };

  img.onerror = () => {
    photoBlock.classList.add("hidden");
  };

  img.src = photoSrc;
}

function renderDecryptedLetter(payload) {
  clearDecryptedMedia();

  const title = payload.title || `Letter ${getSelectedLetterId()}`;
  const bodyText = payload.body || payload.text || payload.letter || payload.message || "";
  const audioSrc = payload.audioDataUrl || payload.audio || payload.voice || "";
  const photoSrc = payload.photoDataUrl || payload.photo || payload.image || "";

  if (letterTitleEl) letterTitleEl.textContent = title;
  if (letterBodyEl) letterBodyEl.textContent = bodyText;

  if (audioSrc && letterAudio && audioBlock) {
    letterAudio.src = audioSrc;
    letterAudio.load();
    audioBlock.classList.remove("hidden");
  }

  if (photoSrc) {
    renderPhotoToCanvas(photoSrc);
  }

  if (unsealedSection) {
    unsealedSection.classList.remove("hidden");
    unsealedSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

async function handleUnlock() {
  const letterId = getSelectedLetterId();
  const passphrase = passphraseInput ? passphraseInput.value : "";

  if (!letterId || !availableLetters.includes(letterId)) {
    statusMsg.textContent = "কোনো সক্রিয় চিঠি পাওয়া যায়নি।";
    return;
  }

  if (!passphrase.trim()) {
    statusMsg.textContent = "অনুগ্রহ করে চিঠির পাসওয়ার্ড লিখুন।";
    return;
  }

  if (!window.isSecureContext || !window.crypto || !window.crypto.subtle) {
    statusMsg.textContent = "নিরাপদ HTTPS সংযোগ প্রয়োজন।";
    return;
  }

  unlockBtn.disabled = true;
  statusMsg.textContent = "চিঠি যাচাই ও আনসিল করা হচ্ছে...";

  try {
    const response = await fetch(`./${encodeURIComponent(letterId)}.enc`, {
      cache: "no-store"
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} (ফাইল পাওয়া যায়নি)`);
    }

    const rawBuffer = await response.arrayBuffer();
    const decryptedPayload = await decryptBundle(rawBuffer, passphrase);

    renderDecryptedLetter(decryptedPayload);
    statusMsg.textContent = "";
  } catch (err) {
    lockLetterView(false);
    const reason = err && err.message ? err.message : "ডিক্রিপ্ট ত্রুটি";
    statusMsg.textContent = `খোলা যায়নি (${reason})। পাসওয়ার্ড বা ফাইল ফরম্যাট যাচাই করুন।`;
  } finally {
    unlockBtn.disabled = false;
  }
}

if (letterSelect) {
  letterSelect.addEventListener("change", () => {
    syncLetterSelectionUI();
    lockLetterView(true);
  });
}

if (togglePasswordBtn && passphraseInput) {
  togglePasswordBtn.addEventListener("click", () => {
    const isPassword = passphraseInput.type === "password";
    passphraseInput.type = isPassword ? "text" : "password";
    togglePasswordBtn.textContent = isPassword ? "লুকান" : "দেখান";
  });
}

if (passphraseInput) {
  passphraseInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      handleUnlock();
    }
  });
}

if (unlockBtn) {
  unlockBtn.addEventListener("click", handleUnlock);
}

if (resealBtn) {
  resealBtn.addEventListener("click", () => {
    lockLetterView(true);
  });
}

if (letterAudio) {
  letterAudio.controlsList = "nodownload noplaybackrate";
  letterAudio.disablePictureInPicture = true;
  letterAudio.addEventListener("contextmenu", (e) => e.preventDefault());
}

if (photoFrame) {
  photoFrame.addEventListener("contextmenu", (e) => e.preventDefault());
  photoFrame.addEventListener("dragstart", (e) => e.preventDefault());
}

syncLetterSelectionUI();
populateAvailableLetters();
