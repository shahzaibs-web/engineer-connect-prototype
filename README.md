# Engineer Connect

A visual prototype of a two-sided **home-services marketplace** for urban Pakistan — connecting customers who need home repairs with verified engineers (plumbers, electricians, AC technicians, carpenters, painters, and general handymen).

Built with **React Native (Expo)** for a hackathon demo. Every screen uses hardcoded mock data — no backend, no real APIs — so the full product flow can be tapped through like a real app.

---

## Demo flow

```
Role Selector
   ├─ "I need a service"  → Login / Signup → Customer App
   └─ "I'm an engineer"   → Login / Signup → Engineer App
```

### Customer app
1. **Home** — greeting, active-job banner with live status, 6-trade grid, recent jobs
2. **AI Triage Chat** — AI asks diagnostic questions; messages stream in one by one, then a job brief slides up
3. **Job Tracking** — live map with engineer pin (pulsing), status stepper, ETA, call/chat
4. **Engineer Profile** — bottom-sheet with rating, stats, bio, reviews
5. **Payment** — price breakdown, JazzCash / Easypaisa selection
6. **Rating** — animated star rating, quick-tag chips, review submission

### Engineer app
1. **Dashboard** — online/offline availability toggle (glowing pulse), earnings, rating, active job
2. **Incoming Job Alert** — full-screen takeover with a live 45-second countdown ring
3. **Active Job** — customer info, status flow (Arrived → Started → Complete), completion-photo upload
4. **Earnings** — Today / Week / Month tabs, animated totals, SVG bar chart, transactions, withdraw

### Auth & onboarding
- Login and Signup screens, role-aware (purple for customers, green for engineers)
- Engineer onboarding captures CNIC, trade, experience, city, address, and document uploads (visual)

---

## Tech stack

- **Expo SDK 54** / React Native 0.81 / React 19
- **React Navigation** — native stack + bottom tabs
- **react-native-svg** — earnings bar chart
- **react-native-countdown-circle-timer** — job-alert timer
- **@expo/vector-icons** — iconography
- Custom dark design system (`src/theme`) and reusable components

---

## Getting started

**Prerequisites:** Node.js 18+, the **Expo Go** app on your phone (iOS/Android).

```bash
git clone https://github.com/shahzaibs-web/engineer-connect-prototype.git
cd engineer-connect-prototype
npm install
npx expo start
```

Scan the QR code with the **Camera app** (iPhone) or the **Expo Go app** (Android). Phone and computer must be on the same Wi-Fi.

To share with people on other networks:

```bash
npx expo start --tunnel
```

> **macOS note:** if Metro crashes with `EMFILE: too many open files`, install Watchman (`brew install watchman`) or raise the limit with `ulimit -n 65536` before `npx expo start`.

---

## Project structure

```
src/
├── theme/            Design tokens (colors, spacing, radius)
├── mock/             All hardcoded demo data
├── components/       Reusable UI (VerifiedBadge, StarRating, StatusChip,
│                     TradeIcon, PrimaryButton, EngineerCard, …)
├── navigation/       Root / Customer / Engineer navigators
└── screens/
    ├── auth/         Login, Signup
    ├── customer/     Home, Triage, Tracking, Profile, Payment, Rating
    └── engineer/     Dashboard, Job Alert, Active Job, Earnings, Profile
```

---

## Notes

- This is a **prototype** for demonstration. There is no authentication, persistence, or backend — all data is static mock data.
- Designed to look and feel production-quality so the product vision is clear to judges and investors.
