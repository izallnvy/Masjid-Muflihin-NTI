// ========== JADWAL SHOLAT API ==========
// Konfigurasi lokasi (bisa diubah sesuai kota)
const CITY_ID = "0503"; // Kode untuk Makassar (lihat daftar di bawah)
const IQOMAH_DELAY = 15; // Delay iqomah dalam menit setelah adzan

// Daftar kode kota di Indonesia:
// 0101: Banda Aceh, 0201: Medan, 0301: Padang, 0401: Pekanbaru
// 0501: Jambi, 0502: Palembang, 0503: Makassar, 0601: Lampung
// 1101: Jakarta, 1201: Bandung, 1301: Semarang, 1401: Yogyakarta
// 1501: Surabaya, 1601: Denpasar, dan lainnya

let prayerTimesData = {};

// Fungsi untuk mengambil jadwal sholat dari API
async function fetchPrayerTimes() {
  try {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    // API dari Kementerian Agama RI
    const apiUrl = `https://api.myquran.com/v2/sholat/jadwal/${CITY_ID}/${year}/${month}/${day}`;

    const response = await fetch(apiUrl);
    const data = await response.json();

    if (data.status && data.data && data.data.jadwal) {
      const jadwal = data.data.jadwal;
      prayerTimesData = {
        fajr: jadwal.subuh,
        dhuhr: jadwal.dzuhur,
        asr: jadwal.ashar,
        maghrib: jadwal.maghrib,
        isha: jadwal.isya,
      };

      updatePrayerTimesDisplay();
      updateDateDisplay(data.data);
    } else {
      throw new Error("Data tidak valid");
    }
  } catch (error) {
    console.error("Error fetching prayer times:", error);
    // Fallback ke jadwal default jika API gagal
    setDefaultPrayerTimes();
  }
}

// Fungsi untuk menampilkan jadwal di tabel
function updatePrayerTimesDisplay() {
  // Update waktu adzan
  document.getElementById("fajr-time").textContent = prayerTimesData.fajr;
  document.getElementById("dhuhr-time").textContent = prayerTimesData.dhuhr;
  document.getElementById("asr-time").textContent = prayerTimesData.asr;
  document.getElementById("maghrib-time").textContent = prayerTimesData.maghrib;
  document.getElementById("isha-time").textContent = prayerTimesData.isha;

  // Hitung dan update waktu iqomah (adzan + delay)
  document.getElementById("fajr-iqomah").textContent = addMinutes(
    prayerTimesData.fajr,
    IQOMAH_DELAY
  );
  document.getElementById("dhuhr-iqomah").textContent = addMinutes(
    prayerTimesData.dhuhr,
    IQOMAH_DELAY
  );
  document.getElementById("asr-iqomah").textContent = addMinutes(
    prayerTimesData.asr,
    IQOMAH_DELAY
  );
  document.getElementById("maghrib-iqomah").textContent = addMinutes(
    prayerTimesData.maghrib,
    10
  ); // Maghrib lebih cepat
  document.getElementById("isha-iqomah").textContent = addMinutes(
    prayerTimesData.isha,
    IQOMAH_DELAY
  );

  // Highlight waktu sholat yang aktif
  highlightCurrentPrayer();

  // Update info sholat berikutnya
  updateNextPrayerInfo();
}

// Fungsi untuk menambahkan menit ke waktu
function addMinutes(time, minutes) {
  const [hours, mins] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, mins + minutes);
  return date.toTimeString().slice(0, 5);
}

// Fungsi untuk update tanggal
function updateDateDisplay(data) {
  const options = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  };
  const dateStr = new Date().toLocaleDateString("id-ID", options);

  document.getElementById("schedule-date").textContent = `📅 ${dateStr}`;

  if (data.lokasi) {
    document.getElementById(
      "schedule-location"
    ).textContent = `📍 ${data.lokasi}`;
  }
}

// Fungsi untuk highlight waktu sholat yang sedang aktif
function highlightCurrentPrayer() {
  const now = new Date();
  const currentTime = now.getHours() * 60 + now.getMinutes();

  const prayers = [
    { name: "fajr", time: prayerTimesData.fajr, element: 0 },
    { name: "dhuhr", time: prayerTimesData.dhuhr, element: 1 },
    { name: "asr", time: prayerTimesData.asr, element: 2 },
    { name: "maghrib", time: prayerTimesData.maghrib, element: 3 },
    { name: "isha", time: prayerTimesData.isha, element: 4 },
  ];

  const rows = document.querySelectorAll("#prayer-times-body tr");

  // Remove all active classes first
  rows.forEach((row) => row.classList.remove("active-prayer"));

  for (let i = 0; i < prayers.length; i++) {
    const prayer = prayers[i];
    const nextPrayer = prayers[i + 1];

    const [hours, mins] = prayer.time.split(":").map(Number);
    const prayerTime = hours * 60 + mins;

    let nextPrayerTime;
    if (nextPrayer) {
      const [nextHours, nextMins] = nextPrayer.time.split(":").map(Number);
      nextPrayerTime = nextHours * 60 + nextMins;
    } else {
      nextPrayerTime = 24 * 60; // End of day
    }

    if (currentTime >= prayerTime && currentTime < nextPrayerTime) {
      rows[prayer.element].classList.add("active-prayer");
      break;
    }
  }
}

// Fungsi untuk update info sholat berikutnya
function updateNextPrayerInfo() {
  const now = new Date();
  const currentTime = now.getHours() * 60 + now.getMinutes();

  const prayers = [
    { name: "Subuh", time: prayerTimesData.fajr },
    { name: "Dzuhur", time: prayerTimesData.dhuhr },
    { name: "Ashar", time: prayerTimesData.asr },
    { name: "Maghrib", time: prayerTimesData.maghrib },
    { name: "Isya", time: prayerTimesData.isha },
  ];

  let nextPrayer = null;
  let timeUntil = "";

  for (const prayer of prayers) {
    const [hours, mins] = prayer.time.split(":").map(Number);
    const prayerTime = hours * 60 + mins;

    if (prayerTime > currentTime) {
      nextPrayer = prayer;
      const diff = prayerTime - currentTime;
      const hoursLeft = Math.floor(diff / 60);
      const minsLeft = diff % 60;

      if (hoursLeft > 0) {
        timeUntil = `${hoursLeft} jam ${minsLeft} menit`;
      } else {
        timeUntil = `${minsLeft} menit`;
      }
      break;
    }
  }

  if (nextPrayer) {
    document.getElementById(
      "next-prayer-info"
    ).textContent = `⏰ Waktu sholat berikutnya: ${nextPrayer.name} dalam ${timeUntil} (${nextPrayer.time})`;
  } else {
    document.getElementById(
      "next-prayer-info"
    ).textContent = `⏰ Waktu sholat berikutnya: Subuh besok (${prayerTimesData.fajr})`;
  }
}

// Fallback jika API gagal
function setDefaultPrayerTimes() {
  prayerTimesData = {
    fajr: "04:30",
    dhuhr: "12:00",
    asr: "15:15",
    maghrib: "18:05",
    isha: "19:15",
  };
  updatePrayerTimesDisplay();

  const now = new Date();
  const options = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  };
  document.getElementById(
    "schedule-date"
  ).textContent = `📅 ${now.toLocaleDateString("id-ID", options)}`;
}

// Update setiap menit
setInterval(() => {
  highlightCurrentPrayer();
  updateNextPrayerInfo();
}, 60000); // Update setiap 1 menit

// Load jadwal saat halaman dibuka
fetchPrayerTimes();

// Refresh jadwal setiap jam
setInterval(fetchPrayerTimes, 3600000); // Update setiap 1 jam

// ========== NAVIGATION & UI ==========
// Toggle class active untuk hamburger menu
const navbarNav = document.querySelector(".navbar-nav");
const hm = document.querySelector("#hamburger-menu");

// ketika hamburger menu di klik
hm.onclick = (e) => {
  navbarNav.classList.toggle("active");
  e.preventDefault();
};

// Klik di luar elemen
document.addEventListener("click", function (e) {
  if (!hm.contains(e.target) && !navbarNav.contains(e.target)) {
    navbarNav.classList.remove("active");
  }
});

// Smooth scroll for navigation links
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", function (e) {
    const href = this.getAttribute("href");
    if (href !== "#") {
      e.preventDefault();
      navbarNav.classList.remove("active");

      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({
          behavior: "smooth",
        });
      }
    }
  });
});

// Form submission handler
const contactForm = document.querySelector(".contact form");
if (contactForm) {
  contactForm.addEventListener("submit", function (e) {
    e.preventDefault();

    // Ambil data form
    const formData = {
      nama: this.querySelector('input[type="text"]').value,
      email: this.querySelector('input[type="email"]').value,
      telp: this.querySelector('input[type="tel"]').value,
      pesan: this.querySelector("textarea").value,
    };

    // Simulasi pengiriman (bisa diganti dengan AJAX request)
    alert("Terima kasih! Pesan Anda telah dikirim.\n\nNama: " + formData.nama);

    // Reset form
    this.reset();
  });
}

// Animasi fade in saat scroll
const observerOptions = {
  threshold: 0.1,
  rootMargin: "0px 0px -50px 0px",
};

const observer = new IntersectionObserver(function (entries) {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = "1";
      entry.target.style.transform = "translateY(0)";
    }
  });
}, observerOptions);

// Observe semua activity cards
document.querySelectorAll(".activity-card").forEach((card) => {
  card.style.opacity = "0";
  card.style.transform = "translateY(20px)";
  card.style.transition = "opacity 0.6s ease, transform 0.6s ease";
  observer.observe(card);
});

// Navbar scroll effect
let lastScroll = 0;
const navbar = document.querySelector(".navbar");

window.addEventListener("scroll", () => {
  const currentScroll = window.pageYOffset;

  if (currentScroll <= 0) {
    navbar.style.boxShadow = "none";
  } else {
    navbar.style.boxShadow = "0 2px 10px rgba(0, 0, 0, 0.3)";
  }

  lastScroll = currentScroll;
});

// Active nav link berdasarkan scroll position
window.addEventListener("scroll", () => {
  let current = "";
  const sections = document.querySelectorAll("section");

  sections.forEach((section) => {
    const sectionTop = section.offsetTop;
    const sectionHeight = section.clientHeight;
    if (pageYOffset >= sectionTop - 200) {
      current = section.getAttribute("id");
    }
  });

  document.querySelectorAll(".navbar-nav a").forEach((link) => {
    link.classList.remove("active");
    if (link.getAttribute("href") === `#${current}`) {
      link.classList.add("active");
    }
  });
});
