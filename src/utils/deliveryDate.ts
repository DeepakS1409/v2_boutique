export const STANDARD_DELIVERY_CHARGE_INR = 55;
export const ESTIMATED_DELIVERY_DAYS = 7;

export function addCalendarDays(base: Date, days: number): Date {
  const result = new Date(base.getTime());
  result.setDate(result.getDate() + days);
  return result;
}

export function resolveEstimatedDeliveryDate(
  estimatedDeliveryDate?: string | null,
  orderCreatedAt?: string | null,
  days = ESTIMATED_DELIVERY_DAYS
): Date | null {
  if (estimatedDeliveryDate) {
    const parsed = new Date(estimatedDeliveryDate);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (orderCreatedAt) {
    const created = new Date(orderCreatedAt);
    if (!Number.isNaN(created.getTime())) {
      return addCalendarDays(created, days);
    }
  }
  return null;
}

export function formatEstimatedDeliveryDate(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
