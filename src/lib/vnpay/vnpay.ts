import crypto from 'crypto';

export interface VnpayPendingOrder {
  txnRef: string;
  userEmail: string;
  userName: string;
  role: 'Recruiter' | 'Candidate';
  packageId: string;
  packageName: string;
  cycleLabel: string;
  originalPrice: number;
  deductedFee: number;
  finalPrice: number;
  bankCode?: string;
  note?: string;
  createdAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __VNPAY_PENDING_ORDERS__: Map<string, VnpayPendingOrder> | undefined;
}

if (!globalThis.__VNPAY_PENDING_ORDERS__) {
  globalThis.__VNPAY_PENDING_ORDERS__ = new Map<string, VnpayPendingOrder>();
}

export function saveVnpayPendingOrder(order: VnpayPendingOrder): void {
  globalThis.__VNPAY_PENDING_ORDERS__!.set(order.txnRef, order);
}

export function popVnpayPendingOrder(txnRef: string): VnpayPendingOrder | undefined {
  const store = globalThis.__VNPAY_PENDING_ORDERS__!;
  const found = store.get(txnRef);
  if (found) {
    store.delete(txnRef);
  }
  return found;
}

export function getVnpayConfig(origin: string) {
  const envTmn = (process.env.VNP_TMN_CODE || '').trim();
  const envSecret = (process.env.VNP_HASH_SECRET || '').trim();
  const useRemoteSandbox = Boolean(envTmn && envSecret && process.env.VNP_USE_REMOTE === 'true');

  return {
    tmnCode: envTmn || 'TDVVNP01',
    hashSecret: envSecret || 'TUYENDUNGVIETVNPAYSANDBOXSECRET2026',
    vnpUrl: useRemoteSandbox
      ? process.env.VNP_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html'
      : `${origin}/thanh-toan/vnpay-demo`,
    returnUrl: process.env.VNP_RETURN_URL || `${origin}/api/vnpay/return`,
    mode: useRemoteSandbox ? ('remote_sandbox' as const) : ('local_sandbox_demo' as const),
  };
}

export function formatVnpDate(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}` +
    `${pad(date.getMonth() + 1)}` +
    `${pad(date.getDate())}` +
    `${pad(date.getHours())}` +
    `${pad(date.getMinutes())}` +
    `${pad(date.getSeconds())}`
  );
}

export function sortAndEncodeVnpParams(params: Record<string, string | number>): {
  sortedKeys: string[];
  signData: string;
  queryString: string;
} {
  const sortedKeys = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort();

  const pairs = sortedKeys.map((key) => {
    const encodedKey = encodeURIComponent(key);
    const encodedVal = encodeURIComponent(String(params[key])).replace(/%20/g, '+');
    return `${encodedKey}=${encodedVal}`;
  });

  const joined = pairs.join('&');
  return {
    sortedKeys,
    signData: joined,
    queryString: joined,
  };
}

export function hmacSha512(secret: string, data: string): string {
  return crypto.createHmac('sha512', secret).update(Buffer.from(data, 'utf-8')).digest('hex');
}

export function buildSignedVnpUrl(
  baseUrl: string,
  params: Record<string, string | number>,
  hashSecret: string
): string {
  const { signData, queryString } = sortAndEncodeVnpParams(params);
  const secureHash = hmacSha512(hashSecret, signData);
  return `${baseUrl}?${queryString}&vnp_SecureHash=${secureHash}`;
}

export function verifyVnpReturnParams(
  searchParams: URLSearchParams,
  hashSecret: string
): { valid: boolean; responseCode: string; txnRef: string; amountVnd: number; bankCode: string; transactionNo: string } {
  const receivedHash = searchParams.get('vnp_SecureHash') || '';
  const rawParams: Record<string, string> = {};

  searchParams.forEach((value, key) => {
    if (key.startsWith('vnp_') && key !== 'vnp_SecureHash' && key !== 'vnp_SecureHashType') {
      rawParams[key] = value;
    }
  });

  const { signData } = sortAndEncodeVnpParams(rawParams);
  const expectedHash = hmacSha512(hashSecret, signData);

  return {
    valid: Boolean(receivedHash) && receivedHash.toLowerCase() === expectedHash.toLowerCase(),
    responseCode: searchParams.get('vnp_ResponseCode') || '99',
    txnRef: searchParams.get('vnp_TxnRef') || '',
    amountVnd: Math.round(Number(searchParams.get('vnp_Amount') || '0') / 100),
    bankCode: searchParams.get('vnp_BankCode') || 'VNPAY',
    transactionNo: searchParams.get('vnp_TransactionNo') || '',
  };
}
