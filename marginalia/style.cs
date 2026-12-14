@font-face {
  font-family: "SaeedHastolipi";
  src:
    local("Saeed Hastolipi"),
    local("SaeedHastolipi"),
    url("./fonts/SaeedHastolipi.ttf") format("truetype"),
    url("./SaeedHastolipi.ttf") format("truetype");
  font-weight: normal;
  font-style: normal;
  font-display: swap;
}

:root {
  --bg-dark: #11050a;
  --bg-card: #1b0910;
  --bg-elevated: #280f18;
  --rose-primary: #b51247;
  --rose-deep: #590621;
  --rose-accent: #fb7185;
  --cream-paper: #fcf5ec;
  --ink-light: #f8f1ee;
  --ink-muted: #cbb9c0;
  --ink-dark: #231318;
  --border-subtle: rgba(255, 255, 255, 0.12);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  min-height: 100vh;
  background: radial-gradient(circle at top, #2e0817 0%, var(--bg-dark) 65%);
  color: var(--ink-light);
  font-family: "Hind Siliguri", "Plus Jakarta Sans", sans-serif;
  line-height: 1.65;
  padding: 28px 16px 56px;
}

.page-shell {
  width: 100%;
  max-width: 480px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.archive-header {
  text-align: center;
  padding: 6px 8px 4px;
}

.eyebrow {
  font-family: "Plus Jakarta Sans", sans-serif;
  font-size: 0.72rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #f48fb1;
  margin-bottom: 6px;
}

.main-title {
  font-size: 2.1rem;
  font-weight: 700;
  color: #ffffff;
  margin-bottom: 10px;
}

.subtitle {
  font-size: 0.96rem;
  color: var(--ink-muted);
}

.card {
  background: var(--bg-card);
  border: 1px solid var(--border-subtle);
  border-radius: 20px;
  padding: 18px;
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.45);
}

.letter-selector {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.selector-label {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--ink-light);
}

.select-wrap {
  position: relative;
  width: 100%;
}

.select-wrap::after {
  content: "▾";
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: #fbcfe8;
  font-size: 1.05rem;
  pointer-events: none;
}

.letter-dropdown {
  width: 100%;
  appearance: none;
  -webkit-appearance: none;
  background: linear-gradient(135deg, #8f0e38 0%, #4d071e 100%);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 999px;
  padding: 11px 42px 11px 18px;
  font-family: "Plus Jakarta Sans", "Hind Siliguri", sans-serif;
  font-size: 0.96rem;
  font-weight: 700;
  cursor: pointer;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.letter-dropdown:hover,
.letter-dropdown:focus {
  border-color: var(--rose-accent);
  box-shadow: 0 0 0 3px rgba(251, 113, 133, 0.24);
}

.letter-dropdown option {
  background: #1c0a11;
  color: #ffffff;
}

/* Realistic Postal Envelope */
.envelope-card {
  padding: 12px;
}

.envelope-visual {
  position: relative;
  min-height: 274px;
  border-radius: 16px;
  background:
    radial-gradient(circle at 75% 22%, rgba(255, 214, 228, 0.12), transparent 48%),
    linear-gradient(155deg, #a31242 0%, #690827 52%, #430418 100%);
  border: 1px solid rgba(255, 228, 236, 0.16);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.16),
    inset 0 -18px 28px rgba(0, 0, 0, 0.35),
    0 12px 26px rgba(0, 0, 0, 0.45);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 14px 14px 16px 16px;
  transition: background 0.35s ease, padding 0.3s ease;
}

.envelope-airmail-strip {
  position: absolute;
  inset: 6px;
  border-radius: 12px;
  border: 1px dashed rgba(255, 228, 236, 0.22);
  pointer-events: none;
  transition: opacity 0.25s ease;
}

.envelope-flap {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 112px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(30, 2, 11, 0.28) 100%);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  transform-origin: top center;
  transition: transform 0.35s ease, opacity 0.25s ease;
  pointer-events: none;
}

.envelope-crease-left,
.envelope-crease-right {
  position: absolute;
  bottom: 0;
  width: 52%;
  height: 125px;
  background: rgba(0, 0, 0, 0.11);
  pointer-events: none;
  transition: opacity 0.25s ease;
}

.envelope-crease-left {
  left: 0;
  clip-path: polygon(0 100%, 0 12%, 100% 100%);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.envelope-crease-right {
  right: 0;
  clip-path: polygon(100% 100%, 100% 12%, 0 100%);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.envelope-stamp {
  position: absolute;
  top: 15px;
  right: 16px;
  border: 1.5px dashed rgba(255, 240, 245, 0.65);
  border-radius: 8px;
  padding: 5px 9px;
  text-align: center;
  font-family: "Plus Jakarta Sans", sans-serif;
  color: #ffe4ec;
  background: rgba(20, 3, 9, 0.28);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25);
  z-index: 2;
  transition: opacity 0.25s ease;
}

.envelope-stamp span {
  display: block;
  font-size: 0.58rem;
  letter-spacing: 0.16em;
  opacity: 0.9;
}

.envelope-stamp strong {
  font-size: 0.88rem;
}

.wax-seal {
  position: absolute;
  top: 84px;
  left: 50%;
  transform: translateX(-50%);
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: radial-gradient(circle at 32% 28%, #fb7185 0%, #be123c 55%, #6b0924 100%);
  box-shadow:
    0 8px 18px rgba(0, 0, 0, 0.48),
    inset 0 2px 4px rgba(255, 255, 255, 0.35),
    inset 0 -3px 6px rgba(35, 2, 12, 0.6);
  display: grid;
  place-items: center;
  z-index: 2;
  pointer-events: none;
  transition: transform 0.3s ease, opacity 0.25s ease;
}

.wax-seal-inner {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid rgba(255, 228, 236, 0.35);
  display: grid;
  place-items: center;
  color: #fff1f2;
  font-size: 1rem;
}

/* Sender & Recipient */
.envelope-addresses {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  margin-top: 118px;
}

.sender-box {
  flex: 0 0 auto;
  max-width: 26%;
  padding-top: 5px;
  border-top: 1px solid rgba(255, 240, 245, 0.32);
  color: rgba(255, 241, 246, 0.9);
}

.recipient-box {
  flex: 0 1 auto;
  max-width: 55%;
  margin-left: auto;
  margin-top: 14px;
  padding: 6px 8px;
  border-radius: 8px;
  background: rgba(18, 3, 8, 0.24);
  border: 1px solid rgba(255, 240, 245, 0.16);
  color: #fff6f9;
}

.address-heading {
  font-family: "Hind Siliguri", sans-serif;
  font-size: 0.62rem;
  font-weight: 700;
  line-height: 1.25;
  color: #fbcfe8;
  margin-bottom: 2px;
}

.sender-lines {
  font-family: "Plus Jakarta Sans", "Hind Siliguri", sans-serif;
  font-size: 0.62rem;
  line-height: 1.32;
  color: rgba(255, 241, 246, 0.9);
}

.recipient-script {
  font-family: "SaeedHastolipi", "SolaimanLipi", "Hind Siliguri", sans-serif;
  font-size: 0.62rem;
  line-height: 1.36;
  color: #fff8fa;
}

/* Unsealed State Inside Envelope */
.envelope-visual.is-open {
  background:
    linear-gradient(180deg, rgba(72, 6, 27, 0.94) 0%, rgba(44, 3, 16, 0.98) 92px, var(--cream-paper) 92px, var(--cream-paper) 100%);
  padding: 12px;
  justify-content: flex-start;
}

.envelope-visual.is-open .envelope-flap {
  transform: rotateX(165deg);
  opacity: 0.35;
}

.envelope-visual.is-open .wax-seal,
.envelope-visual.is-open .envelope-stamp,
.envelope-visual.is-open .envelope-airmail-strip,
.envelope-visual.is-open .envelope-crease-left,
.envelope-visual.is-open .envelope-crease-right,
.envelope-visual.is-open .envelope-addresses {
  display: none;
}

.inside-letter {
  position: relative;
  z-index: 4;
  background: var(--cream-paper);
  color: var(--ink-dark);
  border-radius: 14px;
  padding: 16px 14px;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.28);
  animation: slideOutPaper 0.32s ease;
}

@keyframes slideOutPaper {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.inside-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.dispatch-meta {
  font-family: "Plus Jakarta Sans", sans-serif;
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #9d174d;
  line-height: 1.35;
}

.letter-title {
  font-size: 1.45rem;
  font-weight: 700;
  color: var(--ink-dark);
  margin-top: 2px;
}

.reseal-btn {
  background: #f5e4dc;
  color: #9f1239;
  border: 1px solid rgba(159, 18, 57, 0.24);
  border-radius: 10px;
  padding: 7px 11px;
  font-family: inherit;
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.letter-body {
  font-size: 0.98rem;
  line-height: 1.78;
  margin-bottom: 14px;
  white-space: pre-line;
}

.media-block {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid rgba(35, 19, 24, 0.12);
}

.media-heading {
  font-size: 0.96rem;
  font-weight: 700;
  margin-bottom: 8px;
  color: var(--ink-dark);
}

.letter-audio {
  width: 100%;
}

.audio-hint {
  margin-top: 6px;
  font-size: 0.82rem;
  color: #9f1239;
}

.protected-media {
  position: relative;
  border-radius: 12px;
  overflow: hidden;
  background: #14090d;
  padding: 6px;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.protected-media canvas {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 8px;
  pointer-events: none;
  -webkit-user-drag: none;
}

/* Auth Card */
.auth-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.auth-title {
  font-size: 1.05rem;
  font-weight: 700;
}

.letter-badge {
  font-family: "Plus Jakarta Sans", sans-serif;
  font-size: 0.85rem;
  color: var(--ink-muted);
}

.input-row {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
}

.passphrase-input {
  flex: 1;
  min-width: 0;
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  padding: 12px 14px;
  color: #ffffff;
  font-size: 0.96rem;
  outline: none;
}

.passphrase-input:focus {
  border-color: var(--rose-accent);
}

.secondary-btn {
  background: var(--bg-elevated);
  color: var(--ink-light);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  padding: 0 16px;
  font-family: inherit;
  font-size: 0.92rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.primary-btn {
  width: 100%;
  background: linear-gradient(135deg, #c2185b 0%, #880e4f 100%);
  color: #ffffff;
  border: none;
  border-radius: 14px;
  padding: 13px 18px;
  font-family: inherit;
  font-size: 1.04rem;
  font-weight: 700;
  cursor: pointer;
  transition: opacity 0.2s ease, transform 0.15s ease;
}

.primary-btn:hover {
  opacity: 0.95;
}

.primary-btn:active {
  transform: scale(0.99);
}

.status-msg {
  margin-top: 10px;
  min-height: 22px;
  font-size: 0.9rem;
  color: #fda4af;
}

.hidden {
  display: none !important;
}
