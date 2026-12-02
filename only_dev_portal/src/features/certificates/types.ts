export interface CertificateRecord {
  _id: string;
  certificate_code: string;
  user_id?: {
    _id: string;
    full_name: string;
    email: string;
  } | null;
  course_id?: {
    _id: string;
    title: string;
  } | null;
  issued_at: string;
  status: 'active' | 'revoked';
  issued_by: 'system' | 'admin';
}

export interface CertificatesListResponse {
  certificates: CertificateRecord[];
  total: number;
  page: number;
  total_pages: number;
}

export interface IssueCertificatePayload {
  userId: string;
  courseId: string;
}
