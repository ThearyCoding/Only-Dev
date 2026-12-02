import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { FormPageLayout } from '@/components/shared/FormPageLayout';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useIssueCertificateMutation } from '@/features/certificates/api/certificatesApi';
import { useGetManageCoursesQuery } from '@/features/courses/api/coursesApi';
import { useGetUsersQuery } from '@/features/users/api/usersApi';

export function IssueCertificatePage() {
  const navigate = useNavigate();
  const { data: usersData } = useGetUsersQuery({ limit: 50 });
  const { data: coursesData } = useGetManageCoursesQuery({ limit: 50 });
  const [issueCertificate, { isLoading }] = useIssueCertificateMutation();

  const [userId, setUserId] = useState('');
  const [courseId, setCourseId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !courseId) {
      toast.error('Select both a student and a course');
      return;
    }

    try {
      const cert = await issueCertificate({ userId, courseId }).unwrap();
      toast.success(`Issued certificate ${cert.certificate_code}`);
      navigate('/certificates');
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        'Failed to issue certificate';
      toast.error(message);
    }
  };

  return (
    <FormPageLayout
      backTo="/certificates"
      backLabel="Back to Certificates"
      title="Issue Certificate"
      description="Manually issue a verified completion certificate to a student."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label>Student / User</Label>
          <Select value={userId} onValueChange={setUserId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a student" />
            </SelectTrigger>
            <SelectContent>
              {(usersData?.users ?? []).map((u) => (
                <SelectItem key={u._id} value={u._id}>
                  {u.full_name} ({u.email})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Course</Label>
          <Select value={courseId} onValueChange={setCourseId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a course" />
            </SelectTrigger>
            <SelectContent>
              {(coursesData?.courses ?? []).map((c) => (
                <SelectItem key={c._id} value={c._id}>
                  {c.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={() => navigate('/certificates')}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            Issue Certificate
          </Button>
        </div>
      </form>
    </FormPageLayout>
  );
}
