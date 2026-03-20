/* ============================================================
   script.js  –  LinguaSwap Translation App  (Enhanced UI)
   ============================================================ */

/* ── Language metadata: flags + display names ────────────── */
const LANG_META = {
  auto: { flag: '🌐', name: 'Detected' },
  en:   { flag: '🇬🇧', name: 'English'    },
  fr:   { flag: '🇫🇷', name: 'French'     },
  es:   { flag: '🇪🇸', name: 'Spanish'    },
  de:   { flag: '🇩🇪', name: 'German'     },
  zh:   { flag: '🇨🇳', name: 'Chinese'    },
  ar:   { flag: '🇸🇦', name: 'Arabic'     },
  pt:   { flag: '🇵🇹', name: 'Portuguese' },
  ru:   { flag: '🇷🇺', name: 'Russian'    },
  ja:   { flag: '🇯🇵', name: 'Japanese'   },
  ko:   { flag: '🇰🇷', name: 'Korean'     },
  it:   { flag: '🇮🇹', name: 'Italian'    },
  nl:   { flag: '🇳🇱', name: 'Dutch'      },
  hi:   { flag: '🇮🇳', name: 'Hindi'      },
};

/* ── State ───────────────────────────────────────────────── */
let debounceTimer = null;
let isLight       = false;

/* ── DOM References ──────────────────────────────────────── */
const inputText    = document.getElementById('inputText');
const outputEl     = document.getElementById('outputText');
const charCount    = document.getElementById('charCount');
const wordCount    = document.getElementById('wordCount');
const progressBar  = document.getElementById('progressBar');
const translateBtn = document.getElementById('translateBtn');
const switchBtn    = document.getElementById('switchBtn');
const sourceLang   = document.getElementById('sourceLang');
const targetLang   = document.getElementById('targetLang');
const sourceFlag   = document.getElementById('sourceFlag');
const targetFlag   = document.getElementById('targetFlag');
const langBadge    = document.getElementById('langBadge');
const clearBtn     = document.getElementById('clearBtn');
const dividerArrow = document.getElementById('dividerArrow');
const themeToggle  = document.getElementById('themeToggle');
const toast        = document.getElementById('toast');
const toastIcon    = document.getElementById('toastIcon');
const toastMsg     = document.getElementById('toastMsg');

/* ── Character Counter & Progress Bar ────────────────────── */
function updateCount() {
  const len = inputText.value.length;
  const pct = (len / 500) * 100;

  charCount.textContent = `${len} / 500`;
  charCount.classList.toggle('warn', len > 400 && len <= 480);
  charCount.classList.toggle('full', len > 480);

  progressBar.style.width = pct + '%';
  progressBar.classList.toggle('warn', len > 400 && len <= 480);
  progressBar.classList.toggle('full', len > 480);

  // Show/hide clear button
  clearBtn.classList.toggle('visible', len > 0);
}

/* ── Word Count (for output) ─────────────────────────────── */
function updateWordCount(text) {
  if (!text || !text.trim()) {
    wordCount.textContent = '';
    return;
  }
  const words = text.trim().split(/\s+/).length;
  wordCount.textContent = `${words} word${words !== 1 ? 's' : ''}`;
}

/* ── Update Language Flags & Badge ───────────────────────── */
function updateLangUI() {
  const srcVal = sourceLang.value;
  const tgtVal = targetLang.value;
  sourceFlag.textContent = LANG_META[srcVal]?.flag || '🌐';
  targetFlag.textContent = LANG_META[tgtVal]?.flag || '🏳';
  langBadge.textContent  = LANG_META[tgtVal]?.name || targetLang.options[targetLang.selectedIndex].text;
}

/* ── Debounced Real-Time Translation ─────────────────────── */
function scheduleDebounce() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    if (inputText.value.trim()) translate();
  }, 700);
}

/* ── Translation API ─────────────────────────────────────── */
async function translate() {
  const q = inputText.value.trim();

  if (!q) {
    outputEl.textContent = '';
    updateWordCount('');
    return;
  }

  const src      = sourceLang.value === 'auto' ? 'autodetect' : sourceLang.value;
  const tgt      = targetLang.value;
  const langpair = src === 'autodetect' ? `autodetect|${tgt}` : `${src}|${tgt}`;

  // Loading state
  translateBtn.classList.add('loading');
  translateBtn.disabled = true;
  outputEl.classList.add('translating');
  dividerArrow.classList.remove('pulse');
  void dividerArrow.offsetWidth; // reflow to restart animation

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${encodeURIComponent(langpair)}`;
    const response = await fetch(url);

    if (!response.ok) throw new Error('Network error – check your connection.');

    const data = await response.json();

    if (data.responseStatus === 200) {
      const result = data.responseData.translatedText;
      outputEl.textContent = result;
      outputEl.classList.remove('translating');
      updateWordCount(result);
      dividerArrow.classList.add('pulse');
      setTimeout(() => dividerArrow.classList.remove('pulse'), 600);
    } else {
      throw new Error(data.responseDetails || 'Translation failed.');
    }
  } catch (err) {
    outputEl.classList.remove('translating');
    showToast(err.message, 'error', '⚠');
  } finally {
    translateBtn.classList.remove('loading');
    translateBtn.disabled = false;
  }
}

/* ── Clear Input ─────────────────────────────────────────── */
function clearInput() {
  inputText.value = '';
  outputEl.textContent = '';
  updateCount();
  updateWordCount('');
  inputText.focus();
}

/* ── Switch Languages ────────────────────────────────────── */
function switchLanguages() {
  if (sourceLang.value === 'auto') {
    showToast('Set a specific source language first.', 'info', 'ℹ');
    return;
  }

  const sv = sourceLang.value;
  const tv = targetLang.value;
  sourceLang.value = tv;
  targetLang.value = sv;

  // Swap text content
  const prevOutput = outputEl.textContent.trim();
  if (prevOutput) {
    inputText.value = prevOutput;
    outputEl.textContent = '';
    updateCount();
    updateWordCount('');
  }

  updateLangUI();

  switchBtn.classList.add('spin');
  setTimeout(() => switchBtn.classList.remove('spin'), 450);

  translate();
}

/* ── Text-to-Speech ──────────────────────────────────────── */
function speak(text, lang, btn) {
  if (!window.speechSynthesis) {
    showToast('Text-to-Speech not supported in this browser.', 'error', '⚠');
    return;
  }
  if (btn.classList.contains('playing')) {
    window.speechSynthesis.cancel();
    btn.classList.remove('playing');
    return;
  }
  window.speechSynthesis.cancel();
  const utt  = new SpeechSynthesisUtterance(text);
  utt.lang   = lang === 'auto' ? 'en' : lang;
  utt.onend  = () => btn.classList.remove('playing');
  utt.onerror = () => btn.classList.remove('playing');
  btn.classList.add('playing');
  window.speechSynthesis.speak(utt);
}

/* ── Copy to Clipboard ───────────────────────────────────── */
async function copyText(text, btn) {
  if (!text.trim()) return;
  try {
    await navigator.clipboard.writeText(text);
    btn.classList.add('copied');
    showToast('Copied to clipboard!', 'success', '✓');
    setTimeout(() => btn.classList.remove('copied'), 1800);
  } catch {
    showToast('Copy failed – clipboard access denied.', 'error', '⚠');
  }
}

/* ── Toast Notification ──────────────────────────────────── */
let toastTimer;
function showToast(message, type = '', icon = '') {
  toastIcon.textContent = icon;
  toastMsg.textContent  = message;
  toast.className = `toast show${type ? ' ' + type : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = 'toast'; }, 3000);
}

/* ── Theme Toggle ────────────────────────────────────────── */
function toggleTheme() {
  isLight = !isLight;
  document.body.classList.toggle('light', isLight);
  document.querySelector('.toggle-icon').textContent  = isLight ? '☀' : '🌙';
  document.querySelector('.toggle-label').textContent = isLight ? 'Light' : 'Dark';
}

/* ── Event Listeners ─────────────────────────────────────── */

// Input: char count + debounce
inputText.addEventListener('input', () => {
  updateCount();
  scheduleDebounce();
});

// Translate button
translateBtn.addEventListener('click', translate);

// Clear button
clearBtn.addEventListener('click', clearInput);

// Switch button
switchBtn.addEventListener('click', switchLanguages);

// Language dropdowns → update flags/badge, re-translate
sourceLang.addEventListener('change', () => { updateLangUI(); translate(); });
targetLang.addEventListener('change', () => { updateLangUI(); translate(); });

// Listen: input
document.getElementById('listenInput').addEventListener('click', function () {
  speak(inputText.value, sourceLang.value, this);
});

// Listen: output
document.getElementById('listenOutput').addEventListener('click', function () {
  const txt = outputEl.textContent.trim();
  if (txt) speak(txt, targetLang.value, this);
  else showToast('Nothing to listen to yet.', 'info', 'ℹ');
});

// Copy: input
document.getElementById('copyInput').addEventListener('click', function () {
  copyText(inputText.value, this);
});

// Copy: output
document.getElementById('copyOutput').addEventListener('click', function () {
  copyText(outputEl.textContent.trim(), this);
});

// Theme toggle
themeToggle.addEventListener('click', toggleTheme);

// Keyboard shortcut: Ctrl/Cmd + Enter to translate
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    translate();
  }
});

/* ── Init on Page Load ───────────────────────────────────── */
window.addEventListener('load', () => {
  updateCount();
  updateLangUI();
  translate();
});
