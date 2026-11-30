# Zainab's Quran Journey

A learning-first, child-focused PWA inside NISCO at `/zain-quran/`. Version 5 is scoped only to Juz Amma (Juz 30), Surahs An-Naba (78) through An-Nas (114).

## Product experience

- Personal Quran garden dashboard with memorisation progress and daily practice goal.
- Juz Amma Surah explorer with individual Surah progress.
- One-ayah learning flow: Arabic Uthmani text, English meaning, listen, repeat, hide-and-recall practice.
- Mishary Rashid Alafasy is the fixed reciter. Verse audio streams Mishary Rashid Alafasy's ayah-by-ayah files from Quran Foundation's `verses.quran.com` audio CDN (`Alafasy/mp3`).
- Voice recording per ayah using browser MediaRecorder; recordings are saved in IndexedDB on the current device.
- Practice status is separate from memorised status. A parent or teacher must confirm memorisation after the child recites independently.
- Memorisation overview, progress garden, badges, goals and parent review area.
- No leaderboards, public profiles, advertisements, or manipulative streak pressure.

## Assessment integrity

The app does not claim AI speech recognition or automatic Tajweed grading. Self-reflection and practice tracking are not recitation assessments. Parent/teacher confirmation is required before an ayah is marked memorised. Qualified Quran teacher feedback remains important for pronunciation and Tajweed.

## Privacy

Voice recordings and progress are stored locally in the browser/device. They are not uploaded to NISCO servers. There is no cloud sync or recovery if browser data is cleared. The parent screen is not a secure login boundary; supervise the device.

## Content and audio

- Arabic Quran text and Sahih International English translation: Al Quran Cloud API.
- Individual ayah audio: EveryAyah, Alafasy_128kbps.
- Audio is streamed from the provider; NISCO does not rehost it.

## Install

Open the HTTPS NISCO Pages route `/zain-quran/` in Chrome on Android and use Install app / Add to Home Screen. First-time Quran text and audio loading require internet.

## Known limitations before wider release

- Verify audio playback on the target Android device and network.
- Verify microphone permission and saved recording playback on the target device.
- Progress and recordings are device-local; no multi-device synchronisation.
- Tajweed and recitation accuracy require a qualified human reviewer.
- Offline audio download is not implemented.
