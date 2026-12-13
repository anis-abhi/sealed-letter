const INDEX_URL = "./letters.json";
const PBKDF2_ITERATIONS = 250000;
const SALT_LENGTH = 16;
const IV_LENGTH = 12;

const letterListEl = document.getElementById("letter-list");
const qrBadgeEl = document.getElementById("qr-badge");
const selectedNameEl = document.getElementById("selected-letter-name");
const envelopeEl = document.getElementById("envelope");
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

function sealEnvelope(message = "Envelope sealed.") {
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
    selectedNameEl.textContent = "no letter available";
    return;
  }

  selectedNameEl.textContent = `${letterObj.label} (${letterObj.id})`;

  if (fromQr) {
    qrBadgeEl.textContent = `QR Link: ${letterObj.label}`;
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
    letterListEl.innerHTML = `<span class="status">No letters listed in letters.json yet.</span>`;
    selectLetter(null);
    return;
  }

  letters.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "letter-chip";
    btn.dataset.id = item.id;
    btn.textContent = item.label || item.id;
    btn.addEventListener("click", () => selectLetter(item, false));
    letterListEl.appendChild(btn);
  });

  const matched = preselectId ? letters.find((l) => l.id === preselectId) : null;
  selectLetter(matched || letters[0], Boolean(matched));
}

async function loadIndex() {
  const params = new URLSearchParams(window.location.search);
  const requestedId = (params.get("letter") || "").trim().toLowerCase();

  try {
    const res = await fetch(`${INDEX_URL}?v=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load letters.json");
    const data = await res.json();
    letters = Array.isArray(data)
      ? data
          .map((item) => ({
            id: String(item.id || "").trim(),
            label: String(item.label || item.id || "").trim(),
            file: String(item.file || `./${String(item.id || "").trim()}.enc`).trim()
          }))
          .filter((item) => item.id)
      : [];

    renderLetterList(requestedId);
    if (requestedId && !letters.some((l) => l.id === requestedId)) {
      statusEl.className = "status error";
      statusEl.textContent = `QR target "${requestedId}" was not found in letters.json.`;
    }
  } catch {
    statusEl.className = "status error";
    statusEl.textContent = "Could not load letters.json.";
  }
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
  toggleVisBtn.textContent = isPassword ? "Hide" : "Show";
});

lockBtn.addEventListener("click", () => sealEnvelope("Envelope sealed again."));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!activeLetter) return;

  const passphrase = passphraseInput.value;
  if (!passphrase) return;

  unlockBtn.disabled = true;
  statusEl.className = "status";
  statusEl.textContent = "Checking passphrase and breaking seal...";

  try {
    const response = await fetch(activeLetter.file, { cache: "no-store" });
    if (!response.ok) {
      throw new Error("NOT_FOUND");
    }

    const encryptedBuffer = await response.arrayBuffer();
    const bundle = await decryptBundle(encryptedBuffer, passphrase);

    if (!bundle.audioDataUrl && !bundle.photoDataUrl) {
      throw new Error("EMPTY_BUNDLE");
    }

    decryptedTitleEl.textContent = bundle.title || activeLetter.label || activeLetter.id;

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
      statusEl.textContent = `Encrypted file (${activeLetter.file}) not found in repository.`;
    } else if (err && err.message === "EMPTY_BUNDLE") {
      statusEl.textContent = "Decrypted bundle contained no photo or audio.";
    } else {
      statusEl.textContent = "That passphrase didn't unseal this envelope.";
    }
  } finally {
    unlockBtn.disabled = false;
  }
});

loadIndex();
