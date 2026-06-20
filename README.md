# Smart QR Code Generator v2.0

> A **production-ready**, fully client-side QR Code Generator with a premium glassmorphism UI — no backend required.

![Version](https://img.shields.io/badge/version-2.0-6366f1?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-10b981?style=flat-square)
![HTML](https://img.shields.io/badge/HTML5-only-f43f5e?style=flat-square)
![CSS](https://img.shields.io/badge/CSS3-only-38bdf8?style=flat-square)
![JS](https://img.shields.io/badge/JavaScript-ES6+-f59e0b?style=flat-square)

---

## 🚀 Live Preview

Deploy to **Vercel** or **Netlify** with a single drag-and-drop — no build step needed.

---

## ✨ Features

| Feature | Status |
|---|---|
| Generate QR from text, URL, email, phone, WiFi | ✅ |
| QR size selector (200 / 300 / 400 px) | ✅ |
| Download QR as PNG | ✅ |
| Copy QR image to clipboard | ✅ |
| Copy input text to clipboard | ✅ |
| Loading spinner animation | ✅ |
| Recent history (last 5, localStorage) | ✅ |
| Clickable history to re-generate | ✅ |
| Delete individual / all history items | ✅ |
| Toast notification system (success, error, info, warning) | ✅ |
| Dark mode / Light mode toggle (localStorage) | ✅ |
| Character counter with colour feedback | ✅ |
| Input validation with shake animation | ✅ |
| Enter key to generate | ✅ |
| Reset / clear button | ✅ |
| Font Awesome 6 icons | ✅ |
| SVG favicon (no external file) | ✅ |
| SEO meta tags (title, description, keywords, OG) | ✅ |
| Fully responsive (mobile, tablet, desktop) | ✅ |
| Glassmorphism UI with ambient orb animations | ✅ |
| XSS-safe history rendering | ✅ |
| No backend / no build step | ✅ |

---

## 📁 File Structure

```
smart-qr-code-generator/
├── index.html   — Semantic HTML, SEO meta, CDN links
├── style.css    — Design tokens, dark/light themes, animations
├── script.js    — All application logic
└── README.md    — This file
```

---

## 🛠️ How to Run Locally

### Option 1 — Double-click (fastest)
Open `index.html` directly in any modern browser. Everything loads from CDNs.

### Option 2 — VS Code Live Server
1. Install the **Live Server** extension in VS Code.
2. Right-click `index.html` → **Open with Live Server**.
3. App opens at `http://127.0.0.1:5500`.

### Option 3 — Python HTTP Server
```bash
# Python 3
python -m http.server 8080
```
Then visit `http://localhost:8080`.

### Option 4 — Node.js `serve`
```bash
npx serve .
```

---

## ☁️ Deploy to Vercel

```bash
# Install Vercel CLI (once)
npm i -g vercel

# Deploy from project folder
vercel
```

Or drag-and-drop the folder at [vercel.com/new](https://vercel.com/new).

---

## ☁️ Deploy to Netlify

Drag-and-drop the `smart-qr-code-generator/` folder onto [netlify.com/drop](https://app.netlify.com/drop) — done in 30 seconds.

---

## 🔗 Dependencies (CDN only — no npm install)

| Library | Version | Purpose |
|---|---|---|
| [Poppins](https://fonts.google.com/specimen/Poppins) | — | Typography |
| [Font Awesome](https://fontawesome.com/) | 6.5.0 | Icons |
| [qrcode.js](https://github.com/davidshimjs/qrcodejs) | 1.0.0 | QR generation |

---

## 📱 QR Code Input Formats

| Type | Example |
|---|---|
| Website | `https://digitalheroesco.com` |
| Email | `mailto:you@example.com` |
| Phone | `+91 98765 43210` |
| WiFi | `WIFI:T:WPA;S:NetworkName;P:Password;;` |
| SMS | `SMSTO:+919876543210:Hello there` |
| Location | `geo:13.0827,80.2707` |
| Plain text | Any text up to 2000 chars |

---

## 👨‍💻 Developer

**Noor Mohamed Halith R**  
✉️ [kalithkalith606@gmail.com](mailto:kalithkalith606@gmail.com)

Built for [**Digital Heroes Co.**](https://digitalheroesco.com) ⚡

---

## 📄 License

MIT — free to use, modify, and distribute.

---

© 2026 Noor Mohamed Halith R. All rights reserved.
