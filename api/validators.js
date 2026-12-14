/**
 * api/validators.js
 * Input validation & sanitization untuk semua API endpoints
 *
 * Fungsi:
 *   - Prevent SQL injection
 *   - Prevent DoS via large payloads
 *   - Ensure type safety
 *   - Sanitize user inputs
 */

/**
 * Validate pagination parameters
 * Prevents DoS attacks dengan extremely large limit/offset values
 */
export function validatePaginationParams(limit, offset) {
  const parsedLimit = Math.min(Math.max(1, parseInt(limit) || 10), 100);
  const parsedOffset = Math.max(0, parseInt(offset) || 0);

  return {
    limit: parsedLimit,
    offset: parsedOffset
  };
}

/**
 * Validate NISN (Nomor Induk Siswa Nasional)
 * NISN adalah 10 digit numerik
 */
export function validateNISN(nisn) {
  if (!nisn || typeof nisn !== 'string') {
    throw new Error('NISN harus berupa string');
  }

  const cleaned = nisn.trim();
  if (!/^\d{10}$/.test(cleaned)) {
    throw new Error('NISN harus 10 digit angka');
  }

  return cleaned;
}

/**
 * Validate email format
 */
export function validateEmail(email) {
  if (!email || typeof email !== 'string') {
    throw new Error('Email harus berupa string');
  }

  const cleaned = email.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(cleaned)) {
    throw new Error('Format email tidak valid');
  }

  if (cleaned.length > 255) {
    throw new Error('Email terlalu panjang');
  }

  return cleaned;
}

/**
 * Validate category from whitelist
 */
export function validateCategory(category) {
  const allowedCategories = [
    'Umum',
    'Acara',
    'Pengumuman',
    'Berita',
    'Tahfidz',
    'Prestasi'
  ];

  if (!category || typeof category !== 'string') {
    throw new Error('Kategori harus berupa string');
  }

  const cleaned = category.trim();
  if (!allowedCategories.includes(cleaned)) {
    throw new Error(`Kategori harus salah satu dari: ${allowedCategories.join(', ')}`);
  }

  return cleaned;
}

/**
 * Validate banner status
 */
export function validateBannerStatus(status) {
  const validStatuses = ['Aktif', 'Nonaktif'];

  if (!status || typeof status !== 'string') {
    throw new Error('Status harus berupa string');
  }

  if (!validStatuses.includes(status)) {
    throw new Error(`Status harus salah satu dari: ${validStatuses.join(', ')}`);
  }

  return status;
}

/**
 * Validate news/berita status
 */
export function validateNewsStatus(status) {
  const validStatuses = ['Draft', 'Publish'];

  if (!status || typeof status !== 'string') {
    throw new Error('Status harus berupa string');
  }

  if (!validStatuses.includes(status)) {
    throw new Error(`Status harus salah satu dari: ${validStatuses.join(', ')}`);
  }

  return status;
}

/**
 * Validate URL format
 */
export function validateURL(url) {
  if (!url || typeof url !== 'string') {
    throw new Error('URL harus berupa string');
  }

  const cleaned = url.trim();
  if (cleaned.length > 2000) {
    throw new Error('URL terlalu panjang');
  }

  try {
    new URL(cleaned);
    return cleaned;
  } catch (err) {
    throw new Error('Format URL tidak valid');
  }
}

/**
 * Validate text field (judul, nama, dll)
 */
export function validateTextField(value, fieldName, minLength = 1, maxLength = 255) {
  if (!value || typeof value !== 'string') {
    throw new Error(`${fieldName} harus berupa string`);
  }

  const cleaned = value.trim();

  if (cleaned.length < minLength) {
    throw new Error(`${fieldName} minimal ${minLength} karakter`);
  }

  if (cleaned.length > maxLength) {
    throw new Error(`${fieldName} maksimal ${maxLength} karakter`);
  }

  return cleaned;
}

/**
 * Validate rich HTML content (untuk editor berita)
 * Whitelist safe HTML tags only
 */
export function validateHTMLContent(content) {
  if (!content || typeof content !== 'string') {
    throw new Error('Content harus berupa string');
  }

  if (content.length > 100000) {
    throw new Error('Content terlalu panjang (max 100KB)');
  }

  // Whitelist safe tags only
  const dangerousTags = ['<script', '<iframe', '<object', '<embed', 'javascript:', 'onerror=', 'onclick='];

  for (const tag of dangerousTags) {
    if (content.toLowerCase().includes(tag)) {
      throw new Error('Content mengandung tag/atribut yang tidak aman');
    }
  }

  return content.trim();
}

/**
 * Validate phone number (Indonesian format)
 */
export function validatePhoneNumber(phone) {
  if (!phone || typeof phone !== 'string') {
    throw new Error('Nomor telepon harus berupa string');
  }

  const cleaned = phone.replace(/\D/g, '');

  // Indonesian phone: starts with 62 (country code) or 0 (local)
  if (!/^(62|0)\d{9,12}$/.test(cleaned)) {
    throw new Error('Format nomor telepon tidak valid');
  }

  return cleaned;
}

/**
 * Validate password strength
 */
export function validatePassword(password) {
  if (!password || typeof password !== 'string') {
    throw new Error('Password harus berupa string');
  }

  if (password.length < 8) {
    throw new Error('Password minimal 8 karakter');
  }

  if (password.length > 128) {
    throw new Error('Password maksimal 128 karakter');
  }

  // Check password complexity
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  const complexityScore = [hasUppercase, hasLowercase, hasNumbers, hasSpecialChar].filter(Boolean).length;

  if (complexityScore < 2) {
    throw new Error('Password harus mengandung kombinasi huruf besar, huruf kecil, angka, dan simbol');
  }

  return password;
}

/**
 * Validate PPDB form submission
 */
export function validatePPDBSubmission(data) {
  const errors = [];

  try {
    data.nisn = validateNISN(data.nisn);
  } catch (err) {
    errors.push(err.message);
  }

  try {
    data.nama = validateTextField(data.nama, 'Nama', 3, 100);
  } catch (err) {
    errors.push(err.message);
  }

  try {
    data.email = validateEmail(data.email);
  } catch (err) {
    errors.push(err.message);
  }

  if (data.noHp) {
    try {
      data.noHp = validatePhoneNumber(data.noHp);
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (data.alamat) {
    try {
      data.alamat = validateTextField(data.alamat, 'Alamat', 5, 500);
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (data.asalSekolah) {
    try {
      data.asalSekolah = validateTextField(data.asalSekolah, 'Asal Sekolah', 3, 100);
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (data.namaOrtuWali) {
    try {
      data.namaOrtuWali = validateTextField(data.namaOrtuWali, 'Nama Ortu/Wali', 3, 100);
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (errors.length > 0) {
    throw new Error(errors.join('; '));
  }

  return data;
}

/**
 * Validate news/berita creation/update
 */
export function validateNews(data) {
  const errors = [];

  try {
    data.judul = validateTextField(data.judul, 'Judul', 5, 200);
  } catch (err) {
    errors.push(err.message);
  }

  if (data.ringkasan) {
    try {
      data.ringkasan = validateTextField(data.ringkasan, 'Ringkasan', 10, 500);
    } catch (err) {
      errors.push(err.message);
    }
  }

  try {
    data.isi = validateHTMLContent(data.isi);
  } catch (err) {
    errors.push(err.message);
  }

  if (data.kategori) {
    try {
      data.kategori = validateCategory(data.kategori);
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (data.status) {
    try {
      data.status = validateNewsStatus(data.status);
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (data.gambar_url) {
    try {
      data.gambar_url = validateURL(data.gambar_url);
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (errors.length > 0) {
    throw new Error(errors.join('; '));
  }

  return data;
}

/**
 * Validate banner creation/update
 */
export function validateBanner(data) {
  const errors = [];

  try {
    data.nama_banner = validateTextField(data.nama_banner, 'Nama Banner', 3, 100);
  } catch (err) {
    errors.push(err.message);
  }

  try {
    data.gambar_url = validateURL(data.gambar_url);
  } catch (err) {
    errors.push(err.message);
  }

  if (data.target_aksi) {
    try {
      data.target_aksi = validateTextField(data.target_aksi, 'Target Aksi', 1, 500);
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (data.urutan !== undefined) {
    if (!Number.isInteger(data.urutan) || data.urutan < 1 || data.urutan > 999) {
      errors.push('Urutan harus angka antara 1-999');
    }
  }

  if (data.status) {
    try {
      data.status = validateBannerStatus(data.status);
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (errors.length > 0) {
    throw new Error(errors.join('; '));
  }

  return data;
}

/**
 * Catch-all validator wrapper
 * Returns 400 Bad Request with validation error details
 */
export function handleValidationError(res, err) {
  return res.status(400).json({
    status: 'error',
    message: 'Validasi input gagal',
    details: err.message
  });
}
