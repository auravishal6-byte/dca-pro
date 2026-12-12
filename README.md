# DCA Pro (v1.7.1)

Gemini-powered DCA course app. Koi bhi topic do, app tumhare 5 rules pe course banata hai:
20% core (Rule 1) → 14-din plan (Rule 2) → Hinglish tutor jo galat par sirf hint deta hai (Rule 3)
→ /10 rating + kya missing (Rule 4) → "9.5 banao" practice plan (Rule 5).

## App kya karta hai
- **Setup:** tumhari apni Gemini API key phone me save hoti hai (SharedPreferences), kisi server pe nahi jaati.
- **Course:** topic + level + roz ka time → Gemini 6-point 20% core aur 14-din plan banata hai.
- **Lesson:** har din simple Hinglish explanation, real example, practice task, self-check sawaal, tip.
- **Tutor:** 3 sawaal ek-ek karke. Galat jawab par sirf hint — answer kabhi nahi. Hint button bhi hai.
- **Result:** 10 me score, kya missing hai, weak areas with %, aur "9.5 banao" drills.
- **Progress:** 14-din tracker, done days, average score, weak areas — sab phone me save rehta hai.
- **Motion (v1.5):** screen me aate hi cards ek ke baad ek ubhar ke aate hain, day tiles pop hote hain, progress bars 0 se bharte hain, result ka score ring draw hota hai aur number count hota hai, music panel neeche se slide hota hai, error dialog ubhar ke aata hai. Sab transform/opacity pe chalta hai, prefers-reduced-motion respect karta hai.
- **Look (v1.4):** chunky 3D UI — cards aur buttons ubhre hue, dabane par neeche jaate hain, purple hero, green action buttons, chunky day tiles. Layout, wording aur behaviour v1.3 jaisa hi hai.

## Technical
- Kotlin nahi, plain Java + WebView (koi external dependency nahi, APK ~0.5 MB).
- UI: `assets/index.html`, `assets/app.css`, `assets/app.js` (vanilla JS, no framework).
- Native bridge: `java/com/vishal/dcapro/MainActivity.java` — `Android.http()`, `getKey/setKey`, `getState/setState`.
- Model: `gemini-2.5-flash` via `https://generativelanguage.googleapis.com/v1beta`.
- minSdk 26 (Android 8.0+), targetSdk 34. Internet permission only.

## Khud build karna ho to
1. Android SDK build-tools 34 + platform android-34 + JDK 17 chahiye.
2. `bash build.sh` (paths script ke top me hain) — aapt2 → javac → d8 → zipalign → apksigner.
3. Signing key: `keystore/dcapro.jks`, alias `dcapro`, store/key password `vishal123`.
   **Isko sambhal ke rakho** — future update isi key se sign karna padega, warna phone update reject karega.

## Limits (sach baat)
- Internet chahiye. Key ke bina app nahi chalega.
- Gemini free tier ki daily limit hai — limit aane par app "Free tier ki limit hit ho gayi" batata hai, thodi der baad phir chalega.
- Content Gemini banata hai, isliye har course thoda alag hoga. Galat content mile to "Naya course banao" se dobara banao.

## v1.1 (Dec 10, 2026)
- Model is no longer hard-coded. On startup / first failure the app calls the Gemini ListModels endpoint with your key and picks a real model that your key can use (flash models first), then caches it.
- Fallback chain if a model returns 404: tries the next usable model before giving up.
- Errors now show the real reason: HTTP status plus Google's own error message, in a readable dialog instead of a one-line toast.
- Setup screen verifies the key against ListModels and tells you which model it picked.

## v1.2 (Dec 10, 2026)
- Busy Google: on 503 / 429 / 500 / 502 / 504 / timeout the app retries the same model after a short backoff (about 1s, then 2s), then moves on to the next model your key lists, and keeps walking the list instead of stopping at the first busy model.
- The error dialog now has a "Phir try karo" button: one tap re-runs the exact same request, no retyping the topic.
- If every model is busy the app says so plainly: Google busy hai, tumhari key me problem nahi hai.
- Network timeouts tightened (15s connect / 45s read) so a dead connection fails fast instead of hanging.

## v1.3 (Dec 10, 2026)
- Background music: "Wallpaper" by Kevin MacLeod (incompetech.com), licensed under Creative Commons By Attribution 4.0. Shipped as assets/wallpaper.mp3 (mono 96 kbps, 2.6 MB).
- Music starts on its own when the app opens. It loops and keeps playing across screens.
- The control lives only on the Home screen: the round button bottom-right (green dot while playing) opens a sheet with play/pause, volume and an on/off switch. No music UI on any other screen.
- The on/off choice and the volume are saved in app state. If music is switched off it stays off on the next launch until switched back on.
- Music pauses when the app goes to the background and resumes on return if it is on (MainActivity onPause/onResume call window.__musicPause / __musicResume; WebView media autoplay is enabled with setMediaPlaybackRequiresUserGesture(false)).
- CC BY credit appears in the music sheet and in Progress > Settings.

## v1.6 (Dec 12, 2026)
- **Book flip:** jab bhi screen badalti hai, purana page kitaab ka panna jaisa Y-axis pe palat ke jata hai, kinare pe shadow ke saath. Aage jao to left, back jao to right.
- Cards, list rows, 14-din ke day tiles aur tutor ke bubbles scroll me aate hi panna khulne ki tarah khulte hain (thoda tilt se seedha, shadow ke saath). Upar scroll karke wapas neeche aao to dobara khulte hain.
- Har button dabane pe button khud halka sa palatta hai.
- Baaki sab v1.5 jaisa hi hai: layout, wording, music, tutor, progress, scores.
- Phone me "Remove animations" on ho to koi flip nahi chalta, sab turant dikhta hai.

## v1.6.1 (Dec 12, 2026)
- Fix: neeche wale cards screen pe aane se pehle hi palat rahe the. Ab flip sirf tab shuru hota hai jab card asli me screen me aa jata hai, aur off-screen card kabhi nahi palatta.
- Fix: last card (SELF-CHECK SAWAAL) adhoora palta hua atak jata tha. Ab koi card beech me nahi rukta, page poora neeche tak scroll hota hai aur sab kuch poora dikhta hai.
- Flip ab Web Animations API se chalta hai, CSS class se nahi: agar animation kisi phone pe na chale to card seedha dikhega, adhoora ya gayab nahi.
- Baaki sab v1.6 jaisa hi.

## v1.7 (Dec 12, 2026)
- 14-Din Plan screen ka naya look: har din ek numbered ribbon banner - left me gradient ribbon pe bada number (01 se 14), ribbon ka tail card ke neeche mudta hai, card white arrow shape me right taraf point karta hai.
- Har din ka apna colour, sequence me (red, orange, lime, teal, blue, violet, ... 14 tak).
- Row pe wahi purani info: din ka topic, ho gaya / aaj karna hai / baaki hai, 30 min, revision din pe "Revision + Project" chip, aaj ke din pe "Aaj" chip.
- Right side me din ke hisaab se icon; din poora ho to green tick.
- Sirf Plan screen badla. Baaki saari screens, page turn, flip aur button animation waisa hi hai.

## v1.7.1 (Dec 12, 2026)
- Naya launcher icon: green pencil jiska shaving upar mudkar bulb jaisa curl banata hai, pencil ki tip curl ke andar (filament jaisi).
- Asli Android adaptive icon - alag background aur foreground layers, 66dp safe zone ke andar, saari densities (mdpi se xxxhdpi) + anydpi-v26 XML. Purane launcher ke liye square aur round png bhi.
- App ke andar kuch nahi badla.
