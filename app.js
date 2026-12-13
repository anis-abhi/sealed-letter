const MAX_PROBE_LETTERS = 50;
const PBKDF2_ITERATIONS = 250000;
const SALT_LENGTH = 16;
const IV_LENGTH = 12;

const letterListEl = document.getElementById("letter-list");
const qrBadgeEl = document.getElementById("qr-badge");
const selectedNameEl = document.getElementById("selected-letter-name");
const envelopeEl = document.getElementById("envelope");
const stampValEl = document.querySelector(".stamp-val");
const letterSheetEl = document.getElementById("letter-sheet");
const form = document.getElementById("unlock-form");
const passphraseInput = document.getElementById("passphrase");
const toggleVisBtn = document.getElementById("toggle-vis");
const unlockBtn = document.getElementById("unlock-btn");
const statusEl = document.getElementById("status");
const decryptedTitleEl = document.getElementById("decrypted-title");
const audioWrapEl = document.getElementById("audio-wrap");
const voicePlayerEl = document.getElementById("voice-player");
const photoWrapEl = document.getElementById("photo-wrap");
const letterPhotoEl = document.getElementById("letter-photo");
const lockBtn = document.getElementById("lock-btn");

let letters = [];
let activeLetter = null;

function formatId(num) {
  return String(num).padStart(2, "0");
}

function makeLetterEntry(id) {
  const cleanId = String(id).trim();
  return {
    id: cleanId,
    label: `Letter ${cleanId}`,
    file: `./${cleanId}.enc`
  };
}

function clearDecryptedMedia() {
  voicePlayerEl.pause();
  voicePlayerEl.removeAttribute("src");
  voicePlayerEl.load();
  audioWrapEl.classList.add("hidden");

  letterPhotoEl.removeAttribute("src");
  photoWrapEl.classList.add("hidden");

  letterSheetEl.classList.add("hidden");
  envelopeEl.classList.remove("is-open");
  form.classList.remove("hidden");
}

function sealEnvelope(message = "খাম আবার সিল করা হয়েছে।") {
  clearDecryptedMedia();
  passphraseInput.value = "";
  statusEl.className = "status";
  statusEl.textContent = message;
}

function triggerEnvelopeShake() {
  envelopeEl.classList.remove("shake");
  void envelopeEl.offsetWidth;
  envelopeEl.classList.add("shake");
}

function selectLetter(letterObj, fromQr = false) {
  activeLetter = letterObj;
  clearDecryptedMedia();
  passphraseInput.value = "";
  statusEl.className = "status";
  statusEl.textContent = "";

  if (!letterObj) {
    selectedNameEl.textContent = "কোনো চিঠি পাওয়া যায়নি";
    if (stampValEl) stampValEl.textContent = "--";
    return;
  }

  selectedNameEl.textContent = `(${letterObj.label})`;
  if (stampValEl) {
    stampValEl.textContent = letterObj.id.slice(-2).toUpperCase();
  }

  if (fromQr) {
    qrBadgeEl.textContent = `QR: ${letterObj.label}`;
    qrBadgeEl.classList.remove("hidden");
  } else {
    qrBadgeEl.classList.add("hidden");
  }

  Array.from(letterListEl.children).forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.id === letterObj.id);
  });
}

function renderLetterList(preselectId) {
  letterListEl.innerHTML = "";
  if (!letters.length) {
    letterListEl.innerHTML = `<span class="status">এখনও কোনো এনক্রিপ্টেড চিঠি যুক্ত করা হয়নি।</span>`;
    selectLetter(null);
    return;
  }

  letters.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "letter-chip";
    btn.dataset.id = item.id;
    btn.textContent = item.label;
    btn.addEventListener("click", () => selectLetter(item, false));
    letterListEl.appendChild(btn);
  });

  const matched = preselectId ? letters.find((l) => l.id === preselectId) : null;
  selectLetter(matched || letters[0], Boolean(matched));
}

async function fileExists(url) {
  try {
    const headRes = await fetch(`${url}?v=${Date.now()}`, {
      method: "HEAD",
      cache: "no-store"
    });
    if (headRes.ok) return true;
    if (headRes.status === 405) {
      const getRes = await fetch(`${url}?v=${Date.now()}`, { cache: "no-store" });
      return getRes.ok;
    }
    return false;
  } catch {
    return false;
  }
}

async function discoverLetters() {
  const params = new URLSearchParams(window.location.search);
  const requestedId = (params.get("letter") || "").trim();

  letterListEl.innerHTML = `<span class="status">চিঠি খোঁজা হচ্ছে...</span>`;

  const found = [];
  for (let i = 1; i <= MAX_PROBE_LETTERS; i++) {
    const id = formatId(i);
    const candidate = makeLetterEntry(id);
    const exists = await fileExists(candidate.file);
    if (!exists) break;
    found.push(candidate);
  }

  if (requestedId && !found.some((item) => item.id === requestedId)) {
    const qrCandidate = makeLetterEntry(requestedId);
    const qrExists = await fileExists(qrCandidate.file);
    if (qrExists) {
      found.push(qrCandidate);
    } else {
      letters = found;
      renderLetterList(null);
      statusEl.className = "status error";
      statusEl.textContent = `"${requestedId}" (${qrCandidate.file}) ফাইলটি পাওয়া যায়নি।`;
      return;
    }
  }

  letters = found;
  renderLetterList(requestedId);
}

async function deriveAesKey(passphrase, salt, iterations) {
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256"
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
}

async function decryptBundle(buffer, passphrase) {
  const bytes = new Uint8Array(buffer);
  const minBytes = SALT_LENGTH + IV_LENGTH + 16;
  if (bytes.byteLength < minBytes) {
    throw new Error("Invalid or incomplete encrypted payload.");
  }

  const salt = bytes.slice(0, SALT_LENGTH);
  const iv = bytes.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
  const ciphertext = bytes.slice(SALT_LENGTH + IV_LENGTH);

  const key = await deriveAesKey(passphrase, salt, PBKDF2_ITERATIONS);
  const plaintextBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext
  );

  const jsonText = new TextDecoder().decode(plaintextBuffer);
  return JSON.parse(jsonText);
}

toggleVisBtn.addEventListener("click", () => {
  const isPassword = passphraseInput.type === "password";
  passphraseInput.type = isPassword ? "text" : "password";
  toggleVisBtn.textContent = isPassword ? "লুকান" : "দেখান";
});

lockBtn.addEventListener("click", () => sealEnvelope("খাম আবার সিল করা হয়েছে।"));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!activeLetter) return;

  const passphrase = passphraseInput.value;
  if (!passphrase) return;

  unlockBtn.disabled = true;
  statusEl.className = "status";
  statusEl.textContent = "পাসওয়ার্ড যাচাই করা হচ্ছে...";

  try {
    const response = await fetch(`${activeLetter.file}?v=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) {
      throw new Error("NOT_FOUND");
    }

    const encryptedBuffer = await response.arrayBuffer();
    const bundle = await decryptBundle(encryptedBuffer, passphrase);

    if (!bundle.audioDataUrl && !bundle.photoDataUrl) {
      throw new Error("EMPTY_BUNDLE");
    }

    decryptedTitleEl.textContent = bundle.title || activeLetter.label;

    if (bundle.audioDataUrl) {
      voicePlayerEl.src = bundle.audioDataUrl;
      audioWrapEl.classList.remove("hidden");
    } else {
      audioWrapEl.classList.add("hidden");
    }

    if (bundle.photoDataUrl) {
      letterPhotoEl.src = bundle.photoDataUrl;
      photoWrapEl.classList.remove("hidden");
    } else {
      photoWrapEl.classList.add("hidden");
    }

    envelopeEl.classList.add("is-open");
    form.classList.add("hidden");
    statusEl.textContent = "";

    setTimeout(() => {
      letterSheetEl.classList.remove("hidden");
    }, 260);

    passphraseInput.value = "";
  } catch (err) {
    clearDecryptedMedia();
    triggerEnvelopeShake();
    statusEl.className = "status error";
    if (err && err.message === "NOT_FOUND") {
      statusEl.textContent = `ফাইল (${activeLetter.file}) রিপোজিটরিতে পাওয়া যায়নি।`;
    } else if (err && err.message === "EMPTY_BUNDLE") {
      statusEl.textContent = "ডিক্রিপ্ট করা ফাইলে কোনো ছবি বা অডিও নেই।";
    } else {
      statusEl.textContent = "সঠিক পাসওয়ার্ড নয় বা ফাইলটি ক্ষতিগ্রস্ত।";
    }
  } finally {
    unlockBtn.disabled = false;
  }
});

discoverLetters();
