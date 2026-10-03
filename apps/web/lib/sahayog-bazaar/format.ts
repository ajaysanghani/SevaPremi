// Shared Sahayog Bazaar money formatting. paise → en-IN grouped rupees (e.g. 120000 → ₹1,200).
export function rupees(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
}
