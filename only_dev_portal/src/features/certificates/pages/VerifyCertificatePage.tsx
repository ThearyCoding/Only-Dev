import { Award, CheckCircle2, Search, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useLazyVerifyCertificateQuery } from '@/features/certificates/api/certificatesApi';

export function VerifyCertificatePage() {
  const { code: routeCode } = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const [inputCode, setInputCode] = useState(routeCode ?? '');
  const [verifyCode, { data, isFetching, isError, error }] = useLazyVerifyCertificateQuery();

  useEffect(() => {
    if (routeCode && routeCode.trim().length > 0) {
      setInputCode(routeCode);
      verifyCode(routeCode);
    }
  }, [routeCode, verifyCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputCode.trim().toUpperCase();
    if (!trimmed) return;
    if (trimmed !== routeCode?.toUpperCase()) {
      navigate(`/verify/${encodeURIComponent(trimmed)}`);
    } else {
      verifyCode(trimmed);
    }
  };

  const errorMessage =
    error && 'data' in error && typeof error.data === 'object' && error.data !== null
      ? ((error.data as { message?: string }).message ?? 'Certificate not found')
      : 'Certificate not found or invalid code.';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Award className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Verify Only Dev Certificate</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Enter a certificate code (e.g. OD-2026-XXXXXXXX) to verify its authenticity.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Certificate Lookup</CardTitle>
            <CardDescription>Public verification for issued course certificates.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder="OD-2026-A1B2C3D4"
                className="font-mono uppercase"
              />
              <Button type="submit" disabled={isFetching || !inputCode.trim()}>
                <Search className="mr-2 h-4 w-4" />
                {isFetching ? 'Checking...' : 'Verify'}
              </Button>
            </form>

            {isError && routeCode && (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">Verification Failed</p>
                  <p className="mt-0.5 text-xs opacity-90">{errorMessage}</p>
                </div>
              </div>
            )}

            {data && !isFetching && !isError && (
              <div className="space-y-3 rounded-lg border bg-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {data.status === 'active' ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <ShieldAlert className="h-5 w-5 text-destructive" />
                    )}
                    <span className="font-mono text-sm font-semibold">{data.certificate_code}</span>
                  </div>
                  <Badge variant={data.status === 'active' ? 'default' : 'destructive'}>
                    {data.status === 'active' ? 'Valid' : 'Revoked'}
                  </Badge>
                </div>

                <dl className="grid grid-cols-1 gap-2 border-t pt-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted-foreground">Recipient</dt>
                    <dd className="font-medium">{data.user_id?.full_name ?? 'Student'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Course</dt>
                    <dd className="font-medium">{data.course_id?.title ?? 'Course'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Issued On</dt>
                    <dd className="font-medium">
                      {data.issued_at ? new Date(data.issued_at).toLocaleDateString() : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Issued By</dt>
                    <dd className="font-medium capitalize">{data.issued_by}</dd>
                  </div>
                </dl>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="text-center text-xs text-muted-foreground">
          <Link to="/login" className="underline hover:text-foreground">
            Admin &amp; Instructor Portal Login
          </Link>
        </div>
      </div>
    </div>
  );
}
