import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { FormDialog } from '@/components/shared/FormDialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useGetManageCoursesQuery } from '@/features/courses/api/coursesApi';
import { useGrantEnrollmentMutation } from '@/features/enrollments/api/enrollmentsApi';
import { useGetUsersQuery } from '@/features/users/api/usersApi';

interface GrantEnrollmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GrantEnrollmentDialog({ open, onOpenChange }: GrantEnrollmentDialogProps) {
  const { data: usersData } = useGetUsersQuery({ limit: 50 }, { skip: !open });
  const { data: coursesData } = useGetManageCoursesQuery({ limit: 50 }, { skip: !open });
  const [grantEnrollment, { isLoading }] = useGrantEnrollmentMutation();

  const [userId, setUserId] = useState('');
  const [courseId, setCourseId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !courseId) {
      toast.error('Select both a user and a course');
      return;
    }

    try {
      await grantEnrollment({ userId, courseId }).unwrap();
      toast.success('Course access granted');
      setUserId('');
      setCourseId('');
      onOpenChange(false);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to grant access';
      toast.error(message);
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Grant Course Access"
      description="Enroll a student or user into a course manually."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label>Student / User</Label>
          <Select value={userId} onValueChange={setUserId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a user" />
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

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            Grant Access
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
