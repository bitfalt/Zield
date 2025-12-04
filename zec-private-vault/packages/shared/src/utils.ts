import { TOKENS } from './constants';

/**
 * Format token amount for display
 */
export function formatTokenAmount(
  amount: string | bigint,
  tokenSymbol: string,
  maxDecimals = 6
): string {
  const token = Object.values(TOKENS).find((t) => t.symbol === tokenSymbol);
  const decimals = token?.decimals || 8;

  const amountBigInt = typeof amount === 'string' ? BigInt(amount) : amount;
  const divisor = BigInt(10 ** decimals);
  const wholePart = amountBigInt / divisor;
  const fractionalPart = amountBigInt % divisor;

  const fractionalStr = fractionalPart.toString().padStart(decimals, '0');
  const trimmedFractional = fractionalStr.slice(0, maxDecimals).replace(/0+$/, '');

  if (trimmedFractional) {
    return `${wholePart}.${trimmedFractional}`;
  }
  return wholePart.toString();
}

/**
 * Parse token amount from user input
 */
export function parseTokenAmount(input: string, tokenSymbol: string): bigint {
  const token = Object.values(TOKENS).find((t) => t.symbol === tokenSymbol);
  const decimals = token?.decimals || 8;

  const [whole, fractional = ''] = input.split('.');
  const paddedFractional = fractional.padEnd(decimals, '0').slice(0, decimals);

  return BigInt(whole + paddedFractional);
}

/**
 * Shorten address for display
 */
export function shortenAddress(address: string, chars = 4): string {
  if (!address) return '';
  if (address.length <= chars * 2 + 2) return address;
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

/**
 * Format timestamp to readable string
 */
export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Calculate estimated time remaining
 */
export function getTimeRemaining(estimatedCompletionTime: number): string {
  const now = Date.now();
  const remaining = estimatedCompletionTime - now;

  if (remaining <= 0) return 'Any moment now...';

  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);

  if (minutes > 0) {
    return `~${minutes}m ${seconds}s remaining`;
  }
  return `~${seconds}s remaining`;
}

/**
 * Generate a random ID for transactions
 */
export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Validate Zcash shielded address format
 */
export function isValidZcashShieldedAddress(address: string): boolean {
  // Testnet shielded addresses start with 'ztestsapling'
  // Mainnet shielded addresses start with 'zs'
  return address.startsWith('ztestsapling') || address.startsWith('zs');
}

/**
 * Validate Aztec address format
 */
export function isValidAztecAddress(address: string): boolean {
  // Aztec addresses are 32-byte hex strings
  return /^0x[a-fA-F0-9]{64}$/.test(address);
}

/**
 * Validate Starknet/Ztarknet address format
 */
export function isValidStarknetAddress(address: string): boolean {
  // Starknet addresses are typically 64 hex characters (with optional 0x prefix)
  return /^0x[a-fA-F0-9]{1,64}$/.test(address);
}

/**
 * Sleep utility for async operations
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Calculate APY from exchange rate changes
 */
export function calculateAPY(
  currentRate: string,
  previousRate: string,
  daysElapsed: number
): string {
  const current = parseFloat(currentRate);
  const previous = parseFloat(previousRate);

  if (previous === 0 || daysElapsed === 0) return '0.00';

  const dailyReturn = (current - previous) / previous / daysElapsed;
  const apy = ((1 + dailyReturn) ** 365 - 1) * 100;

  return apy.toFixed(2);
}

