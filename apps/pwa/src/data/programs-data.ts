export interface ProgramDetailItem {
  slug: string;
  eyebrowClass: string;
  heroGradient: string;
  badgeText: string;
  badgeClass: string;
  title: string;
  subtitle: string;
  intro: string;
  youtubeId: string;
  youtubeThumb?: string;
  youtubeTitle: string;
  highlights: { title: string; desc: string }[];
  outputs: string[];
  gallery: { caption: string; url: string }[];
  facilities: string[];
  procedureImage?: string;
  procedures: string[];
  requirements: { title: string; desc: string }[];
  registrationFee: {
    price: string;
    note: string;
    included?: string[];
  };
  monthlyFee: {
    price: string;
    note: string;
    included?: string[];
    excluded?: string[];
  };
  ctaTitle: string;
  ctaText: string;
  waLabel: string;
  waHref: string;
}

export const PROGRAMS_DETAIL: Record<string, ProgramDetailItem> = {
  "sd-islam-unggulan": {
    slug: "sd-islam-unggulan",
    eyebrowClass: "text-blue-700",
    heroGradient: "from-blue-900 via-blue-800 to-cyan-800",
    badgeText: "USIA SEKOLAH DASAR (6 – 12 TAHUN)",
    badgeClass: "bg-blue-500 text-white",
    title: "SD Islam Unggulan Asnawiyyah",
    subtitle:
      "Mewujudkan peserta didik yang beriman, berakhlak mulia, berwawasan global, dan pribadi yang bermanfaat",
    intro:
      "Program SD Islam Unggulan yang memadukan pendidikan formal (Kurikulum Merdeka) dengan pendidikan agama Islam yang mendalam, termasuk Tahfidz dan pembentukan karakter/adab harian yang menyenangkan.",
    youtubeId: "b9T5STNgUuY",
    youtubeThumb: "https://i.ytimg.com/vi/ZQZqPcAlrk0/hqdefault.jpg",
    youtubeTitle: "SDIU",
    highlights: [
      {
        title: "Kurikulum Merdeka",
        desc: "Memadukan materi Pendidikan Formal dan diniyah dengan pendekatan Deep Learning.",
      },
      {
        title: "Program Tahfidz 30 Juz",
        desc: "Program hafalan yang terbimbing dari dasar hingga tuntas, dengan tenaga pendidik yang profesional.",
      },
      {
        title: "Program metode membaca Qiroati",
        desc: "Program berlatih membaca dengan metode Qiroati dari dasar hingga menguasai bacaan Al Quran dengan tartil dan lancar.",
      },
    ],
    outputs: [
      "Menguasai materi pendidikan dasar nasional dengan ketuntasan baik.",
      "Mampu membaca Al-Qur'an dengan tartil dengan metode Qiroati.",
      "Memiliki hafalan 30 Juz.",
      "Menjadikan adab Islami sebagai karakter harian.",
      "Memiliki dasar-dasar kemandirian dan keberanian.",
    ],
    gallery: [
      {
        caption: "Kegiatan Belajar Mengajar (KBM)",
        url: "https://lh3.googleusercontent.com/d/18ILQYWItElQm_llWFqIuvv5qUHtHkNkE",
      },
      {
        caption: "Pembelajaran Qiro'ati & Tahfidz",
        url: "https://lh3.googleusercontent.com/d/1qeleqj7l1Q14FGKFaVOMr5by94i75STY",
      },
      {
        caption: "Outing Class",
        url: "https://lh3.googleusercontent.com/d/1fO3o9pW4VPoaCGeJXcJerAQvIQAFus3S",
      },
      {
        caption: "Cek Kesehatan Gratis oleh Puskesmas Kebonagung",
        url: "https://lh3.googleusercontent.com/d/1wJ1PBN6tJnNi2Dimqgfve13VN3We3pyX",
      },
      {
        caption: "Dewan Guru/Wali Kelas",
        url: "https://lh3.googleusercontent.com/d/15iaLegdG-Bqc60SFbb5EpocqHGb3j3vi",
      },
    ],
    facilities: ["Smart Classroom", "Fasilitator minat bakat", "Coding"],
    procedureImage:
      "https://lh3.googleusercontent.com/d/1RP-bGQj_OEBwJTGtavJywXLetY20s-9F",
    procedures: [
      "1. Melengkapi Syarat Pendaftaran",
      "2. Melakukan registrasi pendaftaran secara online (melalui link yang tertera)",
      "3. Melakukan daftar ulang dan menyerahkan berkas di Kantor Tata Usaha SDIU Asnawiyyah",
    ],
    requirements: [
      {
        title: "Batas Usia",
        desc: "Minimal berusia 6 tahun pada bulan Juli Tahun Ajaran Baru.",
      },
      {
        title: "Berkas Pendaftaran",
        desc: "Cetak berkas pendaftaran Online.",
      },
      {
        title: "Berkas Administrasi",
        desc: "Fotokopi KK, Akte Kelahiran, KTP Orang Tua, Pas Foto ukuran 3x4, KIS/KIP/PIP.",
      },
      {
        title: "Kesiapan Mengikuti Program",
        desc: "Bersedia mematuhi tata tertib sekolah dan program pembiasaan Islami.",
      },
    ],
    registrationFee: {
      price: "Rp 50.000 - 1.500.000",
      note: "Dibayarkan sekali pada saat daftar ulang",
      included: [
        "Pendaftaran dan administrasi.",
        "Seragam vest OSIS, Olahraga, dan Batik.",
        "LKS 1 Semester.",
        "Alat Tulis.",
        "Peralatan Sekolah.",
        "Peralatan Makan.",
        "Peralatan Tidur siang.",
      ],
    },
    monthlyFee: {
      price: "Rp 50.000 - 200.000",
      note: "Iuran dibayarkan secara rutin setiap bulan",
      included: [
        "Bimbingan dan Pendidikan Asatidz.",
        "Makan Siang dan Snack.",
        "Kebersihan.",
      ],
      excluded: ["Uang saku pribadi", "Alat tulis pribadi"],
    },
    ctaTitle: "Pendaftaran Murid Baru Tahun Ajaran 2027/2028",
    ctaText:
      'Segera daftarkan putra/putri Ayah Bunda bersama SD Islam Unggulan Asnawiyyah "Berprestasi, Berakhlak Qur\'ani".',
    waLabel: "Konsultasi via WA",
    waHref: "https://wa.me/6282322998290",
  },
  "tahfidz-anak": {
    slug: "tahfidz-anak",
    eyebrowClass: "text-[#0f7a46]",
    heroGradient: "from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25]",
    badgeText: "USIA SEKOLAH DASAR / MI (6 – 12 TAHUN)",
    badgeClass: "bg-amber-500 text-emerald-950",
    title: "Pesantren Tahfidz Anak",
    subtitle: "Mencetak Generasi Rabbani Berjiwa Qur'ani Sejak Dini",
    intro:
      "Program Pesantren Tahfidz Anak didesain khusus untuk membentuk karakter santri usia sekolah dasar agar mencintai Al-Qur'an melalui suasana belajar yang hangat, ramah anak, dan terstruktur. Fokus utama kami tidak hanya hafalan, tetapi juga pembentukan akhlakul karimah.",
    youtubeId: "ZQZqPcAlrk0",
    youtubeTitle: "Dokumentasi Wisuda Tahfidz",
    highlights: [
      {
        title: "Metode Seru & Ramah Anak",
        desc: "Menghafal dengan pendekatan fun learning, muraja'ah bersama, dan metode visual audio yang efektif.",
      },
      {
        title: "Target Mutqin 30 Juz",
        desc: "Kurikulum bertahap yang disesuaikan dengan kemampuan anak tanpa tekanan psikologis berlebih.",
      },
      {
        title: "Fasilitas Khusus Anak",
        desc: "Kamar tidur ber-AC, tempat bermain edukatif, serta asupan gizi seimbang untuk tumbuh kembang.",
      },
    ],
    outputs: [
      "Hafal 30 Juz Al-Qur'an dengan Tajwid & Makhraj yang Benar",
      "Memiliki Kebiasaan Shalat Fardhu & Sunnah Berjamaah",
      "Mampu Membaca Doa-Doa Harian & Adab Islami",
      "Karakter Mandiri, Disiplin, dan Santun kepada Orang Tua",
      "Khatam Ziyadah & Muraja'ah Rutin Setiap Pekan",
      "Berprestasi dalam Musabaqah Hifdzil Qur'an (MHQ)",
    ],
    gallery: [
      {
        caption: "SD Islam Unggulan Asnawiyyah",
        url: "https://lh3.googleusercontent.com/d/12M7V8xGh3uFRQ4RcqFt4eDtBPFd0D4Ck",
      },
    ],
    facilities: [
      "Gedung Asrama AC & Kasur Busa Berkualitas",
      "Makan 3x Sehari Menu Seimbang & Higienis",
      "Klinik Poskestren & Layanan Kesehatan Santri",
    ],
    procedureImage:
      "https://lh3.googleusercontent.com/d/1QXseLR75a6JyqjCBIxkLojTviLb_PIbP",
    procedures: [
      "Pendaftaran Online: Mengisi formulir calon santri melalui situs resmi PPDB.",
      "Tes Pemetaan (Observasi): Tes kelancaran membaca Al-Qur'an dan wawancara orang tua.",
      "Pengumuman Hasil: Pengumuman kelulusan melalui WhatsApp & Akun PPDB.",
      "Daftar Ulang & Masuk Asrama: Penyelesaian administrasi dan kedatangan santri baru.",
    ],
    requirements: [
      {
        title: "Berusia 7 - 12 Tahun",
        desc: "Lulus atau sedang menempuh tingkat SD/MI sederajat.",
      },
      {
        title: "Fotokopi Akta & KK",
        desc: "Menyerahkan dokumen administrasi kependudukan lengkap 2 lembar.",
      },
      {
        title: "Pas Foto Terbaru",
        desc: "Foto berwarna 3x4 sebanyak 4 lembar berlatar biru.",
      },
      {
        title: "Surat Sehat Dokter",
        desc: "Bebas dari penyakit menular atau kondisi kronis tertentu.",
      },
    ],
    registrationFee: {
      price: "Rp 8.500.000",
      note: "Sekali saat pendaftaran",
    },
    monthlyFee: {
      price: "Rp 900.000",
      note: "Per bulan (Asrama + Makan + Pendidikan)",
    },
    ctaTitle: "Ingin Anak Anda Hafal Al-Qur'an Sejak Dini?",
    ctaText:
      "Segera daftarkan putra/putri Anda. Kuota terbatas untuk 30 santri baru setiap angkatan.",
    waLabel: "Konsultasi PPDB via WhatsApp",
    waHref:
      "https://wa.me/6281234567890?text=Halo%20Admin%2C%20saya%20ingin%20bertanya%20tentang%20Program%20Tahfidz%20Anak",
  },
  "dewasa-putra": {
    slug: "dewasa-putra",
    eyebrowClass: "text-[#0f7a46]",
    heroGradient: "from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25]",
    badgeText: "LULUSAN SMA / MA / MAHASISWA / UMUM (DEWASA)",
    badgeClass: "bg-[#0f7a46] text-white",
    title: "Pesantren Dewasa Putra",
    subtitle: "Membentuk Huffazh Berwawasan Luas & Berakhlak Qur'ani",
    intro:
      "Program Dewasa Putra dirancang bagi lulusan SMP/SMA/Mahasiswa/Umum yang ingin fokus menghafal Al-Qur'an 30 Juz secara intensif disertai dengan penguasaan ilmu tajwid sanad, bahasa Arab dasar, dan pemahaman kitab-kitab turats (kitab kuning).",
    youtubeId: "ZQZqPcAlrk0",
    youtubeTitle: "Suasana Belajar & Setoran Santri Dewasa Putra",
    highlights: [
      {
        title: "Bimbingan Muqri' Bersanad",
        desc: "Diampu langsung oleh ustadz pengajar yang memiliki sanad Al-Qur'an muttashil.",
      },
      {
        title: "Kurikulum Terintegrasi",
        desc: "Perpaduan efisien antara program Ziyadah (hafalan baru), Muraja'ah, dan Kajian Fiqih/Nahwu.",
      },
      {
        title: "Disiplin & Kemandirian High-Level",
        desc: "Pola hidup terstruktur untuk melatih kedisiplinan, kepemimpinan, dan mental da'i.",
      },
    ],
    outputs: [
      "Setoran 30 Juz Lulus Ujian Imtihan Sanad / Syahadah",
      "Menguasai Ilmu Tajwid Qira'at Imam 'Ashim Riwayat Hafsh",
      "Memahami Fiqih Ibadah Dasar & Bahasa Arab Praktis",
      "Kesiapan Menjadi Imam Masjid & Pengajar Al-Qur'an",
      "Tradisi Muraja'ah Mandiri Minimal 1-2 Juz Per Hari",
      "Karakter Beradab, Tawadhu, dan Berjiwa Kepemimpinan",
    ],
    gallery: [
      {
        caption: "Halaqah Tahfidz",
        url: "https://lh3.googleusercontent.com/d/1s6ORAXkcybVGeUqyHYTObINFse4GEKpN",
      },
      {
        caption: "Upacara HUT RI",
        url: "https://lh3.googleusercontent.com/d/1_hzkIAvNj33YuAcEKg67ErmFNd0kZMjr",
      },
      {
        caption: "Ramadhan Fil Ma'had",
        url: "https://lh3.googleusercontent.com/d/134RQ_hjXMTeOM0Ymrz19Wx5_H5Z1Glbf",
      },
    ],
    facilities: [
      "Asrama Khusus Putra dengan Lemari & Kasur Mandiri",
      "Masjid Utama 2 Lantai untuk Halaqah & Shalat",
      "Perpustakaan Kitab Turats & Ruang Baca",
    ],
    procedureImage:
      "https://lh3.googleusercontent.com/d/1mfsieI_XbjP18p8V0-5-ppp3F3n0zmGL",
    procedures: [
      "Pendaftaran Online: Mengisi biodata diri dan memilih opsi program dewasa putra.",
      "Tes Tahsin & Al-Qur'an: Ujian kelancaran membaca Al-Qur'an secara virtual/luring.",
      "Wawancara Komitmen: Wawancara komitmen menghafal dan menaati tata tertib pesantren.",
      "Daftar Ulang: Penyelesaian administrasi dan orientasi kehidupan asrama.",
    ],
    requirements: [
      {
        title: "Usia Minimal 13 Tahun",
        desc: "Lulusan SMP/SMA/Mahasiswa/Umum yang bertekad kuat.",
      },
      {
        title: "Lancar Membaca Al-Qur'an",
        desc: "Memiliki dasar tajwid & makhraj membaca Al-Qur'an yang cukup.",
      },
      {
        title: "Dokumen Identitas",
        desc: "Fotokopi KTP/Kartu Pelajar, KK, dan ijazah terakhir.",
      },
      {
        title: "Surat Komitmen Waktu",
        desc: "Bersedia mengikuti seluruh rangkaian program tanpa gangguan.",
      },
    ],
    registrationFee: {
      price: "Rp 1.755.000",
      note: "Sekali saat pendaftaran & tes",
    },
    monthlyFee: {
      price: "Rp 420.000",
      note: "Per bulan (Asrama + Makan 3x + Bimbingan)",
    },
    ctaTitle: "Siap Menjadi Hafiz Al-Qur'an Berpendidikan & Bersanad?",
    ctaText:
      "Segera daftarkan diri Anda atau putra Anda. Gelombang pendaftaran aktif dibuka.",
    waLabel: "Daftar Dewasa Putra via WA",
    waHref:
      "https://wa.me/6281234567890?text=Halo%20Admin%2C%20saya%20ingin%20bertanya%20tentang%20Program%20Dewasa%20Putra",
  },
  "dewasa-putri": {
    slug: "dewasa-putri",
    eyebrowClass: "text-purple-700",
    heroGradient: "from-purple-900 via-purple-800 to-[#0a3f25]",
    badgeText: "KHUSUS SANTRIWATI DEWASA (PUTRI)",
    badgeClass: "bg-purple-600 text-white",
    title: "Pesantren Dewasa Putri",
    subtitle: "Mencetak Haafizhah Shalihat, Pendidik Generasi Masa Depan",
    intro:
      "Program Dewasa Putri difokuskan untuk membantu mahasiswi/alumni/umum menghafal Al-Qur'an dalam lingkungan asrama putri yang sangat aman, privat, dan kondusif. Didampingi ustadzah haafizhah bersanad serta dibekali pemahaman fikih wanita.",
    youtubeId: "9yyhNnPp4Uw",
    youtubeTitle:
      "HAFLAH KHOTMIL QUR'AN KE-27 PONDOK PESANTREN ASNAWIYYAH",
    highlights: [
      {
        title: "Sanad keilmuan yang Unggul dan Jelas",
        desc: "Memiliki musyrifah dengan sanad unggul dan jelas yang tersambung sampai kepada Rasulullah SAW.",
      },
      {
        title: "Integrasi Pendidikan Al-Qur'an dan Formal",
        desc: "Mencetak santri untuk menjadi generasi Qur'ani yang tidak hanya hafal Al-Qur'an, tetapi juga menguasai ilmu pengetahuan umum untuk masa depan.",
      },
      {
        title: "Privasi & Keamanan Terjaga",
        desc: "Kawasan asrama putri berada di zona khusus yang terpisah dari asrama santri putra.",
      },
    ],
    outputs: [
      "Khatam 30 Juz Bil-Hifdzi Secara Mutqin",
      "Khatam Kitab Manaqib Syekh Abdul Qadir Al-Jailani",
      "Bersyahadah Qiro'ati",
      "Pemahaman Tajwid Rasm Utsmani & Fiqih Wanita (Fiqh An-Nisa')",
      "Pembiasaan Ibadah Sunnah dan Shalat Malam",
      "Mampu Menjadi Pengajar Al-Qur'an Baik di Rumah / Lembaga Formal",
      "Berkarakter Anggun, Mampu Menjaga Diri, dan Berilmu Syar'i",
      "Menguasai Keterampilan Tata Kelola Kebersihan, Tata Busana, & Adab",
    ],
    gallery: [
      {
        caption: "Kajian Kitab",
        url: "https://lh3.googleusercontent.com/d/1rCSD2NDQlkFq4sBK3UMce3ju4QWC5HBd",
      },
      {
        caption: "Nasyid Asnawiyyah",
        url: "https://lh3.googleusercontent.com/d/1r0a2Mhj1X7AqX8CTmLRl4g3KnNOTpO1o",
      },
      {
        caption: "Lomba Tari Kreasi Daerah",
        url: "https://lh3.googleusercontent.com/d/1KfGDidPSkvLyiNrA4Y6P9dsWUVuDEKb5",
      },
      {
        caption: "Senam Pagi",
        url: "https://lh3.googleusercontent.com/d/15DSLBPWX2Yy2nmPSsZ1QfcxH-4bpibTw",
      },
      {
        caption: "Sholat Berjama'ah",
        url: "https://lh3.googleusercontent.com/d/1HsS24kYtFEBWdsINNmsSqErPb3IMpA-e",
      },
    ],
    facilities: [
      "Asrama Putri",
      "Aula Multimedia",
      "Perpustakaan",
      "BUMP/Koperasi",
      "Poskestren (Pos Kesehatan Pesantren)",
    ],
    procedureImage:
      "https://lh3.googleusercontent.com/d/1dFK_Rpugg2DO1-Q_MVEy020iyFesQwqd",
    procedures: [
      "Mengisi formulir pendaftaran secara online maupun offline",
      "Menyerahkan berkas persyaratan",
      "Wawancara komitmen menghafal dan menaati tata tertib pesantren",
      "Menyelesaikan administrasi dan orientasi kehidupan asrama",
    ],
    requirements: [
      {
        title: "Batas Usia",
        desc: "Minimal berusia 13 tahun atau setingkat SMP/MTs",
      },
      {
        title: "Foto Copy Kartu Keluarga",
        desc: "Menyerahkan Foto Copy Kartu Keluarga terbaru sebanyak dua lembar",
      },
      {
        title: "Pas Foto",
        desc: "Menyerahkan pas foto berjilbab 3x4 dua lembar berlatar biru",
      },
      {
        title: "Administrasi",
        desc: "Menyelesaikan administrasi yang telah ditentukan",
      },
    ],
    registrationFee: {
      price: "Rp 1.900.000",
      note: "Sekali saat pendaftaran & tes",
      included: [
        "Administrasi",
        "Jariyah Pembangunan",
        "Syahriah pondok (Bulan pertama)",
        "Seragam Pondok",
        "Sewa almari",
        "Alat Makan",
      ],
    },
    monthlyFee: {
      price: "Rp 435.000",
      note: "Per bulan (SPP Pondok, Makan 3x, Unit Kegiatan Santri, Kesehatan, RO)",
      included: [
        "Makan 3x Sehari",
        "Unit Kegiatan Santri",
        "Kesehatan",
        "Kebersihan",
        "Listrik",
        "Air Minum",
      ],
      excluded: ["Uang Saku Pribadi"],
    },
    ctaTitle: "Wujudkan Cita-Cita Menjadi Haafizhah Qur'an?",
    ctaText: "Daftarkan diri Anda di Pesantren Dewasa Putri PPTQ Asnawiyyah.",
    waLabel: "Daftar Dewasa Putri via WA",
    waHref:
      "https://wa.me/6281234567890?text=Halo%20Admin%2C%20saya%20ingin%20bertanya%20tentang%20Program%20Dewasa%20Putri",
  },
};
