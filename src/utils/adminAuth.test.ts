import test from 'node:test';
import assert from 'node:assert/strict';
import { createAdminAuthService } from './adminAuth.ts';

test('adminAuth supports first-run bootstrap claim, locks repeat bootstrap, and verifies scrypt login', () => {
  const service = createAdminAuthService(() => ({
    username: 'namduong',
    password: '',
  }));

  const initialStatus = service.getStatus();
  assert.equal(initialStatus.configured, false);
  assert.equal(initialStatus.envConfigured, false);
  assert.equal(initialStatus.usernameHint, 'namduong');

  // Cannot log in before setup
  const prematureLogin = service.login('namduong', 'demo-secret-1');
  assert.equal(prematureLogin.ok, false);
  if (!prematureLogin.ok) {
    assert.equal(prematureLogin.status, 409);
  }

  // First-run bootstrap succeeds and issues Bearer token
  const claimed = service.bootstrap('namduong', 'demo-secret-1');
  assert.equal(claimed.ok, true);
  if (claimed.ok) {
    assert.equal(claimed.data.username, 'namduong');
    const verified = service.verifyAuthHeader(`Bearer ${claimed.data.token}`);
    assert.equal(verified?.sub, 'namduong');
    assert.equal(verified?.role, 'admin');
  }

  // Second bootstrap is locked
  const repeatClaim = service.bootstrap('attacker', 'other-secret');
  assert.equal(repeatClaim.ok, false);
  if (!repeatClaim.ok) {
    assert.equal(repeatClaim.status, 409);
  }

  // Wrong username or wrong password is rejected
  const wrongUser = service.login('customer', 'demo-secret-1');
  assert.equal(wrongUser.ok, false);
  const wrongPass = service.login('namduong', 'wrong-pass');
  assert.equal(wrongPass.ok, false);

  // Valid login succeeds and logout revokes token
  const validLogin = service.login('namduong', 'demo-secret-1');
  assert.equal(validLogin.ok, true);
  if (validLogin.ok) {
    const authHeader = `Bearer ${validLogin.data.token}`;
    assert.ok(service.verifyAuthHeader(authHeader));
    service.revokeAuthHeader(authHeader);
    assert.equal(service.verifyAuthHeader(authHeader), null);
  }
});

test('adminAuth prioritizes process.env ADMIN_USERNAME and ADMIN_PASSWORD when configured', () => {
  const service = createAdminAuthService(() => ({
    username: 'namduong',
    password: 'env-configured-secret',
    sessionSecret: 'test-session-secret-0123456789abcdef',
  }));

  const status = service.getStatus();
  assert.equal(status.configured, true);
  assert.equal(status.envConfigured, true);

  const bootstrapBlocked = service.bootstrap('namduong', 'another-secret');
  assert.equal(bootstrapBlocked.ok, false);
  if (!bootstrapBlocked.ok) {
    assert.equal(bootstrapBlocked.status, 409);
  }

  const badLogin = service.login('namduong', 'wrong');
  assert.equal(badLogin.ok, false);

  const goodLogin = service.login('namduong', 'env-configured-secret');
  assert.equal(goodLogin.ok, true);
  if (goodLogin.ok) {
    const payload = service.verifyAuthHeader(`Bearer ${goodLogin.data.token}`);
    assert.equal(payload?.sub, 'namduong');
  }
});
