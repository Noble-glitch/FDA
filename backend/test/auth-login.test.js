const test = require('node:test');
const assert = require('node:assert/strict');
const { getLoginAccessError } = require('../src/utils/loginAccess');

test('blocks a student from using the admin login page', () => {
  const error = getLoginAccessError({
    userRole: 'student',
    requestedRole: 'admin',
    isActive: true,
    isEmailVerified: true,
  });

  assert.equal(error, 'Student accounts can only sign in on the student login page.');
});

test('allows an active verified student to use the student login page', () => {
  const error = getLoginAccessError({
    userRole: 'student',
    requestedRole: 'student',
    isActive: true,
    isEmailVerified: true,
  });

  assert.equal(error, null);
});

test('requires email verification for students when role is not mismatched', () => {
  const error = getLoginAccessError({
    userRole: 'student',
    requestedRole: 'student',
    isActive: true,
    isEmailVerified: false,
  });

  assert.equal(error, 'Please verify your email before logging in.');
});
