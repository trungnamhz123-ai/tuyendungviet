import crypto from 'crypto';

export type WalletGatewayProvider = 'momo' | 'zalopay';

export interface WalletPendingOrder {
  provider: WalletGatewayProvider;
  orderId: string;
  requestId: string;
  userEmail: string;
  userName: string;
  role: 'Recruiter' | 'Candidate';
  packageId: string;
  packageName: string;
  cycleLabel: string;
  originalPrice: number;
  deductedFee: number;
  finalPrice: number;
  note?: string;
  createdAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __ONLINE_PAYMENT_ORDERS__: Map<string, WalletPendingOrder> | undefined;
}

if (!globalThis.__ONLINE_PAYMENT_ORDERS__) {
  globalThis.__ONLINE_PAYMENT_ORDERS__ = new Map<string, WalletPendingOrder>();
}

export function saveWalletPendingOrder(order: WalletPendingOrder): void {
  globalThis.__ONLINE_PAYMENT_ORDERS__!.set(order.orderId, order);
}

export function popWalletPendingOrder(orderId: string): WalletPendingOrder | undefined {
  const store = globalThis.__ONLINE_PAYMENT_ORDERS__!;
  const found = store.get(orderId);
  if (found) store.delete(orderId);
  return found;
}

export function hmacSha256(secret: string, data: string): string {
  return crypto.createHmac('sha256', secret).update(data).digest('hex');
}

export function getMomoConfig(origin: string) {
  return {
    partnerCode: process.env.MOMO_PARTNER_CODE || 'MOMO_TDV_SANDBOX',
    accessKey: process.env.MOMO_ACCESS_KEY || 'F8BBA842ECF85',
    secretKey: process.env.MOMO_SECRET_KEY || 'K951B6PE1waDMi640xX08PD3vg6EkVlz',
    endpoint: process.env.MOMO_ENDPOINT || 'https://test-payment.momo.vn/v2/gateway/api/create',
    redirectUrl: `${origin}/api/payments/momo/return`,
    ipnUrl: `${origin}/api/payments/momo/return`,
    useRemote: process.env.MOMO_USE_REMOTE === 'true',
  };
}

export function getZalopayConfig(origin: string) {
  return {
    appId: Number(process.env.ZALOPAY_APP_ID || '2553'),
    key1: process.env.ZALOPAY_KEY1 || 'PcY4iZIKFCIdgZvA6ueMcMHHUbRLYjPL',
    key2: process.env.ZALOPAY_KEY2 || 'kLtgPl8HHhfvMuDHPwKfgfsY4Ydm9eIz',
    endpoint: process.env.ZALOPAY_ENDPOINT || 'https://sb-openapi.zalopay.vn/v2/create',
    redirectUrl: `${origin}/api/payments/zalopay/return`,
    useRemote: process.env.ZALOPAY_USE_REMOTE === 'true',
  };
}

export function signMomoRequest(params: {
  accessKey: string;
  amount: number;
  extraData: string;
  ipnUrl: string;
  orderId: string;
  orderInfo: string;
  partnerCode: string;
  redirectUrl: string;
  requestId: string;
  requestType: string;
  secretKey: string;
}): string {
  const rawSignature =
    `accessKey=${params.accessKey}` +
    `&amount=${params.amount}` +
    `&extraData=${params.extraData}` +
    `&ipnUrl=${params.ipnUrl}` +
    `&orderId=${params.orderId}` +
    `&orderInfo=${params.orderInfo}` +
    `&partnerCode=${params.partnerCode}` +
    `&redirectUrl=${params.redirectUrl}` +
    `&requestId=${params.requestId}` +
    `&requestType=${params.requestType}`;
  return hmacSha256(params.secretKey, rawSignature);
}

export function signZalopayOrder(params: {
  appId: number;
  appTransId: string;
  appUser: string;
  amount: number;
  appTime: number;
  embedData: string;
  item: string;
  key1: string;
}): string {
  const data = `${params.appId}|${params.appTransId}|${params.appUser}|${params.amount}|${params.appTime}|${params.embedData}|${params.item}`;
  return hmacSha256(params.key1, data);
}
