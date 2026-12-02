import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { FormPageLayout } from '@/components/shared/FormPageLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import { useCreateAnnouncementMutation } from '@/features/announcements/api/announcementsApi';
import { useGetManageCoursesQuery } from '@/features/courses/api/coursesApi';

export function AnnouncementFormPage() {
  const navigate = useNavigate();
  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [notifyStudents, setNotifyStudents] = useState(true);

  const { data: coursesData } = useGetManageCoursesQuery({ page: 1, limit: 100 });
  const [createAnnouncement, { isLoading }] = useCreateAnnouncementMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId || title.trim().length < 3 || body.trim().length < 3) {
      toast.error('Select a course and enter a title and message');
      return;
    }

    try {
      await createAnnouncement({
        courseId,
        title: title.trim(),
        body: body.trim(),
        isPinned,
        notifyStudents,
      }).unwrap();
      toast.success('Announcement posted');
      navigate('/announcements');
    } catch {
      toast.error('Failed to post announcement');
    }
  };

  return (
    <FormPageLayout
      title="New Course Announcement"
      description="Share updates, schedule changes, or resources with students."
      backTo="/announcements"
      backLabel="Back to Announcements"
    >
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Announcement Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Course</Label>
              <Select value={courseId} onValueChange={setCourseId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select course" />
                </SelectTrigger>
                <SelectContent>
                  {(coursesData?.courses ?? []).map((course) => (
                    <SelectItem key={course._id} value={course._id}>
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="New bonus module released!"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="body">Message</Label>
              <Textarea
                id="body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your announcement..."
                rows={5}
                required
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="pinned"
                checked={isPinned}
                onCheckedChange={(checked) => setIsPinned(checked === true)}
              />
              <Label htmlFor="pinned" className="cursor-pointer">
                Pin this announcement to the top
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="notify"
                checked={notifyStudents}
                onCheckedChange={(checked) => setNotifyStudents(checked === true)}
              />
              <Label htmlFor="notify" className="cursor-pointer">
                Send push notification to enrolled students
              </Label>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => navigate('/announcements')}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Posting...' : 'Post Announcement'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </FormPageLayout>
  );
}
