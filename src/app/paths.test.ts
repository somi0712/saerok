import { describe, it, expect } from 'vitest';
import { needsGuestOnboarding } from './paths';

describe('onboarding gate', () => {
  it('asks a new guest to start onboarding, but respects a finished guest', () => {
    expect(needsGuestOnboarding(false, null)).toBe(true);
    expect(needsGuestOnboarding(true, null)).toBe(false);
  });
  it('does not restart onboarding for a signed-in user in a new browser', () => {
    expect(needsGuestOnboarding(false, 'signed-in-user')).toBe(false);
    expect(needsGuestOnboarding(true, 'signed-in-user')).toBe(false);
  });
});
