export type PaymentMethod = 'Card' | 'UPI' | 'NetBanking';
export type PaymentStatus = 'Paid' | 'Refunded' | 'Partial Refund';

export interface PaymentRecord {
  transactionId: string;
  authCode: string;
  method: PaymentMethod;
  maskedAccount: string;
  cardHolder?: string;
  amountPaid: number;
  refundedAmount: number;
  status: PaymentStatus;
  paidAt: string;
  refundedAt?: string;
}

export interface PaymentInput {
  method: PaymentMethod;
  amount: number;
  cardHolder?: string;
  cardNumber?: string;
  expiry?: string;
  cvv?: string;
  upiId?: string;
  bankName?: string;
}

/**
 * Encapsulates payment validation, authorization simulation, and refund processing.
 */
export class PaymentProcessor {
  public static validate(input: PaymentInput): string | null {
    if (input.amount <= 0) {
      return 'Payment amount must be greater than zero.';
    }

    if (input.method === 'Card') {
      const digits = (input.cardNumber ?? '').replace(/\D/g, '');
      if (!input.cardHolder?.trim()) {
        return 'Cardholder name is required.';
      }
      if (digits.length < 13 || digits.length > 19) {
        return 'Enter a valid 13–19 digit card number.';
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test((input.expiry ?? '').trim())) {
        return 'Expiry must use MM/YY format.';
      }
      if (!/^\d{3,4}$/.test((input.cvv ?? '').trim())) {
        return 'CVV must be 3 or 4 digits.';
      }
    } else if (input.method === 'UPI') {
      const upi = (input.upiId ?? '').trim();
      if (!/^[\w.\-]+@[\w.\-]+$/.test(upi)) {
        return 'Enter a valid UPI ID (e.g., guest@upi).';
      }
    } else if (input.method === 'NetBanking') {
      if (!input.bankName?.trim()) {
        return 'Please select a bank for NetBanking.';
      }
    }

    return null;
  }

  public static authorize(input: PaymentInput): PaymentRecord {
    const validationError = PaymentProcessor.validate(input);
    if (validationError) {
      throw new Error(validationError);
    }

    let maskedAccount = '';
    if (input.method === 'Card') {
      const digits = (input.cardNumber ?? '').replace(/\D/g, '');
      maskedAccount = `•••• •••• •••• ${digits.slice(-4)}`;
    } else if (input.method === 'UPI') {
      maskedAccount = (input.upiId ?? '').trim();
    } else {
      maskedAccount = `${input.bankName} Online`;
    }

    return {
      transactionId: `TXN-${Date.now().toString(36).toUpperCase()}-${randomCode(4)}`,
      authCode: `AUTH-${randomCode(6)}`,
      method: input.method,
      maskedAccount,
      cardHolder: input.cardHolder?.trim() || undefined,
      amountPaid: Math.round(input.amount * 100) / 100,
      refundedAmount: 0,
      status: 'Paid',
      paidAt: new Date().toISOString(),
    };
  }

  public static refund(record: PaymentRecord, refundAmount: number): PaymentRecord {
    const safeRefund = Math.min(
      record.amountPaid,
      Math.max(0, Math.round(refundAmount * 100) / 100)
    );
    const status: PaymentStatus =
      safeRefund >= record.amountPaid ? 'Refunded' : 'Partial Refund';

    return {
      ...record,
      refundedAmount: safeRefund,
      status,
      refundedAt: new Date().toISOString(),
    };
  }
}

function randomCode(length: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}
