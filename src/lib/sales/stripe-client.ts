// Stripe client factory
// TODO: This is a stub. Install stripe npm package and update to use real Stripe client.
// For now, this provides a placeholder interface that can be swapped in later.

interface StripeClientPlaceholder {
  _isPlaceholder: true;
  [key: string]: unknown;
}

let _stripeClient: StripeClientPlaceholder | null = null;

/**
 * Get or initialize Stripe client.
 * Currently returns a placeholder object.
 *
 * TODO: Once stripe npm package is installed:
 * 1. Import Stripe from 'stripe'
 * 2. Replace placeholder with: return new Stripe(STRIPE_SECRET_KEY, { ... })
 * 3. Remove _isPlaceholder check
 *
 * @throws Error if STRIPE_SECRET_KEY env var is not set
 * @returns Stripe client instance (currently a placeholder)
 */
export function getStripeClient(): StripeClientPlaceholder {
  const stripeKey = process.env.STRIPE_SECRET_KEY;

  if (!stripeKey) {
    throw new Error(
      "STRIPE_SECRET_KEY environment variable is not set. " +
      "Please configure Stripe integration before using checkout or webhook features."
    );
  }

  if (_stripeClient) {
    return _stripeClient;
  }

  // TODO: Replace with real Stripe import and initialization
  // const Stripe = require('stripe').default;
  // _stripeClient = new Stripe(stripeKey, { apiVersion: '2024-12-15.acacia' });

  // Placeholder for now
  _stripeClient = {
    _isPlaceholder: true,
  };

  return _stripeClient;
}

/**
 * Check if Stripe is properly configured.
 * Useful for feature flagging before live integration.
 */
export function isStripeConfigured(): boolean {
  return !!process.env.STRIPE_SECRET_KEY &&
         !!process.env.STRIPE_PUBLISHABLE_KEY &&
         !!process.env.STRIPE_WEBHOOK_SECRET;
}

/**
 * Get Stripe publishable key (safe to expose to client).
 */
export function getStripePublishableKey(): string | undefined {
  return process.env.STRIPE_PUBLISHABLE_KEY;
}
