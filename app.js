const PAYLOAD_URL = "./letter.enc";
const PBKDF2_ITERATIONS = 250000;
const SALT_LENGTH = 16;
const IV_LENGTH = 12;

const form = document.getElementById("unlock-form");
const passphraseInput = document.getElementById("passphrase");
const toggleVisBtn = document.getElementById("toggle-vis");
const unlockBtn = document.getElementById("unlock-btn");
const statusEl = document.getElementById("status");
const letterCard = document.getElementById("letter-output");
const letterBody = document.getElementById("letter-body");
const lockBtn = document.getElementById("lock-btn");

toggleVisBtn.addEventListener("click", () => {
  const isPassword = passphraseInput.type === "password";
  passphraseInput.type = isPassword ? "text" : "password";
  toggleVisBtn.textContent = isPassword ? "Hide" : "Show";
});

lockBtn.addEventListener("click", () => {
  letterBody.textContent = "";
  letterCard.classList.add("hidden");
  passphraseInput.value = "";
  statusEl.className = "status";
  statusEl.textContent = "Locked.";
});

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
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
}

async function decryptPayload(buffer, passphrase) {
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

  return new TextDecoder().decode(plaintextBuffer);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const passphrase = passphraseInput.value;
  if (!passphrase) return;

  unlockBtn.disabled = true;
  statusEl.className = "status";
  statusEl.textContent = "Deriving key and unsealing...";

  try {
    const response = await fetch(PAYLOAD_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Could not load letter.enc yet.");
    }

    const encryptedBuffer = await response.arrayBuffer();
    const decryptedText = await decryptPayload(encryptedBuffer, passphrase);

    letterBody.textContent = decryptedText;
    letterCard.classList.remove("hidden");
    statusEl.textContent = "Decrypted locally.";
    passphraseInput.value = "";
  } catch (err) {
    letterBody.textContent = "";
    letterCard.classList.add("hidden");
    statusEl.className = "status error";
    statusEl.textContent =
      err.message === "Could not load letter.enc yet."
        ? "Payload not found: upload letter.enc to test decryption."
        : "Wrong passphrase or corrupted payload.";
  } finally {
    unlockBtn.disabled = false;
  }
});
