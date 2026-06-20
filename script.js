/**
 * Smart QR Code Generator v2.1 — script.js
 * Author : Noor Mohamed Halith R
 * Email  : kalithkalith606@gmail.com
 *
 * Fixes applied (v2.0 → v2.1):
 *  B1  – darkColor now correctly differs per theme
 *  B2  – timer stored as element property, not dataset string
 *  B3  – canvas.toBlob null-check + reject path added
 *  B4  – window.open fallback uses DOM API, not document.write
 *  B5  – addToHistory moved inside setTimeout success path
 *  J1  – removed unused dom.body reference
 *  J3/J4 – catch blocks use parameter (catch(e)) for older-browser compat
 *  J5  – char-count colour classes updated when history item is clicked
 *  J6  – clearHistoryBtn existence guarded with null check
 *  H6  – role="listitem" removed from JS-generated <li>
 *  A6  – delete button aria-label includes entry value
 */

'use strict';

/* ══════════════════════════════════════════════════════
   CONSTANTS & STATE
══════════════════════════════════════════════════════ */
const MAX_CHARS      = 2000;
const MAX_HISTORY    = 5;
const LS_THEME       = 'qr-theme';
const LS_HISTORY     = 'qr-history';
const TOAST_DURATION = 3500; // ms default

let qrInstance   = null;   // Current QRCode instance
let selectedSize = 300;    // Default QR pixel size
let currentTheme = 'dark'; // Tracks active theme

/* ══════════════════════════════════════════════════════
   DOM REFERENCES  (FIX J1: removed unused dom.body)
══════════════════════════════════════════════════════ */
const dom = {
  html:           document.documentElement,
  themeToggleBtn: document.getElementById('theme-toggle'),
  themeIcon:      document.getElementById('theme-icon'),
  themeLabel:     document.getElementById('theme-label'),

  textarea:       document.getElementById('qr-input'),
  charCount:      document.getElementById('char-count'),
  inlineError:    document.getElementById('error-inline'),
  copyTextBtn:    document.getElementById('copy-text-btn'),

  sizePills:      document.querySelectorAll('.size-pill'),

  generateBtn:    document.getElementById('generate-btn'),
  resetBtn:       document.getElementById('reset-btn'),

  spinner:        document.getElementById('spinner'),

  qrResult:       document.getElementById('qr-result'),
  qrContainer:    document.getElementById('qr-container'),
  downloadBtn:    document.getElementById('download-btn'),
  copyImageBtn:   document.getElementById('copy-image-btn'),

  historySection: document.getElementById('history-section'),
  historyList:    document.getElementById('history-list'),
  clearHistoryBtn: document.getElementById('clear-history-btn'),

  toastContainer: document.getElementById('toast-container'),
};

/* ══════════════════════════════════════════════════════
   TOAST NOTIFICATION SYSTEM
══════════════════════════════════════════════════════ */
const TOAST_ICONS = {
  success: '<i class="fa-solid fa-circle-check" aria-hidden="true"></i>',
  error:   '<i class="fa-solid fa-circle-xmark" aria-hidden="true"></i>',
  info:    '<i class="fa-solid fa-circle-info" aria-hidden="true"></i>',
  warning: '<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>',
};

/**
 * Show a self-dismissing toast notification.
 * @param {string} message   Plain text message (NOT inserted as HTML to avoid XSS)
 * @param {'success'|'error'|'info'|'warning'} type
 * @param {number} [duration] Auto-dismiss delay in ms
 */
function showToast(message, type = 'info', duration = TOAST_DURATION) {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.style.setProperty('--toast-duration', `${duration}ms`);
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  // Build toast children with DOM API to avoid innerHTML XSS risk
  const iconSpan = document.createElement('span');
  iconSpan.className = 'toast-icon';
  iconSpan.setAttribute('aria-hidden', 'true');
  iconSpan.innerHTML = TOAST_ICONS[type]; // icon HTML is safe (our constant)

  const bodySpan = document.createElement('span');
  bodySpan.className = 'toast-body';
  bodySpan.textContent = message; // textContent — XSS safe

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'toast-close';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
  closeBtn.addEventListener('click', () => dismissToast(toast));

  toast.append(iconSpan, bodySpan, closeBtn);
  dom.toastContainer.appendChild(toast);

  // FIX B2: store timer as element property (not dataset string) for reliable clearTimeout
  toast._timerId = setTimeout(() => dismissToast(toast), duration);
}

/**
 * Animate a toast out and remove it from the DOM.
 * @param {HTMLElement} toast
 */
function dismissToast(toast) {
  if (!toast.isConnected) return;
  clearTimeout(toast._timerId);
  toast.classList.add('exiting');
  toast.addEventListener('animationend', () => toast.remove(), { once: true });
}

/* ══════════════════════════════════════════════════════
   THEME MANAGEMENT
══════════════════════════════════════════════════════ */

/**
 * Apply a theme and persist it.
 * @param {'dark'|'light'} theme
 */
function applyTheme(theme) {
  currentTheme = theme;
  dom.html.setAttribute('data-theme', theme);
  localStorage.setItem(LS_THEME, theme);

  const isLight = theme === 'light';
  dom.themeIcon.className   = isLight ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
  dom.themeLabel.textContent = isLight ? 'Dark Mode' : 'Light Mode';
  // FIX A7: reflect toggle state via aria-pressed
  dom.themeToggleBtn.setAttribute('aria-pressed', String(isLight));

  // Re-render QR with updated colours if one already exists
  const text = dom.textarea.value.trim();
  if (qrInstance && text) {
    renderQR(text, false);
  }
}

function toggleTheme() {
  applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
}

// Initialise theme from stored preference (or default to dark)
applyTheme(localStorage.getItem(LS_THEME) === 'light' ? 'light' : 'dark');
dom.themeToggleBtn.addEventListener('click', toggleTheme);

/* ══════════════════════════════════════════════════════
   CHARACTER COUNTER
══════════════════════════════════════════════════════ */
dom.textarea.addEventListener('input', () => {
  updateCharCount(dom.textarea.value.length);
  if (dom.inlineError.textContent) clearError();
});

/**
 * Update the character counter text and colour state.
 * @param {number} len
 */
function updateCharCount(len) {
  dom.charCount.textContent = `${len} / ${MAX_CHARS}`;
  dom.charCount.classList.toggle('warn',  len >= MAX_CHARS * 0.75 && len < MAX_CHARS * 0.92);
  dom.charCount.classList.toggle('limit', len >= MAX_CHARS * 0.92);
}

/* ══════════════════════════════════════════════════════
   VALIDATION HELPERS
══════════════════════════════════════════════════════ */
function showError(message) {
  dom.inlineError.textContent = message;
  dom.textarea.classList.add('is-error');
  // Trigger reflow so the shake animation replays on repeated errors
  void dom.textarea.offsetWidth;
}

function clearError() {
  dom.inlineError.textContent = '';
  dom.textarea.classList.remove('is-error');
}

/* ══════════════════════════════════════════════════════
   SIZE SELECTOR
══════════════════════════════════════════════════════ */
dom.sizePills.forEach(pill => {
  pill.addEventListener('click', () => {
    dom.sizePills.forEach(p => {
      p.classList.remove('active');
      p.setAttribute('aria-pressed', 'false');
    });
    pill.classList.add('active');
    pill.setAttribute('aria-pressed', 'true');
    selectedSize = parseInt(pill.dataset.size, 10);

    // Re-render live QR at new size if one is showing
    const text = dom.textarea.value.trim();
    if (qrInstance && text) {
      renderQR(text, false);
    }
  });
});

/* ══════════════════════════════════════════════════════
   QR CODE GENERATION
══════════════════════════════════════════════════════ */

/** Destroy the current QR instance and empty the container. */
function destroyQR() {
  if (qrInstance) {
    try { qrInstance.clear(); } catch (e) { /* ignore if already cleared */ }
    qrInstance = null;
  }
  dom.qrContainer.innerHTML = '';
}

/**
 * Render or re-render a QR code.
 *
 * FIX B1: QR foreground colour now correctly differs per theme.
 * FIX B5: addToHistory is called only inside the success callback.
 *
 * @param {string}  text         Content to encode
 * @param {boolean} showFeedback Show spinner animation and success toast
 * @param {boolean} saveHistory  Whether to save this render to history
 */
function renderQR(text, showFeedback = true, saveHistory = false) {
  destroyQR();

  if (showFeedback) {
    dom.qrResult.classList.add('hidden');
    dom.spinner.classList.remove('hidden');
  }

  // FIX B1: distinct colours for dark vs light theme
  const colorDark  = currentTheme === 'dark' ? '#111827' : '#1e1b4b';
  const colorLight = '#ffffff';

  const delay = showFeedback ? 420 : 0;

  setTimeout(() => {
    try {
      qrInstance = new QRCode(dom.qrContainer, {
        text,
        width:        selectedSize,
        height:       selectedSize,
        colorDark,
        colorLight,
        correctLevel: QRCode.CorrectLevel.H,
      });
    } catch (e) {
      dom.spinner.classList.add('hidden');
      showError('Input too long for this size — try shorter text or a larger size.');
      showToast('QR generation failed. Try shorter text or a larger QR size.', 'error');
      return;
    }

    dom.spinner.classList.add('hidden');
    dom.qrResult.classList.remove('hidden');

    // FIX B5: only add to history after a successful render
    if (saveHistory) {
      addToHistory(text);
    }

    if (showFeedback) {
      showToast('QR code generated successfully!', 'success');
    }
  }, delay);
}

/* ── GENERATE ── */
function handleGenerate() {
  const text = dom.textarea.value.trim();
  clearError();

  if (!text) {
    showError('Please enter some text or a URL first.');
    showToast('Input is empty — enter some text or a URL.', 'error');
    dom.textarea.focus();
    return;
  }

  // Pass saveHistory=true so history is only written on confirmed success
  renderQR(text, true, true);
}

dom.generateBtn.addEventListener('click', handleGenerate);

// Enter key (no Shift) submits; Shift+Enter adds a newline
dom.textarea.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleGenerate();
  }
});

/* ── RESET ── */
dom.resetBtn.addEventListener('click', () => {
  dom.textarea.value = '';
  updateCharCount(0);
  clearError();
  destroyQR();
  dom.qrResult.classList.add('hidden');
  dom.spinner.classList.add('hidden');
  dom.textarea.focus();
  showToast('Reset complete. Ready for a new QR code.', 'info');
});

/* ══════════════════════════════════════════════════════
   COPY TEXT BUTTON
══════════════════════════════════════════════════════ */
dom.copyTextBtn.addEventListener('click', async () => {
  const text = dom.textarea.value.trim();

  if (!text) {
    showError('Nothing to copy — the input is empty.');
    showToast('Nothing to copy — input is empty.', 'warning');
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    showToast('Text copied to clipboard!', 'success', 2500);

    // Visual feedback: swap icon briefly
    const icon = dom.copyTextBtn.querySelector('i');
    icon.className = 'fa-solid fa-check';
    setTimeout(() => { icon.className = 'fa-regular fa-copy'; }, 2000);
  } catch (e) {
    // Legacy fallback (deprecated but works in older browsers)
    try {
      dom.textarea.select();
      document.execCommand('copy'); // eslint-disable-line no-deprecated
      showToast('Text copied to clipboard!', 'success', 2500);
    } catch (e2) {
      showToast('Copy failed — please select and copy the text manually.', 'error');
    }
  }
});

/* ══════════════════════════════════════════════════════
   DOWNLOAD QR AS PNG
══════════════════════════════════════════════════════ */
dom.downloadBtn.addEventListener('click', () => {
  const canvas = dom.qrContainer.querySelector('canvas');
  if (!canvas) {
    showToast('No QR code to download — generate one first.', 'warning');
    return;
  }

  // Composite onto a new padded canvas for a clean download
  const padding = 28;
  const size    = canvas.width + padding * 2;
  const out     = document.createElement('canvas');
  out.width     = size;
  out.height    = size;
  const ctx     = out.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(canvas, padding, padding);

  const ts   = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const link = document.createElement('a');
  link.download = `SmartQR-${ts}.png`;
  link.href     = out.toDataURL('image/png');
  link.click();

  showToast('QR code downloaded as PNG!', 'success');
});

/* ══════════════════════════════════════════════════════
   COPY QR IMAGE TO CLIPBOARD
   FIX B3: handle null blob + proper rejection
   FIX B4: fallback uses DOM API, not document.write
══════════════════════════════════════════════════════ */
dom.copyImageBtn.addEventListener('click', async () => {
  const canvas = dom.qrContainer.querySelector('canvas');
  if (!canvas) {
    showToast('No QR code to copy — generate one first.', 'warning');
    return;
  }

  // Try modern Clipboard API first
  if (navigator.clipboard && window.ClipboardItem) {
    try {
      // FIX B3: wrap toBlob in a promise with explicit null-check
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(b => {
          if (b) resolve(b);
          else reject(new Error('Canvas toBlob returned null'));
        }, 'image/png');
      });

      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ]);
      showToast('QR image copied to clipboard!', 'success', 2500);
      return;
    } catch (e) {
      // Fall through to fallback
    }
  }

  // FIX B4: fallback — open image in new tab using DOM API, not document.write
  const win = window.open('', '_blank');
  if (win) {
    const img = win.document.createElement('img');
    img.src   = canvas.toDataURL('image/png');
    img.alt   = 'QR Code';
    img.style.cssText = 'max-width:100%;display:block;margin:20px auto;';
    win.document.title = 'QR Code — Right-click to save/copy';
    win.document.body.style.cssText = 'margin:0;background:#fff;';
    win.document.body.appendChild(img);
    showToast('Opened in new tab — right-click the image to copy or save.', 'info');
  } else {
    showToast('Copy not supported. Use the Download button instead.', 'warning');
  }
});

/* ══════════════════════════════════════════════════════
   HISTORY MANAGEMENT
══════════════════════════════════════════════════════ */

/** Load history from localStorage (returns [] on parse error). */
function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(LS_HISTORY)) || [];
  } catch (e) {
    return [];
  }
}

/** Persist history to localStorage. */
function saveHistory(arr) {
  localStorage.setItem(LS_HISTORY, JSON.stringify(arr));
}

/**
 * Prepend a text entry to history (dedup, capped at MAX_HISTORY).
 * @param {string} text
 */
function addToHistory(text) {
  let history = loadHistory();
  // Remove duplicate
  history = history.filter(item => item.value !== text);
  // Prepend
  history.unshift({ value: text, timestamp: Date.now() });
  // Trim
  if (history.length > MAX_HISTORY) history = history.slice(0, MAX_HISTORY);
  saveHistory(history);
  renderHistory();
}

/**
 * Human-readable relative timestamp.
 * @param {number} ts  Unix ms timestamp
 * @returns {string}
 */
function relativeTime(ts) {
  const secs = Math.floor((Date.now() - ts) / 1000);
  if (secs < 5)    return 'just now';
  if (secs < 60)   return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** Detect content type for history item icon. */
function detectType(text) {
  if (/^https?:\/\//i.test(text))
    return { icon: 'fa-globe', label: 'URL' };
  if (/^mailto:/i.test(text) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text))
    return { icon: 'fa-envelope', label: 'Email' };
  if (/^tel:/i.test(text) || /^\+?[\d\s\-().]{7,}$/.test(text))
    return { icon: 'fa-phone', label: 'Phone' };
  if (/^WIFI:/i.test(text))
    return { icon: 'fa-wifi', label: 'WiFi' };
  return { icon: 'fa-font', label: 'Text' };
}

/**
 * Escape a string for safe insertion as HTML attribute value or text.
 * Prevents XSS when used in aria-label or title attributes.
 * @param {string} str
 * @returns {string}
 */
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

/** Re-render the history list UI. */
function renderHistory() {
  const history = loadHistory();

  if (!history.length) {
    dom.historySection.classList.add('hidden');
    return;
  }

  dom.historySection.classList.remove('hidden');
  dom.historyList.innerHTML = '';

  history.forEach((item, idx) => {
    const { icon } = detectType(item.value);
    const li = document.createElement('li');
    li.className = 'history-item';
    // FIX H6: role="listitem" is redundant on <li>; removed
    li.style.animationDelay = `${idx * 50}ms`;
    li.tabIndex = 0; // make keyboard focusable

    // Icon
    const iconDiv = document.createElement('div');
    iconDiv.className = 'history-item__icon';
    iconDiv.setAttribute('aria-hidden', 'true');
    iconDiv.innerHTML = `<i class="fa-solid ${icon}" aria-hidden="true"></i>`;

    // Text block
    const textDiv = document.createElement('div');
    textDiv.className = 'history-item__text';

    const valueDiv = document.createElement('div');
    valueDiv.className = 'history-item__value';
    valueDiv.title = item.value;         // native tooltip — value is safe as attr via .title
    valueDiv.textContent = item.value;   // textContent — XSS safe

    const timeDiv = document.createElement('div');
    timeDiv.className = 'history-item__time';
    timeDiv.textContent = relativeTime(item.timestamp);

    textDiv.append(valueDiv, timeDiv);

    // Delete button
    // FIX A6: aria-label includes truncated value for screen readers
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'history-item__del';
    const shortVal = item.value.length > 30
      ? item.value.slice(0, 30) + '…'
      : item.value;
    delBtn.setAttribute('aria-label', `Remove: ${shortVal}`);
    delBtn.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';

    delBtn.addEventListener('click', e => {
      e.stopPropagation(); // prevent triggering the li click
      removeHistoryItem(idx);
    });

    li.append(iconDiv, textDiv, delBtn);

    // Click / Enter on the row → load text and generate
    const loadAndGenerate = () => {
      dom.textarea.value = item.value;
      // FIX J5: also update char-count colour classes
      updateCharCount(item.value.length);
      renderQR(item.value, true, false); // don't re-save to history
      dom.textarea.focus();
    };

    li.addEventListener('click', e => {
      if (e.target.closest('.history-item__del')) return;
      loadAndGenerate();
    });

    li.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('.history-item__del')) {
        e.preventDefault();
        loadAndGenerate();
      }
    });

    dom.historyList.appendChild(li);
  });
}

/** Remove one history entry by index. */
function removeHistoryItem(idx) {
  const history = loadHistory();
  history.splice(idx, 1);
  saveHistory(history);
  renderHistory();
  showToast('History item removed.', 'info', 2000);
}

// FIX J6: guard against missing element
if (dom.clearHistoryBtn) {
  dom.clearHistoryBtn.addEventListener('click', () => {
    saveHistory([]);
    renderHistory();
    showToast('History cleared.', 'info', 2000);
  });
}

/* ══════════════════════════════════════════════════════
   INITIALISE
══════════════════════════════════════════════════════ */
(function init() {
  // Restore history panel on page load
  renderHistory();

  // Autofocus input
  dom.textarea.focus();

  // Refresh relative timestamps every 30 s
  // (re-creates list nodes — acceptable for 5 items, adds living timestamps)
  setInterval(() => {
    if (loadHistory().length) renderHistory();
  }, 30_000);
})();

/* ══════════════════════════════════════════════════════
   TIP CARD TEMPLATES
   Each card fills the textarea with a working sample,
   shows a toast, and scrolls smoothly to the generator.
══════════════════════════════════════════════════════ */

/**
 * Handle a tip-card activation (click or keyboard Enter/Space).
 * @param {HTMLElement} card  The .tip-card element
 */
function activateTipCard(card) {
  const template = card.dataset.template;
  const label    = card.dataset.label || 'Template';

  if (!template) return;

  // ── 1. Fill the textarea ──────────────────────────────
  dom.textarea.value = template;
  updateCharCount(template.length);
  clearError();

  // ── 2. Visual feedback on the card ───────────────────
  // Brief "is-active" press animation
  card.classList.add('is-active');
  setTimeout(() => card.classList.remove('is-active'), 180);

  // "is-selected" highlight that fades after a moment
  document.querySelectorAll('.tip-card').forEach(c => c.classList.remove('is-selected'));
  card.classList.add('is-selected');
  setTimeout(() => card.classList.remove('is-selected'), 1800);

  // ── 3. Toast notification ─────────────────────────────
  showToast(
    `${label} template loaded — press Generate or hit Enter!`,
    'info',
    3000
  );

  // ── 4. Smooth scroll to the glass card (generator) ───
  const glassCard = document.querySelector('.glass-card');
  if (glassCard) {
    glassCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ── 5. Focus the textarea so the user can immediately ─
  //       press Enter to generate
  dom.textarea.focus();
}

// Wire up all tip cards
document.querySelectorAll('.tip-card[data-template]').forEach(card => {
  // Mouse click
  card.addEventListener('click', () => activateTipCard(card));

  // Keyboard: Enter or Space activates (matches role="button" semantics)
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); // prevent page scroll on Space
      activateTipCard(card);
    }
  });
});

/* ══════════════════════════════════════════════════════
   COPY EMAIL BUTTON
   Copies the email address to clipboard and shows a toast.
   The email string is stored only in JS — never as visible
   "mailto:" text anywhere in the rendered UI.
══════════════════════════════════════════════════════ */
(function initCopyEmail() {
  const btn = document.getElementById('copy-email-btn');
  if (!btn) return; // guard: element must exist

  // The email address — single source of truth, kept in JS
  const EMAIL_ADDRESS = 'kalithkalith606@gmail.com';

  let resetTimer = null; // tracks icon-reset timeout

  btn.addEventListener('click', async () => {
    try {
      // Use modern Clipboard API
      await navigator.clipboard.writeText(EMAIL_ADDRESS);
      onCopySuccess();
    } catch (e) {
      // Legacy fallback: create a temporary off-screen input
      try {
        const tmp = document.createElement('input');
        tmp.value = EMAIL_ADDRESS;
        tmp.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
        document.body.appendChild(tmp);
        tmp.select();
        tmp.setSelectionRange(0, 99999); // mobile
        document.execCommand('copy');    // eslint-disable-line no-deprecated
        document.body.removeChild(tmp);
        onCopySuccess();
      } catch (e2) {
        showToast('Could not copy — please copy the address manually.', 'error');
      }
    }
  });

  /** Called after a successful copy. */
  function onCopySuccess() {
    // Toast notification (exact text as specified)
    showToast('Email address copied successfully', 'success', 2500);

    // Swap icon to checkmark with green "is-copied" state
    const icon = btn.querySelector('i');
    icon.className = 'fa-solid fa-check';
    btn.classList.add('is-copied');
    btn.setAttribute('aria-label', 'Email address copied!');

    // Reset back after 2.5 s
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      icon.className = 'fa-regular fa-copy';
      btn.classList.remove('is-copied');
      btn.setAttribute('aria-label', 'Copy email address to clipboard');
    }, 2500);
  }
})();
