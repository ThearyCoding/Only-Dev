import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface ModulePlaceholderPageProps {
  title: string;
  description: string;
  phase: string;
}

export function ModulePlaceholderPage({ title, description, phase }: ModulePlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <Card>
        <CardHeader>
          <CardTitle>{phase} — Ready to Implement</CardTitle>
          <CardDescription>
            This module is wired to RBAC route guards and ready for CRUD implementation.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          See <code>docs/portal_architecture_plan.md</code> for the endpoint mapping and component specs.
        </CardContent>
      </Card>
    </div>
  );
}
