# Zainab's Quran Journey

A private, mobile-first PWA inside the NISCO Cloudflare Pages site at `/zain-quran/`. This release is intentionally limited to Juz Amma (Juz 30), Surahs An-Naba (78) through An-Nas (114).

## Learning experience

- Arabic Uthmani Quran text and English Sahih International translation.
- Mishary Rashid Alafasy is the only configured reciter.
- Surah and verse navigation, verse playback using available MP3Quran ayah timing metadata, and repeat.
- Verse-by-verse voice recording with MediaRecorder; recordings are stored locally in IndexedDB on the device and are not uploaded to NISCO.
- Practice checklists, self-reflection, daily practice goal, streak, progress and achievement garden.
- Parent view for progress and local recording deletion.
- Installable PWA shell and cached Juz Amma text after first successful load.

## Assessment limits and child safety

The app does not claim automated speech recognition or automated tajweed grading. Its checklists are self-reflection prompts; a parent or qualified Quran teacher should verify pronunciation, tajweed and memorisation. Recordings stay in the current browser/device. There is no login, public profile, leaderboard, advertising, or remote recording upload. Parent controls are a convenience screen, not a password-protected account boundary; supervise access to the device.

## Content sources

- Quran text and Sahih International translation: Al Quran Cloud API.
- Reciter catalogue, audio URLs and available verse timings: MP3Quran API.
- The app streams provider audio and does not rehost Quran or recitation files. Availability and timing metadata depend on provider service and terms.

## Deploy and install

The app is a static directory in the NISCO repository. The existing Cloudflare Pages project serves it at `/zain-quran/` when the repository's production branch is deployed. Open the path over HTTPS in Chrome on Android and choose Install app / Add to Home Screen.

## Known limitations

- First content load and reciter catalogue lookup require internet access.
- Offline shell and Quran text cache after a successful online load. Recitation audio offline caching is not yet implemented.
- Ayah-level audio seek depends on MP3Quran timing metadata. If timings are absent, the audio player starts the complete Surah instead.
- Recording requires HTTPS, browser microphone permission, and MediaRecorder support.
- Learning progress and recordings are device-local; there is no cloud sync or backup.
