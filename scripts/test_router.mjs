import { createRouter, createHandler } from '../api/router.js';

// Create a test router
const router = createRouter();

// Register some test routes
router.get('/api/test', (req, res, next) => {
  res.json({ message: 'GET test', method: 'GET' });
  next();
});

router.post('/api/test/:id', (req, res, next) => {
  res.json({ message: 'POST test', id: req.params.id, method: 'POST' });
  next();
});

router.put('/api/test/:id/status', (req, res, next) => {
  res.json({ message: 'PUT status', id: req.params.id, status: req.params.id });
  next();
});

// Test cases
const tests = [
  { method: 'GET', path: '/api/test', expectedStatus: 200 },
  { method: 'POST', path: '/api/test/123', expectedStatus: 200 },
  { method: 'PUT', path: '/api/test/456/status', expectedStatus: 200 },
  { method: 'GET', path: '/api/nonexistent', expectedStatus: 404 }
];

console.log('🧪 Testing Router Pattern Matching\n');

// Mock response object
class MockResponse {
  constructor() {
    this.statusCode = 200;
    this.headers = {};
    this.headersSent = false;
    this.body = null;
  }
  
  status(code) {
    this.statusCode = code;
    return this;
  }
  
  setHeader(key, val) {
    this.headers[key] = val;
  }
  
  json(data) {
    this.body = data;
    return this;
  }
  
  end() {
    // no-op
  }
}

// Mock request object
class MockRequest {
  constructor(method, path) {
    this.method = method;
    this.url = path;
    this.params = {};
    this.query = {};
    this.body = {};
  }
}

// Run tests
let passed = 0;
let failed = 0;

for (const test of tests) {
  const req = new MockRequest(test.method, test.path);
  const res = new MockResponse();
  
  router.handle(req, res).then(() => {
    if (res.statusCode === test.expectedStatus) {
      console.log(`✓ ${test.method} ${test.path} → ${res.statusCode}`);
      if (res.body) console.log(`  Response:`, JSON.stringify(res.body).substring(0, 60));
      passed++;
    } else {
      console.log(`✗ ${test.method} ${test.path} → ${res.statusCode} (expected ${test.expectedStatus})`);
      failed++;
    }
  });
}

await new Promise(resolve => setTimeout(resolve, 100));
console.log(`\n📊 Results: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
