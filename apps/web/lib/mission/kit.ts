/** Starter Kit facts shared by the page, the checkout and the email. Safe in client code. */
export const KIT_NAME = 'Mission-to-Movement Starter Kit';
export const KIT_PRICE_INR = 99;
export const KIT_AMOUNT_PAISE = KIT_PRICE_INR * 100;
export const KIT_CURRENCY = 'INR';
export const KIT_FILENAME = 'Mission-to-Movement-Starter-Kit.pdf';

export type SubmitResponse = { token: string; checkoutOpen: boolean };

export type OrderResponse =
  | { state: 'paid'; downloadUrl: string }
  | { state: 'order'; orderId: string; amount: number; currency: string; keyId: string };

export type VerifyResponse = { state: 'paid'; downloadUrl: string } | { state: 'pending' };
