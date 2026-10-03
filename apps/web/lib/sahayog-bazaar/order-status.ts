import type { OrderStatus } from '@sevapremi/validators';

// Human labels + ordered tracking timeline for Sahayog Bazaar orders.
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  created: 'Created',
  payment_pending: 'Awaiting payment',
  confirmed: 'Confirmed',
  packed: 'Packed',
  dispatched: 'Dispatched',
  ready_for_pickup: 'Ready for pickup',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  picked_up: 'Picked up',
  closed: 'Closed',
  cancelled: 'Cancelled',
  payment_failed: 'Payment failed',
  returned: 'Returned',
  rto: 'Returned to origin',
  refunded: 'Refunded',
};

// Happy-path drop-ship delivery timeline (ADR 012): confirmed → dispatched →
// delivered. (The Kendra-era 'packed'/'out_for_delivery' states remain in the
// label map for when the Kendra layer reactivates; pickup swaps to its branch.)
export const DELIVERY_TIMELINE: OrderStatus[] = ['confirmed', 'dispatched', 'delivered'];
export const PICKUP_TIMELINE: OrderStatus[] = [
  'confirmed',
  'packed',
  'ready_for_pickup',
  'picked_up',
];

export function isTerminalNegative(status: OrderStatus): boolean {
  return status === 'cancelled' || status === 'payment_failed' || status === 'refunded';
}

// Token-driven chip classes per status family (design-language §5.1):
// success = delivered/closed · saffron = awaiting · teal = in-flight · danger = negative.
export function statusChipClass(status: OrderStatus): string {
  if (isTerminalNegative(status)) return 'bg-danger/10 text-danger';
  if (status === 'delivered' || status === 'picked_up' || status === 'closed')
    return 'bg-success/10 text-success';
  if (status === 'payment_pending' || status === 'created') return 'bg-saffron-50 text-saffron-800';
  return 'bg-brand-50 text-brand-800';
}
