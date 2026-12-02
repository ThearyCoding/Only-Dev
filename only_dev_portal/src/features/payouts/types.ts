export type PayoutStatus = 'pending' | 'approved' | 'paid' | 'rejected';
export type PaymentMethod = 'bank_transfer' | 'aba' | 'paypal' | 'manual';

export interface EarningsSummary {
  gross_revenue_usd: number;
  platform_fee_usd: number;
  instructor_share_usd: number;
  total_paid_out_usd: number;
  pending_payouts_usd: number;
  available_balance_usd: number;
}

export interface PayoutRecord {
  _id: string;
  instructor_id?: {
    _id: string;
    full_name: string;
    email: string;
  } | null;
  amount_usd: number;
  status: PayoutStatus;
  payment_method: PaymentMethod;
  account_details?: string;
  notes?: string;
  created_at?: string;
  processed_at?: string;
}

export interface PayoutsListResponse {
  payouts: PayoutRecord[];
  total: number;
  page: number;
  total_pages: number;
}

export interface PayoutsQueryParams {
  page?: number;
  limit?: number;
  status?: string;
}

export interface RequestPayoutPayload {
  amountUsd: number;
  paymentMethod?: PaymentMethod;
  accountDetails?: string;
}

export interface UpdatePayoutStatusPayload {
  id: string;
  status: 'approved' | 'paid' | 'rejected';
  notes?: string;
}
