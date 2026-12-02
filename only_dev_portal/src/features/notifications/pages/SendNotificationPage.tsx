import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Send } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormPageLayout } from '@/components/shared/FormPageLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useGetManageCoursesQuery } from '@/features/courses/api/coursesApi';
import { useSendNotificationMutation } from '@/features/notifications/api/notificationsApi';
import type { NotificationTargetType } from '@/features/notifications/types';
import { useGetRolesQuery } from '@/features/roles/api/rolesApi';
import { useGetUsersQuery } from '@/features/users/api/usersApi';

const notificationSchema = z.object({
  title: z.string().min(2, 'Title is required'),
  body: z.string().min(4, 'Message body is required'),
  targetType: z.enum(['all', 'role', 'user', 'course']),
  targetValue: z.string().optional(),
});

type NotificationFormValues = z.infer<typeof notificationSchema>;

export function SendNotificationPage() {
  const navigate = useNavigate();
  const [sendNotification, { isLoading }] = useSendNotificationMutation();

  const { data: roles = [] } = useGetRolesQuery();
  const { data: usersData } = useGetUsersQuery({ limit: 50 });
  const { data: coursesData } = useGetManageCoursesQuery({ limit: 50 });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<NotificationFormValues>({
    resolver: zodResolver(notificationSchema),
    defaultValues: {
      title: '',
      body: '',
      targetType: 'all',
      targetValue: '',
    },
  });

  const targetType = watch('targetType');
  const targetValue = watch('targetValue');

  const onSubmit = async (values: NotificationFormValues) => {
    if (values.targetType !== 'all' && !values.targetValue) {
      toast.error('Please select a target audience');
      return;
    }

    try {
      const log = await sendNotification(values).unwrap();
      toast.success(
        `Notification logged (${log.success_count}/${log.tokens_count} devices delivered)`,
      );
      navigate('/notifications');
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        'Failed to send notification';
      toast.error(message);
    }
  };

  return (
    <FormPageLayout
      backTo="/notifications"
      backLabel="Back to Notifications"
      title="Send Push Notification"
      description="Broadcast to all registered devices or target a specific role, course, or user."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="notif-title">Title</Label>
          <Input
            id="notif-title"
            placeholder="New Flutter 3.24 Course Available!"
            {...register('title')}
          />
          {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="notif-body">Message Body</Label>
          <Textarea
            id="notif-body"
            rows={4}
            placeholder="Check out our latest curriculum updates..."
            {...register('body')}
          />
          {errors.body && <p className="text-xs text-destructive">{errors.body.message}</p>}
        </div>

        <div className="space-y-2">
          <Label>Target Audience</Label>
          <Select
            value={targetType}
            onValueChange={(val) => {
              setValue('targetType', val as NotificationTargetType, { shouldDirty: true });
              setValue('targetValue', '');
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Active Devices</SelectItem>
              <SelectItem value="role">Users by Role</SelectItem>
              <SelectItem value="course">Students Enrolled in Course</SelectItem>
              <SelectItem value="user">Specific User</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {targetType === 'role' && (
          <div className="space-y-2 rounded-md border p-3 bg-muted/20">
            <Label>Select Role</Label>
            <Select
              value={targetValue || ''}
              onValueChange={(val) => setValue('targetValue', val, { shouldDirty: true })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose role" />
              </SelectTrigger>
              <SelectContent>
                {roles.map((r) => (
                  <SelectItem key={r._id} value={r.name}>
                    {r.display_name} ({r.name})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {targetType === 'course' && (
          <div className="space-y-2 rounded-md border p-3 bg-muted/20">
            <Label>Select Course</Label>
            <Select
              value={targetValue || ''}
              onValueChange={(val) => setValue('targetValue', val, { shouldDirty: true })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose course" />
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
        )}

        {targetType === 'user' && (
          <div className="space-y-2 rounded-md border p-3 bg-muted/20">
            <Label>Select User</Label>
            <Select
              value={targetValue || ''}
              onValueChange={(val) => setValue('targetValue', val, { shouldDirty: true })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose user" />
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
        )}

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={() => navigate('/notifications')}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Send Notification
          </Button>
        </div>
      </form>
    </FormPageLayout>
  );
}
