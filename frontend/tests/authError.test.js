import assert from 'node:assert/strict';
import test from 'node:test';
import { getAuthErrorMessage } from '../src/utils/authError.js';

test('preserves useful validation and credential errors from the API', () => {
  assert.equal(
    getAuthErrorMessage(
      { response: { status: 401, data: { message: 'Invalid credentials.' } } },
      'Sign-in failed.'
    ),
    'Invalid credentials.'
  );
  assert.equal(
    getAuthErrorMessage(
      { response: { status: 400, data: { message: 'Password is required.' } } },
      'Sign-in failed.'
    ),
    'Password is required.'
  );
});

test('shows clear messages for server and network failures', () => {
  assert.equal(
    getAuthErrorMessage({ response: { status: 503, data: { message: 'database details' } } }, 'Fallback.'),
    'UniCart is temporarily unavailable. Please try again later.'
  );
  assert.equal(
    getAuthErrorMessage(new Error('Network Error'), 'Fallback.'),
    'Unable to reach UniCart. Check that the backend is running and try again.'
  );
});
