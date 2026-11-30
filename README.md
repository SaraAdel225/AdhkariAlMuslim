<div align="center">

# Adhkar Al-Muslim · أذكار المسلم

**Daily adhkar, prayer times and the adhan in one place, with all of your data kept on your device.**

### [🌐 Live demo — adhkarialmuslim.vercel.app](https://adhkarialmuslim.vercel.app)

<img src="docs/cover.png" alt="Adhkar Al-Muslim" width="520">

React 18 · PWA · Works offline · Arabic / English

</div>

---

## Overview

Adhkar Al-Muslim is an Arabic-first web app with the complete **Hisn al-Muslim** collection of adhkar, with audio and counters. It also includes daily tools for Muslims:

- Prayer times and the adhan
- Qibla compass
- Tasbeeh counter
- Adhkar suggested for how you feel
- A private journal

The app has no sign-up, no backend and no database: everything a user saves stays in their own browser. It installs as an app (PWA) and works offline after the first visit.

## Features

| Feature | Description |
| --- | --- |
| 📖 Adhkar | All 132 Hisn al-Muslim categories, each on its own page with a readable URL (`/adhkar/morning`). A counter saves your progress and resets each day |
| 🌅 Morning & evening | Switch between morning and evening adhkar. Morning wording changes to its evening form automatically |
| 🔊 Audio | Play any dhikr or the whole category in a row, and save a category's audio for offline use |
| 🔍 Search | Full-text search inside the adhkar, ignoring tashkeel and differences in how hamza and similar letters are written |
| ⭐ Favorites | Save categories and individual adhkar to a single page |
| 📿 Tasbeeh | Targets of 33, 100 or 1000, or no limit, with light haptic feedback |
| 🕌 Prayer times | Times by city or device location, with a countdown to the next prayer and the Hijri date |
| 📢 Adhan | Four muezzin voices, a dedicated Fajr adhan, and an on/off switch for each prayer |
| 🧭 Qibla | Compass direction to the Kaaba on mobile, plus the distance to Makkah |
| 💭 Wird for your mood | Pick how you feel (anxious, seeking calm, sad, starting your day, seeking forgiveness) and get authentic adhkar from Hisn al-Muslim, each one with its source |
| 🤍 Between you and Allah | A private daily journal for a blessing, a dua, repentance and a good deed, with optional passcode encryption |
| 📊 My stats | Current and best streaks, plus the last 14 days |
| ✨ More | The 99 Names of Allah, Hijri occasions, your own custom adhkar, a dhikr of the day, sharing a dhikr as an image, light, dark and warm night-reading themes, and reminders |

## Tech stack

- **React 18** on **Create React App 5**
- No router, UI or state-management libraries. Routing, settings and the PWA layer are written from scratch in the project
- **Font Awesome** for icons
- **Web APIs**:

  | API | Used for |
  | --- | --- |
  | Service Worker + Cache API | Working offline |
  | Notifications | Reminders |
  | Web Crypto (PBKDF2 + AES-GCM) | Encrypting the journal |
  | Geolocation | Prayer times by location |
  | DeviceOrientation | The Qibla compass |
  | Canvas | Sharing a dhikr as an image |
  | Intl (Umm al-Qura calendar) | Hijri dates |

- **[AlAdhan API](https://aladhan.com/prayer-times-api)** for prayer times, the only external service the app calls
- **Google Fonts**: Cairo, Amiri, Noto Naskh Arabic, Scheherazade New
- **Vercel** for hosting ([adhkarialmuslim.vercel.app](https://adhkarialmuslim.vercel.app))

## Getting started

```bash
git clone https://github.com/SaraAdel225/AdhkariAlMuslim.git
cd AdhkariAlMuslim
npm install
npm start          # http://localhost:3000
npm run build      # production build in /build
```

> The service worker and offline support only run in the production build, not in `npm start`.

## Project structure

```
docs/          cover.png (README image)
public/
  sw.js · manifest.json · icons/ · audio/ (adhkar audio) · audio/adhan/
src/
  App.js · router.js · index.css
  data/        categoriesEn.js · names.js · moods.js
  utils/       adhkar.js · storage.js · settings.js · i18n.js · hijri.js · shareImage.js · journal.js
  Component/   Navbar · Home · Adhkari (list, reader + adhkar.json) · Prayer · Qibla · Tasbeeh
               Favorites · Stats · Names · Occasions · MyAdhkar · Wird · Journal · Settings · Footer
vercel.json    serves index.html for every route + no-cache for sw.js
```

## Routes

| Path | Page |
| --- | --- |
| `/` | Home |
| `/adhkar` · `/adhkar/:slug` | All categories · a single category (e.g. `morning`, `evening`, `sleep`, `after-prayer`) |
| `/prayer` · `/qibla` · `/tasbeeh` | Prayer times · Qibla · Tasbeeh |
| `/wird` · `/wird/:mood` | Wird for your mood (`anxious`, `calm`, `sad`, `morning`, `repent`) |
| `/journal` | Between you and Allah (private journal) |
| `/favorites` · `/stats` · `/names` · `/occasions` · `/my-adhkar` · `/settings` | Other pages |

## Privacy

- Everything a user saves (progress, favorites, settings, journal) is kept in `localStorage` on their own device.
- With a passcode set, the journal is encrypted with **AES-GCM 256**. The key is derived from the passcode with **PBKDF2** (SHA-256, 250,000 iterations). The passcode itself is never stored.
- The only request that leaves the device is the prayer-times request to AlAdhan. It contains just the city or the coordinates.

## Deploying to Vercel

1. Push the project to GitHub.
2. In Vercel: **Add New → Project**, then pick the repository.
3. Vercel detects Create React App automatically. Click **Deploy**.

`vercel.json` is already set up, so links like `/adhkar/morning` open directly without a 404.

## Sources & credits

- Adhkar texts and their hadith references come from **Hisn al-Muslim** by Sheikh Sa'id ibn Wahf al-Qahtani.
- The sources in "Wird for your mood" follow Hisn al-Muslim's references. Any dhikr with a disputed chain of narration was left out.
- The adhan recordings come from [abodehq/Athan-MP3](https://github.com/abodehq/Athan-MP3).

---

<div align="center">

Made by **Sara Adel**

</div>
