import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent } from '@/components/ui/card';

interface FormPageLayoutProps {
  backTo: string;
  backLabel: string;
  title: string;
  description?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function FormPageLayout({
  backTo,
  backLabel,
  title,
  description,
  maxWidthClass = 'max-w-3xl',
  children,
}: FormPageLayoutProps) {
  return (
    <div className={`space-y-6 ${maxWidthClass}`}>
      <div>
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>
      </div>

      <PageHeader title={title} description={description} />

      <Card>
        <CardContent className="pt-6">{children}</CardContent>
      </Card>
    </div>
  );
}
