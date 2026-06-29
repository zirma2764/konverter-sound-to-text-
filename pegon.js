/**
 * pegon.js
 * Mesin transliterasi aturan (rule-based) dari teks Latin Bahasa Sunda
 * ke aksara Arab Pegon.
 *
 * Catatan penting (ditampilkan juga ke pengguna di UI):
 * Pegon adalah sistem tulis, bukan "bahasa lain" yang punya model suara
 * sendiri. Karena belum ada mesin pengenal suara yang dilatih khusus
 * untuk Bahasa Sunda, alurnya adalah:
 *   1) Suara Sunda direkam lalu dikenali sebagai teks Latin
 *      (menggunakan model Bahasa Indonesia, karena fonemnya paling dekat)
 *   2) Teks Latin itu ditransliterasi ke Pegon dengan aturan di file ini
 * Artinya akurasi akhir bergantung pada dua tahap, dan hasil Pegon
 * sebaiknya selalu dicek ulang oleh pengguna yang paham aksara ini.
 */

(function (global) {
  // Huruf hijaiyah dasar + huruf tambahan khas Pegon Sunda/Jawa
  // (ngalagena: huruf tambahan untuk bunyi yang tak ada di Arab baku)
  const CONSONANTS = {
    // urutan dicek dari gabungan terpanjang dulu di fungsi transliterate()
    "ng": "ڠ",
    "ny": "ۑ",
    "sy": "ش",
    "kh": "خ",
    "dh": "ض",
    "th": "ط",
    "gh": "غ",
    "b": "ب",
    "c": "چ",
    "d": "د",
    "f": "ف",
    "g": "ݢ",
    "h": "ه",
    "j": "ج",
    "k": "ك",
    "l": "ل",
    "m": "م",
    "n": "ن",
    "p": "ڤ",
    "q": "ق",
    "r": "ر",
    "s": "س",
    "t": "ت",
    "v": "ۏ",
    "w": "و",
    "y": "ي",
    "z": "ز",
  };

  // Huruf untuk awalan vokal murni (tanpa konsonan di depannya) memakai alif/hamzah
  const VOWEL_CARRIER = "ا";

  // Harakat untuk vokal pendek standar
  const HARAKAT = {
    a: "َ", // fatḥah
    i: "ِ", // kasrah
    u: "ُ", // ḍammah
  };

  // Vokal khas Sunda yang tak ada di Arab baku, ditulis dengan huruf bantu
  // eu -> menggunakan wawu + sukun konvensi Pegon umum
  // e (pepet)  -> menggunakan huruf ya dengan fatḥah konvensi tertentu, disederhanakan jadi alif+fathah pendek
  // é (taling) -> menggunakan ya dengan fathah panjang
  const SPECIAL_VOWELS = {
    "eu": "ٓو", // representasi sederhana bunyi "eu" Sunda
    "é": "ي‌َ", // taling, mendekati "e" tertutup
    "e": "ࢨ", // pepet, ditulis dengan tanda khas (perkiraan, perlu verifikasi ahli)
  };

  const SUKUN = "ْ";

  /**
   * Memecah kata menjadi suku-suku fonem sederhana: konsonan (atau gabungan)
   * + vokal. Ini bukan analisis linguistik penuh, melainkan pendekatan
   * praktis cukup baik untuk kata-kata umum Sunda.
   */
  function transliterateWord(word) {
    word = word.toLowerCase();
    let i = 0;
    let result = "";
    const len = word.length;

    // Cek apakah karakter di posisi i..i+n cocok salah satu kunci dari map,
    // diuji dari kunci terpanjang ke terpendek.
    function matchAt(map, str, pos) {
      const keys = Object.keys(map).sort((a, b) => b.length - a.length);
      for (const k of keys) {
        if (str.substr(pos, k.length) === k) return k;
      }
      return null;
    }

    let atWordStart = true;

    while (i < len) {
      // 1. Coba cocokkan vokal khusus Sunda dulu (eu, é, e) jika di awal suku kata
      const specialVowelKey = matchAt(SPECIAL_VOWELS, word, i);
      const consonantKey = matchAt(CONSONANTS, word, i);
      const plainVowelChar = "aiu".includes(word[i]) ? word[i] : null;

      if (consonantKey) {
        // Ambil konsonan
        const arabicConsonant = CONSONANTS[consonantKey];
        i += consonantKey.length;

        // Lihat vokal yang menyertainya
        const nextSpecial = matchAt(SPECIAL_VOWELS, word, i);
        const nextPlain = i < len && "aiu".includes(word[i]) ? word[i] : null;

        if (nextSpecial) {
          result += arabicConsonant + SPECIAL_VOWELS[nextSpecial];
          i += nextSpecial.length;
        } else if (nextPlain) {
          result += arabicConsonant + HARAKAT[nextPlain];
          i += 1;
        } else {
          // Konsonan tanpa vokal mengikuti -> sukun (konsonan mati)
          result += arabicConsonant + SUKUN;
        }
        atWordStart = false;
        continue;
      }

      if (specialVowelKey) {
        // Vokal khusus di awal kata/suku kata tanpa konsonan -> pakai alif
        result += VOWEL_CARRIER + SPECIAL_VOWELS[specialVowelKey];
        i += specialVowelKey.length;
        atWordStart = false;
        continue;
      }

      if (plainVowelChar) {
        // Vokal murni tanpa konsonan -> alif + harakat
        result += VOWEL_CARRIER + HARAKAT[plainVowelChar];
        i += 1;
        atWordStart = false;
        continue;
      }

      // Karakter tak dikenal (angka, tanda baca, dsb) -> salin apa adanya
      result += word[i];
      i += 1;
      atWordStart = false;
    }

    return result;
  }

  /**
   * Transliterasi satu kalimat/teks Latin Sunda menjadi Pegon.
   * Mempertahankan spasi dan tanda baca dasar.
   */
  function transliterate(text) {
    if (!text) return "";
    return text
      .split(/(\s+)/) // pecah per kata, simpan spasi
      .map((token) => {
        if (/^\s+$/.test(token)) return token;
        if (token === "") return token;
        // Pisahkan tanda baca di akhir/awal token sederhana
        const match = token.match(/^([^\wéè]*)([\wéè]*)([^\wéè]*)$/i);
        if (!match) return transliterateWord(token);
        const [, pre, core, post] = match;
        if (!core) return token;
        return pre + transliterateWord(core) + post;
      })
      .join("");
  }

  global.PegonTransliterator = { transliterate };
})(typeof window !== "undefined" ? window : globalThis);
