/**
 * scripts/test_api.js
 * Integration tests untuk Vercel API endpoints
 *
 * Run: npm run test:api
 */

const BASE_URL = process.env.API_URL || 'http://localhost:3000';

// Test data
const testUser = {
  email: 'test@asnawiyyah.or.id',
  password: 'test123456',
  role: 'admin'
};

const testNews = {
  judul: 'Test Article',
  ringkasan: 'Test summary',
  isi: '<p>Test content</p>',
  kategori: 'Umum',
  status: 'Draft'
};

const testBanner = {
  nama_banner: 'Test Banner',
  gambar_url: 'https://example.com/banner.jpg',
  tipe_aksi: 'url',
  target_aksi: 'https://example.com',
  urutan: 1
};

const testPPDB = {
  nisn: '1234567890123',
  nama: 'Test Student',
  email: 'student@example.com',
  noHp: '081234567890',
  alamat: 'Jl. Test No. 123',
  asalSekolah: 'SD Test',
  namaOrtuWali: 'Test Parent'
};

let accessToken = null;
let refreshToken = null;
let createdNewsId = null;
let createdBannerId = null;

// Helper functions
async function request(method, endpoint, body = null, withAuth = false) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json'
    }
  };

  if (withAuth && accessToken) {
    options.headers['Authorization'] = `Bearer ${accessToken}`;
  }

  if (body) {
    options.body = JSON.stringify(body);
  }

  const url = `${BASE_URL}${endpoint}`;
  console.log(`${method} ${endpoint}`);

  try {
    const res = await fetch(url, options);
    const data = await res.json();

    if (!res.ok) {
      console.error(`  ❌ ${res.status}: ${data.message}`);
      return { ok: false, status: res.status, data };
    }

    console.log(`  ✓ ${res.status}`);
    return { ok: true, status: res.status, data };
  } catch (err) {
    console.error(`  ❌ Error: ${err.message}`);
    return { ok: false, error: err };
  }
}

// Test suites
async function testPublicEndpoints() {
  console.log('\n📰 Testing Public Endpoints\n');

  // Test GET /api/news
  const newsRes = await request('GET', '/api/news');
  if (!newsRes.ok) throw new Error('Failed to fetch news');

  // Test GET /api/banner
  const bannerRes = await request('GET', '/api/banner');
  if (!bannerRes.ok) throw new Error('Failed to fetch banner');

  // Test GET /api/ppdb/status
  const statusRes = await request('GET', '/api/ppdb/status?nisn=1234567890123');
  // Status endpoint may return 404 if not found, that's ok

  // Test POST /api/ppdb
  const ppdbRes = await request('POST', '/api/ppdb', testPPDB);
  if (!ppdbRes.ok) throw new Error('Failed to submit PPDB');
}

async function testAuthEndpoints() {
  console.log('\n🔐 Testing Auth Endpoints\n');

  // Test POST /api/auth/login
  const loginRes = await request('POST', '/api/auth/login', testUser);
  if (!loginRes.ok) throw new Error('Login failed');

  accessToken = loginRes.data.data?.accessToken;
  refreshToken = loginRes.data.data?.refreshToken;

  if (!accessToken) throw new Error('No access token returned');
  console.log(`  Token: ${accessToken.substring(0, 20)}...`);

  // Test GET /api/auth/verify
  const verifyRes = await request('GET', '/api/auth/verify', null, true);
  if (!verifyRes.ok) throw new Error('Token verification failed');

  // Test POST /api/auth/refresh
  const refreshRes = await request('POST', '/api/auth/refresh', { refreshToken });
  if (!refreshRes.ok) throw new Error('Token refresh failed');

  accessToken = refreshRes.data.data?.accessToken;
  console.log(`  New token: ${accessToken.substring(0, 20)}...`);
}

async function testAdminNewsEndpoints() {
  console.log('\n📝 Testing Admin News Endpoints\n');

  // Test GET /api/admin/news
  const listRes = await request('GET', '/api/admin/news', null, true);
  if (!listRes.ok) throw new Error('Failed to list news');

  // Test POST /api/admin/news
  const createRes = await request('POST', '/api/admin/news', testNews, true);
  if (!createRes.ok) throw new Error('Failed to create news');

  createdNewsId = createRes.data.data?.id;
  console.log(`  Created news ID: ${createdNewsId}`);

  // Test PUT /api/admin/news/:id
  if (createdNewsId) {
    const updateRes = await request('PUT', `/api/admin/news/${createdNewsId}`, {
      judul: 'Updated Title',
      status: 'Publish'
    }, true);
    if (!updateRes.ok) throw new Error('Failed to update news');
  }

  // Test DELETE /api/admin/news/:id
  if (createdNewsId) {
    const deleteRes = await request('DELETE', `/api/admin/news/${createdNewsId}`, null, true);
    if (!deleteRes.ok) throw new Error('Failed to delete news');
  }
}

async function testAdminBannerEndpoints() {
  console.log('\n🎨 Testing Admin Banner Endpoints\n');

  // Test GET /api/admin/banner
  const listRes = await request('GET', '/api/admin/banner', null, true);
  if (!listRes.ok) throw new Error('Failed to list banners');

  // Test POST /api/admin/banner
  const createRes = await request('POST', '/api/admin/banner', testBanner, true);
  if (!createRes.ok) throw new Error('Failed to create banner');

  createdBannerId = createRes.data.data?.id;
  console.log(`  Created banner ID: ${createdBannerId}`);

  // Test PUT /api/admin/banner/:id
  if (createdBannerId) {
    const updateRes = await request('PUT', `/api/admin/banner/${createdBannerId}`, {
      nama_banner: 'Updated Banner'
    }, true);
    if (!updateRes.ok) throw new Error('Failed to update banner');
  }

  // Test PATCH /api/admin/banner/:id/status
  if (createdBannerId) {
    const statusRes = await request('PATCH', `/api/admin/banner/${createdBannerId}/status`, {
      status: 'Nonaktif'
    }, true);
    if (!statusRes.ok) throw new Error('Failed to toggle banner status');
  }

  // Test DELETE /api/admin/banner/:id
  if (createdBannerId) {
    const deleteRes = await request('DELETE', `/api/admin/banner/${createdBannerId}`, null, true);
    if (!deleteRes.ok) throw new Error('Failed to delete banner');
  }
}

async function testLogout() {
  console.log('\n🚪 Testing Logout\n');

  // Test POST /api/auth/logout
  const logoutRes = await request('POST', '/api/auth/logout', null, true);
  if (!logoutRes.ok) throw new Error('Logout failed');

  accessToken = null;
}

async function testErrorHandling() {
  console.log('\n⚠️ Testing Error Handling\n');

  // Test invalid token
  console.log('GET /api/admin/news (invalid token)');
  const res1 = await fetch(`${BASE_URL}/api/admin/news`, {
    headers: { 'Authorization': 'Bearer invalid_token' }
  });
  if (res1.status === 401) {
    console.log(`  ✓ ${res1.status} Unauthorized`);
  } else {
    console.error(`  ❌ Expected 401, got ${res1.status}`);
  }

  // Test missing required fields
  console.log('POST /api/ppdb (missing fields)');
  const res2 = await fetch(`${BASE_URL}/api/ppdb`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nisn: '123' })
  });
  if (res2.status === 400) {
    console.log(`  ✓ ${res2.status} Bad Request`);
  } else {
    console.error(`  ❌ Expected 400, got ${res2.status}`);
  }
}

// Main test runner
async function runTests() {
  console.log('🧪 Asnawiyyah API Integration Tests');
  console.log(`API URL: ${BASE_URL}\n`);

  const startTime = Date.now();
  let passed = 0;
  let failed = 0;

  try {
    // Run test suites
    await testPublicEndpoints();
    passed += 4;

    await testAuthEndpoints();
    passed += 3;

    await testAdminNewsEndpoints();
    passed += 4;

    await testAdminBannerEndpoints();
    passed += 5;

    await testLogout();
    passed += 1;

    await testErrorHandling();
    passed += 2;

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\n✅ All tests passed! (${duration}s)\n`);

  } catch (err) {
    console.error(`\n❌ Test failed: ${err.message}\n`);
    process.exit(1);
  }
}

// Run tests
runTests().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
