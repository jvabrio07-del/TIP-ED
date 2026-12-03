<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/images/t_logo_dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/images/t_logo_light.png">
    <img alt="TIP'ED Logo" src="assets/images/t_logo.png" width="160">
  </picture>

  <h1>TIP'ED</h1>
  <p><strong>Track, Identify, and Personalize Expense Diary™</strong></p>
  <p>A lightweight, privacy-first personal finance &amp; student allowance web application.</p>
</div>

---

## Overview

**TIP'ED** (*Track, Identify, and Personalize Expense Diary*) is a client-side web application converted and expanded from the original native Android app (`com.gastador.tiped`). Built with pure **HTML5, CSS3, and Vanilla JavaScript**, it helps students and everyday users organize allowances, monitor daily budgets, analyze spending habits, and build personal savings—right in any modern mobile or desktop browser without installing an APK.

All financial records and preferences are stored **100% locally** in your browser's `localStorage` with no external database or account sign-up required.

---

## Key Features

- **Personalized Onboarding & Demo Mode** — Guided setup for name, currency (`PHP`, `USD`, `EUR`), funding sources, and allowance frequency, plus an interactive 4-step app tour. *(Tip: enter `demo` as your name during onboarding to load sample transactions!)*
- **Smart Allowance Dashboard** — Real-time Current Balance, configurable spending period summaries (`Day`, `Week`, `Biweek`, `Monthly`), and Daily Budget limit alerts.
- **Quick Expense Shortcuts** — Log frequent purchases (e.g., jeep/tricycle fare, meals, mobile load) in one tap, with support for adding, deleting, and reordering up to 8 custom templates.
- **Recorded Expenses History** — Filterable transaction log by month and category (`Income`, `Food`, `Transportation`, `School Supplies`, `Load/Data`, `Entertainment`, `Other`), with full edit/delete support and an *Outside Target* option.
- **Spending Analysis & Thermal E-Receipt** — Visual weekly bar chart, category percentage breakdown, and an interactive thermal-printer **E-Receipt** generator (`Full Month`, `Weeks 1–4`, or `Custom Range`) with high-DPI **PNG download** and native sharing.
- **Ipon Tracker & Savings Simulator** — Set a personal savings goal, transfer funds between your Allowance Balance and Ipon Savings (*Add Ipon* / *Used Ipon*), and project how many weeks or months it will take to reach your target.
- **Adaptive Themes** — Seamless **Light**, **Dark**, and **System Default** themes powered by CSS custom properties and pre-paint theme initialization.

---

## Project Structure

```text
├── index.html                  # Welcome splash & 4-step onboarding
├── home.html                   # Main allowance & quick-expense dashboard
├── recorded-expenses.html      # Monthly & category-filtered transaction history
├── spending-analysis.html      # Weekly chart, category breakdown & E-Receipt modal
├── ipon-tracker.html           # Personal savings goal, logs & timeline simulator
├── settings.html               # App settings, tutorial trigger & demo controls
├── profile.html                # Profile, currency & funding preferences
├── theme.html                  # Light / Dark / System appearance selector
├── about.html                  # Application info, privacy notice & team credits
├── reset-data.html             # Full local data reset confirmation
├── css/                        # Modular stylesheets & Gold/Dark theme tokens
├── js/                         # Vanilla JS controllers & localStorage engine
└── assets/                     # Gotham & MerchantCopy fonts, SVG icons & brand logos
```

---

## Getting Started

Because TIP'ED has **zero build dependencies**, you can run it directly:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/jvabrio07-del/TIP-ED.git
   cd TIP-ED
   ```
2. **Open in browser:**
   - Launch `index.html` directly in any modern browser, **or**
   - Serve locally with VS Code **Live Server** / Python (`python -m http.server 8000`).

---

## Privacy & Disclaimer

- Your financial records stay inside your browser's local storage on your own device and are never uploaded to external servers.
- Clearing browser site data or clicking **Reset Data** in Settings permanently deletes stored records on that browser profile.
- TIP'ED is designed for personal budgeting and reference only and does not provide professional financial, banking, or investment advice. Avoid entering sensitive credentials such as PINs or bank passwords.

---

## Credits

**TEAM GASTADOR**  
*BSIS 2B — University of Camarines Norte (College of Computing and Multimedia Studies)*

- **Mago, Rae Ashlene**
- **Abordo, Jhon Lloyd**
- **Abrio, Jayvee Bryan**
- **Abrio Jr., Joven**
- **Caballero, Chester**
- **Cataroja, Hermione DeAnn**
- **De Vera, Angel Mae**

**Contact:** [jvabrio07@gmail.com](mailto:jvabrio07@gmail.com)
