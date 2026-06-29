(function () {
  "use strict";

  const langSelect = document.getElementById("langSelect");
  const pegonToggleRow = document.getElementById("pegonToggleRow");
  const pegonToggle = document.getElementById("pegonToggle");
  const recordBtn = document.getElementById("recordBtn");
  const recordStatus = document.getElementById("recordStatus");
  const resultText = document.getElementById("resultText");
  const secondaryBlock = document.getElementById("secondaryBlock");
  const secondaryLabel = document.getElementById("secondaryLabel");
  const secondaryText = document.getElementById("secondaryText");
  const langBadge = document.getElementById("langBadge");
  const copyBtn = document.getElementById("copyBtn");
  const historyList = document.getElementById("historyList");
  const unsupportedBanner = document.getElementById("unsupportedBanner");
  const installBtn = document.getElementById("installBtn");
  const inkPath = document.getElementById("inkPath");

  const LANG_LABELS = {
    "id-ID": "Indonesia",
    "su-ID-pegon": "Sunda → Pegon",
    "su-ID-latin": "Sunda (Latin)",
    "ar-SA": "Arab",
    "en-US": "Inggris",
    "ms-MY": "Melayu",
    "ja-JP": "Jepang",
    "zh-CN": "Mandarin",
    "ko-KR": "Korea",
    "fr-FR": "Prancis",
    "de-DE": "Jerman",
    "es-ES": "Spanyol",
  };

  // Mode Sunda (baik Pegon maupun Latin) menggunakan model pengenalan
  // suara Bahasa Indonesia sebagai basis, karena tidak ada model khusus
  // Sunda yang tersedia secara luas. Lihat catatan di UI.
  const RECOGNITION_LANG_MAP = {
    "su-ID-pegon": "id-ID",
    "su-ID-latin": "id-ID",
  };

  let history = [];
  let recognition = null;
  let isRecording = false;
  let finalTranscript = "";

  const SpeechRecognitionImpl =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognitionImpl) {
    unsupportedBanner.hidden = false;
    recordBtn.disabled = true;
    recordBtn.style.opacity = "0.4";
    recordBtn.style.cursor = "not-allowed";
    recordStatus.textContent = "Pengenalan suara tidak tersedia";
  }

  function updateLangUI() {
    const val = langSelect.value;
    langBadge.textContent = LANG_LABELS[val] || val;
    const isPegonMode = val === "su-ID-pegon";
    pegonToggleRow.hidden = !isPegonMode;
    resetResultDisplay();
  }

  function resetResultDisplay() {
    resultText.classList.add("empty");
    resultText.classList.remove("rtl");
    resultText.textContent = "Hasil ucapan akan muncul di sini.";
    secondaryBlock.hidden = true;
    secondaryText.textContent = "";
  }

  langSelect.addEventListener("change", updateLangUI);
  pegonToggle.addEventListener("change", () => {
    if (finalTranscript) renderResult(finalTranscript, true);
  });

  function renderResult(latinText, isFinal) {
    const val = langSelect.value;

    if (val === "su-ID-pegon") {
      const showPegon = pegonToggle.checked;
      if (showPegon) {
        const pegon = window.PegonTransliterator.transliterate(latinText);
        resultText.classList.remove("empty");
        resultText.classList.add("rtl");
        resultText.textContent = pegon;
        secondaryBlock.hidden = false;
        secondaryLabel.textContent = "Teks Latin (hasil pengenalan suara)";
        secondaryText.textContent = latinText;
      } else {
        resultText.classList.remove("empty", "rtl");
        resultText.textContent = latinText;
        secondaryBlock.hidden = true;
      }
    } else if (val === "ar-SA") {
      resultText.classList.remove("empty");
      resultText.classList.add("rtl");
      resultText.textContent = latinText;
      secondaryBlock.hidden = true;
    } else {
      resultText.classList.remove("empty", "rtl");
      resultText.textContent = latinText;
      secondaryBlock.hidden = true;
    }

    if (isFinal && latinText.trim()) {
      addToHistory(latinText, val);
    }
  }

  function addToHistory(latinText, langVal) {
    const entry = {
      time: new Date(),
      latin: latinText,
      lang: langVal,
      pegon: langVal === "su-ID-pegon"
        ? window.PegonTransliterator.transliterate(latinText)
        : null,
    };
    history.unshift(entry);
    if (history.length > 30) history.pop();
    renderHistory();
  }

  function renderHistory() {
    if (history.length === 0) {
      historyList.innerHTML = '<div class="history-empty">Belum ada riwayat. Hasil rekaman akan tersimpan di sini selama sesi berlangsung.</div>';
      return;
    }
    historyList.innerHTML = history
      .map((entry) => {
        const timeStr = entry.time.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        const displayText = entry.pegon || entry.latin;
        const rtlClass = entry.lang === "su-ID-pegon" || entry.lang === "ar-SA" ? "rtl" : "";
        return `<div class="history-item">
          <span class="h-text ${rtlClass}">${escapeHtml(displayText)}</span>
          <span class="h-time">${timeStr} · ${escapeHtml(LANG_LABELS[entry.lang] || entry.lang)}</span>
        </div>`;
      })
      .join("");
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  copyBtn.addEventListener("click", () => {
    const text = resultText.textContent;
    if (!text || resultText.classList.contains("empty")) return;
    navigator.clipboard.writeText(text).then(() => {
      const original = copyBtn.textContent;
      copyBtn.textContent = "Tersalin";
      setTimeout(() => (copyBtn.textContent = original), 1500);
    });
  });

  // --- Animasi garis tinta (visualisasi gelombang suara sederhana) ---
  let inkAnimationFrame = null;
  let audioCtx = null;
  let analyser = null;
  let micStream = null;

  function startInkAnimation() {
    const points = 60;
    function draw() {
      let d = "M0,23";
      let dataArray = null;
      if (analyser) {
        dataArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteTimeDomainData(dataArray);
      }
      for (let i = 0; i <= points; i++) {
        const x = (300 / points) * i;
        let y = 23;
        if (dataArray) {
          const idx = Math.floor((i / points) * dataArray.length);
          const v = (dataArray[idx] - 128) / 128; // -1..1
          y = 23 + v * 18;
        } else {
          y = 23 + Math.sin(i * 0.5 + Date.now() * 0.005) * 4;
        }
        d += ` L${x.toFixed(1)},${y.toFixed(1)}`;
      }
      inkPath.setAttribute("d", d);
      inkAnimationFrame = requestAnimationFrame(draw);
    }
    draw();
  }

  function stopInkAnimation() {
    if (inkAnimationFrame) cancelAnimationFrame(inkAnimationFrame);
    inkAnimationFrame = null;
    inkPath.setAttribute("d", "M0,23 L300,23");
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    if (audioCtx) {
      audioCtx.close();
      audioCtx = null;
      analyser = null;
    }
  }

  async function setupMicVisualizer() {
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(micStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
    } catch (e) {
      // Jika gagal (izin ditolak dsb), animasi tetap jalan dengan gelombang dekoratif
      analyser = null;
    }
  }

  // --- Kontrol rekam ---
  function getRecognitionLang() {
    const val = langSelect.value;
    return RECOGNITION_LANG_MAP[val] || val;
  }

  function startRecording() {
    if (!SpeechRecognitionImpl) return;

    recognition = new SpeechRecognitionImpl();
    recognition.lang = getRecognitionLang();
    recognition.continuous = true;
    recognition.interimResults = true;

    finalTranscript = "";

    recognition.onstart = () => {
      isRecording = true;
      recordBtn.classList.add("recording");
      recordStatus.textContent = "Mendengarkan… ketuk untuk berhenti";
      setupMicVisualizer();
      startInkAnimation();
    };

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcriptPiece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcriptPiece + " ";
        } else {
          interim += transcriptPiece;
        }
      }
      const combined = (finalTranscript + interim).trim();
      if (combined) {
        renderResult(combined, false);
      }
    };

    recognition.onerror = (event) => {
      recordStatus.textContent = "Terjadi kendala: " + event.error;
    };

    recognition.onend = () => {
      isRecording = false;
      recordBtn.classList.remove("recording");
      stopInkAnimation();
      if (finalTranscript.trim()) {
        recordStatus.textContent = "Ketuk untuk berbicara";
        renderResult(finalTranscript.trim(), true);
      } else {
        recordStatus.textContent = "Tidak ada suara terdeteksi";
        setTimeout(() => {
          if (!isRecording) recordStatus.textContent = "Ketuk untuk berbicara";
        }, 2000);
      }
    };

    recognition.start();
  }

  function stopRecording() {
    if (recognition) recognition.stop();
  }

  recordBtn.addEventListener("click", () => {
    if (!SpeechRecognitionImpl) return;
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  });

  // --- Install PWA prompt ---
  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.hidden = true;
  });

  window.addEventListener("appinstalled", () => {
    installBtn.hidden = true;
  });

  // --- Service worker registration ---
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {
        // Diam-diam gagal; aplikasi tetap berjalan tanpa offline cache
      });
    });
  }

  // Inisialisasi awal
  updateLangUI();
})();
