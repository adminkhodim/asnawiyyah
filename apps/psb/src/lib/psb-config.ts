export const PSB_CONFIG = {
  siteUrl: "https://psb.asnawiyyah.or.id",
  mainSiteUrl: "https://asnawiyyah.or.id",
  ppdbUrl: "https://www.asnawiyyah.or.id/ppdb/",
  academicYear: "2027/2028",
  academicYearSlug: "2027-2028",
  waveStartLabel: "1 Januari 2027",
  waveStartIso: "2027-01-01T00:00:00+07:00",
  waveEndLabel: "Sampai Kuota Penuh",
  whatsappNumber: "628112787866",
  whatsappDisplay: "0811-2787-866",
  brosurPdfUrl:
    process.env.NEXT_PUBLIC_BROSUR_PDF_URL ||
    "https://asnawiyyah.or.id/layanan",
  address: "Desa Pilangwetan, Kec. Kebonagung, Kab. Demak, Jawa Tengah",
  serviceHours: "Sabtu – Kamis, 08.00 – 16.00 WIB",
  establishedYear: "1981",
  social: {
    instagram: "https://www.instagram.com/pptqasnawiyyah",
    youtube: "https://www.youtube.com/@pptqasnawiyyah",
    facebook: "https://www.facebook.com/pptqasnawiyyah",
  },
} as const;

export function buildWaUrl(message: string): string {
  return `https://wa.me/${PSB_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    message
  )}`;
}

export interface ProgramItem {
  id: string;
  badge: string;
  badgeClass: string;
  title: string;
  audience: string;
  desc: string;
  image?: string;
  points: string[];
  detailUrl: string;
}

export const DEFAULT_PROGRAMS: ProgramItem[] = [
  {
    id: "sd-islam-unggulan",
    badge: "Anak-anak",
    badgeClass: "bg-sky-600 text-white",
    title: "SD Islam Unggulan Asnawiyyah",
    audience: "Usia 6 – 12 Tahun",
    desc: "Pendidikan Sekolah Dasar Islam Unggulan yang memadukan kurikulum nasional dan pendidikan religi berbasis nilai-nilai Al-Qur'an.",
    points: [
      "Kurikulum Merdeka",
      "Metode membaca Qiroati",
      "Program Tahfidz 30 Juz",
    ],
    detailUrl: "https://asnawiyyah.or.id/pendidikan/sd-islam-unggulan",
  },
  {
    id: "tahfidz-anak",
    badge: "Anak-anak",
    badgeClass: "bg-emerald-600 text-white",
    title: "Pesantren Tahfidz Anak",
    audience: "Usia 6 – 12 Tahun",
    desc: "Program khusus hafalan Al-Qur'an untuk anak-anak dengan metode ramah anak, terarah, dan penuh pendampingan.",
    points: [
      "Metode Muri-Q & Tajwid Aisyah",
      "Target 30 Juz Mutqin Usia Belia",
      "Pendampingan Pengasuh 24 Jam",
    ],
    detailUrl: "https://asnawiyyah.or.id/pendidikan/tahfidz-anak",
  },
  {
    id: "dewasa-putra",
    badge: "Dewasa Putra",
    badgeClass: "bg-slate-800 text-white",
    title: "Pesantren Dewasa Putra",
    audience: "Lulusan SMA / Umum",
    desc: "Program intensif tahfidz Al-Qur'an dan pendalaman kitab kuning untuk santri dewasa putra di lingkungan bebas gadget.",
    points: [
      "Kombinasi Tahfidz & Dirasah Islamiyah",
      "Sanad Al-Qur'an s/d Rasulullah SAW",
      "Lingkungan Kondusif & Bebas Gadget",
    ],
    detailUrl: "https://asnawiyyah.or.id/pendidikan/dewasa-putra",
  },
  {
    id: "dewasa-putri",
    badge: "Dewasa Putri",
    badgeClass: "bg-purple-700 text-white",
    title: "Pesantren Dewasa Putri",
    audience: "Lulusan SMA / Umum",
    desc: "Program intensif tahfidz Al-Qur'an dan fiqih wanita untuk santri dewasa putri dengan privasi dan keamanan terjaga.",
    points: [
      "Sanad keilmuan yang Unggul dan Jelas",
      "Integrasi Pendidikan Al-Qur'an dan Formal",
      "Privasi & Keamanan Terjaga",
    ],
    detailUrl: "https://asnawiyyah.or.id/pendidikan/dewasa-putri",
  },
];

export const KEUNGGULAN_LIST = [
  {
    title: "Sanad Al-Qur'an Bersambung",
    desc: "Setoran hafalan dibimbing langsung oleh asatidz dan muhafiz bersanad dengan sistem evaluasi mutaba'ah terukur.",
  },
  {
    title: "Kurikulum Terpadu & Berimbang",
    desc: "Memadukan Tahfidzul Qur'an, kajian kitab kuning (dirasah Islamiyah), serta pendidikan formal unggulan.",
  },
  {
    title: "Pembinaan Adab & Akhlak 24 Jam",
    desc: "Pendampingan intensif dalam keseharian asrama untuk membentuk karakter disiplin, mandiri, dan berakhlakul karimah.",
  },
  {
    title: "Lingkungan Kondusif & Terpantau",
    desc: "Suasana pesantren yang tenang, bersih, dan terdukung layanan digital wali santri untuk memantau perkembangan.",
  },
] as const;

export const ALUR_PENDAFTARAN = [
  {
    step: "01",
    title: "Isi Formulir Online",
    desc: "Klik tombol Daftar Sekarang lalu lengkapi data calon santri, program pilihan, dan nomor WhatsApp aktif wali di portal PPDB.",
  },
  {
    step: "02",
    title: "Konfirmasi ke Panitia",
    desc: "Kirim pesan konfirmasi ke WhatsApp panitia PSB untuk verifikasi awal dan arahan berkas.",
  },
  {
    step: "03",
    title: "Verifikasi & Seleksi",
    desc: "Serahkan berkas sesuai brosur resmi dan ikuti sesi tes/wawancara sesuai jadwal dari panitia.",
  },
  {
    step: "04",
    title: "Pengumuman & Daftar Ulang",
    desc: "Pantau hasil seleksi di portal PPDB menggunakan NISN, lalu selesaikan daftar ulang.",
  },
] as const;

export const RINGKASAN_BIAYA = [
  {
    komponen: "Biaya Pendaftaran",
    keterangan: "Administrasi awal saat mendaftar",
    nominal: "Tertera di Brosur PDF",
  },
  {
    komponen: "Daftar Ulang & Pengembangan",
    keterangan: "Dibayarkan setelah dinyatakan diterima",
    nominal: "Rincian Lengkap di Brosur",
  },
  {
    komponen: "Syahriah / SPP Bulanan",
    keterangan: "Mencakup pendidikan, asrama & makan (sesuai program)",
    nominal: "Rincian per Program di Brosur",
  },
  {
    komponen: "Perlengkapan & Seragam",
    keterangan: "Menyesuaikan jenjang putra / putri",
    nominal: "Rincian Lengkap di Brosur",
  },
] as const;

export const SYARAT_RINGKAS = [
  "Mengisi formulir pendaftaran online PSB 2027/2028",
  "Fotokopi Kartu Keluarga (KK) & Akta Kelahiran calon santri",
  "Fotokopi KTP Orang Tua / Wali santri",
  "Pas foto berwarna terbaru sesuai ketentuan brosur",
  "Fotokopi Ijazah / Surat Keterangan Lulus / Rapor terakhir (bila ada)",
  "Kelengkapan berkas tambahan per jenjang tercantum di Brosur PDF",
] as const;

export const FAQ_LIST = [
  {
    q: "Kapan pendaftaran PSB 2027/2028 dibuka dan sampai kapan?",
    a: "Pendaftaran dibuka mulai tanggal 1 Januari 2027 dan akan ditutup otomatis apabila kuota santri baru telah terpenuhi. Kami menyarankan calon wali santri mendaftar lebih awal.",
  },
  {
    q: "Program apa saja yang dibuka pada tahun ajaran 2027/2028?",
    a: "Program yang dibuka mengacu pada pilihan program resmi PPTQ Asnawiyyah: SD Islam Unggulan Asnawiyyah, Pesantren Tahfidz Anak, Pesantren Dewasa Putra, dan Pesantren Dewasa Putri.",
  },
  {
    q: "Di mana saya bisa melihat rincian biaya dan syarat lengkap?",
    a: "Ringkasan biaya dan syarat tersedia di halaman ini. Untuk rincian nominal terbaru, ketentuan seragam, dan berkas khusus per program, silakan unduh Brosur PDF resmi atau hubungi panitia via WhatsApp.",
  },
  {
    q: "Bagaimana cara memastikan formulir saya sudah masuk?",
    a: "Setelah mengisi formulir, data langsung tersimpan ke sistem PPDB PPTQ Asnawiyyah. Anda dapat mengecek status pendaftaran kapan saja menggunakan 10 digit NISN pada menu Cek Status.",
  },
  {
    q: "Apakah calon santri boleh berkunjung atau survei lokasi terlebih dahulu?",
    a: "Tentu, wali santri dipersilakan berkunjung ke sekretariat PPTQ Asnawiyyah di Pilangwetan, Kebonagung, Demak pada jam layanan Sabtu – Kamis pukul 08.00 – 16.00 WIB. Mohon konfirmasi terlebih dahulu via WhatsApp.",
  },
] as const;
