# Happy Birthday Didi ✨

Ek interactive, multi-screen birthday surprise webpage jisme 5 alag-alag particle animations ke saath Didi ki 5 photos aati hain, saath me music aur finale memory collage bhi hai.

## Folder Structure
- `index.html` — Main webpage
- `css/style.css` — Aurora background, animations, glassmorphic cards, mobile-responsive layout
- `js/config.js` — Sabhi text, captions, photo paths, aur custom song path yahan se edit karein
- `js/particles.js` — 5 particle photo animations (`diamonds`, `hearts`, `stars`, `petals`, `butterflies`) + starfield + fireworks
- `js/music.js` — Custom MP3 player + built-in Web Audio Happy Birthday melody fallback
- `js/app.js` — Scene transitions, swipe/keyboard controls, collage
- `assets/photos/` — Apni Didi ki 5 photos (`photo1.jpg` se `photo5.jpg`)
- `assets/audio/` — Optional: apna koi MP3 gana `song.mp3` naam se rakhein

## Apni Photos & Gana Kaise Lagayein
1. `assets/photos/` me apni Didi ki 5 photos ko `photo1.jpg`, `photo2.jpg`, `photo3.jpg`, `photo4.jpg`, `photo5.jpg` naam se replace kar dein.
2. *(Optional)* Agar aap apna pasandida gana chalana chahte hain, toh MP3 file ko `assets/audio/song.mp3` naam se save kar dein. Agar file nahi hogi toh built-in Happy Birthday music-box melody apne aap chalegi.
3. `js/config.js` me aap har photo ke neeche likhe messages aur aakhri signature (`finaleSign`) apni pasand se edit kar sakte hain.

## GitHub Pages Par Deploy Kaise Karein
1. GitHub par ek naya public repository banayein (jaise `didi-birthday`).
2. Iss poore folder ki files ko repository me upload/push kar dein.
3. Repository ke **Settings → Pages** me jaayein.
4. **Source** me `Deploy from a branch`, branch `main` aur folder `/ (root)` select karke **Save** dabayein.
5. 1–2 minute me aapko live link mil jayega (e.g. `https://<username>.github.io/didi-birthday/`).
