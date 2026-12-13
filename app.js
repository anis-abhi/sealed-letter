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

function getSelectedLetterId() {
  return letterSelect && letterSelect.value ? letterSelect.value : "01";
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
  if (activeLetterLabel) {
    activeLetterLabel.textContent = `(Letter ${id})`;
  }
  if (stampNumberEl) {
    stampNumberEl.textContent = id;
  }
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(passphrase, saltBytes, iterations = 250000) {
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

async function decryptBundle(bundleJson, passphrase) {
  if (!bundleJson || !bundleJson.salt || !bundleJson.iv || !bundleJson.data) {
    throw new Error("Invalid bundle format");
  }

  const salt = base64ToBytes(bundleJson.salt);
  const iv = base64ToBytes(bundleJson.iv);
  const cipherBytes = base64ToBytes(bundleJson.data);
  const iterations = Number(bundleJson.iterations) || 250000;

  const key = await deriveAesKey(passphrase, salt, iterations);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    cipherBytes
  );

  const decoder = new TextDecoder();
  return JSON.parse(decoder.decode(plainBuffer));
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
  const bodyText = payload.body || payload.text || payload.letter || "";
  const audioSrc = payload.audioDataUrl || payload.audio || "";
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
      throw new Error("Bundle not found");
    }

    const bundle = await response.json();
    const decryptedPayload = await decryptBundle(bundle, passphrase);

    renderDecryptedLetter(decryptedPayload);
    statusMsg.textContent = "";
  } catch (err) {
    lockLetterView(false);
    statusMsg.textContent = "পাসওয়ার্ড ভুল অথবা ফাইলটি ডিক্রিপ্ট করা যায়নি।";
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
