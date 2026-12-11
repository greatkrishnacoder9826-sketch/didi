/**
 * Easy customization file for Didi's Birthday Surprise.
 * Replace the 5 photos inside assets/photos/ (photo1.jpg .. photo5.jpg),
 * and optionally add assets/audio/song.mp3 for a custom song!
 */
window.BIRTHDAY_CONFIG = {
  // Opening screen (Screen 1)
  introTitle: "Happy Birthday",
  introSubtitle: "Meri Pyari Didi ❤️",
  introPoem: "Always Shine Like a Diamond",

  // 5 Photo screens with 5 distinct particle animations
  slides: [
    {
      photo: "assets/photos/photo1.jpg",
      effect: "diamonds",
      badge: "✦ 1 / 5 • Diamond Mosaic ✦",
      title: "Heere Si Anmol",
      caption: "Even the brightest star in the universe fades compared to you.",
      durationMs: 9500
    },
    {
      photo: "assets/photos/photo2.jpg",
      effect: "hearts",
      badge: "♥ 2 / 5 • Hearts Symphony ♥",
      title: "Sabse Pyaara Bandhan",
      caption: "Your support and your love are the greatest treasure in the world 💖",
      durationMs: 9500
    },
    {
      photo: "assets/photos/photo3.jpg",
      effect: "stars",
      badge: "★ 3 / 5 • Starlight Galaxy ★",
      title: "Dil Ki Roshni",
      caption: "This smile and sweet glance of yours always brightens my day 🌟",
      durationMs: 9500
    },
    {
      photo: "assets/photos/photo4.jpg",
      effect: "petals",
      badge: "❀ 4 / 5 • Rose Petals ❀",
      title: "Laal Rang Si Khushi",
      caption: "Just like these rose petals, may your life always stay fragrant and keep blooming 🌸",
      durationMs: 9500
    },
    {
      photo: "assets/photos/photo5.jpg",
      effect: "butterflies",
      badge: "🦋 5 / 5 • Golden Butterflies 🦋",
      title: "Meri Pyaari & Funny Didi",
      caption: "Whether you are tired and sleeping or having fun, you look the absolute best in every mood 😄🦋",
      durationMs: 9500
    }
  ],

  // Final collage screen (Screen 7)
  finaleTitle: "Hamesha Khush Raho, Didi",
  finaleMessage: "Happy Birthday DiDi",
  finaleSign: "— Aapke Chhote Bhai Ki Taraf Se ❤️",

  // Optional custom MP3 path. If missing, built-in birthday music-box melody plays automatically.
  customAudio: "assets/audio/song.mp3"
};
