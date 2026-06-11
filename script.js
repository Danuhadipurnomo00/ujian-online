let dataSoal = [];
let timerInterval = null;

// Fungsi untuk toggle input menit
function toggleTimerInput() {
    const check = document.getElementById("aktifkanTimerCheck").checked;
    document.getElementById("timerInputContainer").style.display = check ? "inline-block" : "none";
}

async function mulaiUjian() {
    const file = document.getElementById("matkulSelect").value;
    if (file === "") { alert("Pilih mata kuliah terlebih dahulu!"); return; }

    try {
        document.getElementById("ujian").innerHTML = `<h3>Memuat soal...</h3>`;
        const response = await fetch(file);
        if (!response.ok) throw new Error("File tidak ditemukan");
        
        const json = await response.json();
        
        // Perbaikan logika pengambilan data agar tidak undefined
        dataSoal = json.daftar_soal || (Array.isArray(json) ? json : []);

        if (dataSoal.length === 0) throw new Error("Data soal kosong");

        if (document.getElementById("acakSoalCheck").checked) {
            dataSoal.sort(() => Math.random() - 0.5);
        }

        document.querySelector(".setup-box").style.display = "none";
        
        if (document.getElementById("aktifkanTimerCheck").checked) {
            const menit = parseInt(document.getElementById("durasiMenit").value) || 30;
            mulaiHitungMundur(menit * 60);
        }
        
        tampilkanSoal();
    } catch (e) {
        console.error(e);
        alert("Gagal memuat soal. Pastikan format JSON benar.");
    }
}

function tampilkanSoal() {
    let html = `<div id="ujian-content">`;
    dataSoal.forEach((s, index) => {
        // PERBAIKAN: Jika s.pilihan tidak ada, kita buat objek kosong agar tidak undefined
        const pilihan = s.pilihan || { A: "Data tidak tersedia", B: "", C: "", D: "" };
        
        html += `
        <div class="soal-card">
            <h3>${index + 1}. ${s.pertanyaan}</h3>
            <div class="pilihan-container">
                ${['A','B','C','D'].map(opsi => `
                    <label class="pilihan-label">
                        <input type="radio" name="soal${index}" value="${opsi}">
                        <span>${opsi}. ${pilihan[opsi] || ""}</span>
                    </label>
                `).join('')}
            </div>
        </div>`;
    });
    
    html += `<button class="btn-finish" onclick="selesaiUjian()">Selesai & Kirim Jawaban</button></div>`;
    document.getElementById("ujian").innerHTML = html;

    // Render LaTeX setelah konten dimuat
    if (window.MathJax) MathJax.typesetPromise();
}

function selesaiUjian() {
    if (!confirm("Yakin ingin menyelesaikan ujian?")) return;

    if (timerInterval) clearInterval(timerInterval);

    const timerBanner = document.getElementById("floating-timer");
    if (timerBanner) timerBanner.remove();

    let benar = 0;
    let hasilDetail = "";

    dataSoal.forEach((s, index) => {

        const jawabanUser =
            document.querySelector(`input[name="soal${index}"]:checked`)?.value;

        const kunci =
            s.kunci_jawaban ||
            s.jawaban_benar ||
            s.jawaban;

        const pilihan = s.pilihan || {};

        const isBenar = jawabanUser === kunci;

        if (isBenar) benar++;

        hasilDetail += `
        <div class="koreksi-card ${isBenar ? 'benar' : 'salah'}">

            <span class="status-badge ${isBenar ? 'benar' : 'salah'}">
                ${isBenar ? '✓ BENAR' : '✗ SALAH'}
            </span>

            <strong>${index + 1}. ${s.pertanyaan}</strong>

            <p>
                <b>Jawaban Anda:</b><br>
                ${
                    jawabanUser
                    ? `${jawabanUser}. ${pilihan[jawabanUser]}`
                    : "Tidak dijawab"
                }
            </p>

            <p>
                <b>Jawaban Benar:</b><br>
                ${kunci}. ${pilihan[kunci]}
            </p>

            ${
                s.pembahasan
                ? `
                <div class="pembahasan-box">
                    <strong>Pembahasan:</strong><br>
                    ${s.pembahasan}
                </div>
                `
                : ""
            }

        </div>
        `;
    });

    const nilai = Math.round((benar / dataSoal.length) * 100);

    document.getElementById("ujian").innerHTML = `
    <div class="hasil-container">

        <h2>Hasil Evaluasi</h2>

        <div class="score-circle">
            ${nilai}
        </div>

        <div class="info-stats">

            <div class="stat-box">
                <span class="num">${dataSoal.length}</span>
                Total Soal
            </div>

            <div class="stat-box">
                <span class="num" style="color:green">
                    ${benar}
                </span>
                Benar
            </div>

            <div class="stat-box">
                <span class="num" style="color:red">
                    ${dataSoal.length - benar}
                </span>
                Salah
            </div>

        </div>

        <h3>Review Jawaban</h3>

        <div class="detail-review">
            ${hasilDetail}
        </div>

        <button onclick="location.reload()"
                style="width:100%;margin-top:20px">
            Ulangi Ujian
        </button>

    </div>
    `;

    if (window.MathJax) {
        MathJax.typesetPromise();
    }
}

function mulaiHitungMundur(detik) {
    let sisa = detik;
    // Bersihkan timer lama jika ada
    const oldTimer = document.getElementById("floating-timer");
    if (oldTimer) oldTimer.remove();

    const timerEl = document.createElement("div");
    timerEl.id = "floating-timer";
    timerEl.className = "timer-banner";
    document.body.appendChild(timerEl);

    timerInterval = setInterval(() => {
        sisa--;
        const m = Math.floor(sisa / 60);
        const d = sisa % 60;
        timerEl.innerHTML = `⏱️ Sisa Waktu: ${m}m ${d}d`;
        if (sisa < 60) timerEl.classList.add("warning");
        if (sisa <= 0) { 
            clearInterval(timerInterval); 
            alert("Waktu habis!"); 
            selesaiUjian(); 
        }
    }, 1000);

    
}