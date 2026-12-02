export interface ApiEnvelope<T> {
  success: boolean;
  status_code: number;
  data: T;
  timestamp: string;
}

export interface ApiErrorPayload {
  status: number;
  message: string;
}
