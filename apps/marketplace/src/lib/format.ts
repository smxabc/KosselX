import type { Product } from '@kosselx/protocol';

export function formatPrice(pricing: Product['pricing']): string {
  if (pricing.model === 'free') return 'Free';
  if (pricing.model === 'contact') return 'Price on request';
  const period = { monthly: '/ month', annual: '/ year', 'one-time': 'one-time', 'source-acquisition': 'for source acquisition' };
  if (pricing.amount === undefined || !pricing.currency) {
    return pricing.model.replaceAll('-', ' ').replace(/^./, (character) => character.toUpperCase());
  }
  const amount = new Intl.NumberFormat('en', { style: 'currency', currency: pricing.currency }).format(pricing.amount);
  return `${amount} ${period[pricing.model as keyof typeof period] ?? pricing.model}`;
}
