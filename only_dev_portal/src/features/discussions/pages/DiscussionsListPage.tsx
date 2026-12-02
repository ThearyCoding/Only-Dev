import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, MessageSquareReply, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  useDeleteDiscussionMutation,
  useGetManageDiscussionsQuery,
  useReplyDiscussionMutation,
  useToggleDiscussionResolvedMutation,
} from '@/features/discussions/api/discussionsApi';
import type { DiscussionRecord } from '@/features/discussions/types';

export function DiscussionsListPage() {
  const [resolvedFilter, setResolvedFilter] = useState<'all' | 'false' | 'true'>('all');
  const [replyTarget, setReplyTarget] = useState<DiscussionRecord | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DiscussionRecord | null>(null);

  const { data, isLoading } = useGetManageDiscussionsQuery({
    page: 1,
    limit: 50,
    ...(resolvedFilter !== 'all' ? { resolved: resolvedFilter } : {}),
  });

  const [replyDiscussion, { isLoading: isReplying }] = useReplyDiscussionMutation();
  const [toggleResolved] = useToggleDiscussionResolvedMutation();
  const [deleteDiscussion, { isLoading: isDeleting }] = useDeleteDiscussionMutation();

  const handleReplySubmit = async () => {
    if (!replyTarget || !replyBody.trim()) return;
    try {
      await replyDiscussion({ id: replyTarget._id, body: replyBody.trim() }).unwrap();
      toast.success('Reply posted');
      setReplyTarget(null);
      setReplyBody('');
    } catch {
      toast.error('Failed to post reply');
    }
  };

  const handleToggleResolved = async (record: DiscussionRecord) => {
    try {
      await toggleResolved(record._id).unwrap();
      toast.success(record.is_resolved ? 'Marked as unresolved' : 'Marked as resolved');
    } catch {
      toast.error('Failed to update discussion status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDiscussion(deleteTarget._id).unwrap();
      toast.success('Discussion deleted');
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete discussion');
    }
  };

  const columns: ColumnDef<DiscussionRecord>[] = [
    {
      accessorKey: 'title',
      header: 'Question',
      cell: ({ row }) => (
        <div className="max-w-md space-y-1">
          <div className="font-medium">{row.original.title}</div>
          <div className="line-clamp-2 text-xs text-muted-foreground">{row.original.body}</div>
        </div>
      ),
    },
    {
      id: 'course',
      header: 'Course',
      cell: ({ row }) => (
        <span className="text-sm">{row.original.course_id?.title ?? 'Unknown Course'}</span>
      ),
    },
    {
      id: 'student',
      header: 'Student',
      cell: ({ row }) => (
        <div className="text-sm">
          <div>{row.original.user_id?.full_name ?? 'Student'}</div>
          <div className="text-xs text-muted-foreground">{row.original.user_id?.email ?? ''}</div>
        </div>
      ),
    },
    {
      id: 'replies',
      header: 'Replies',
      cell: ({ row }) => (
        <Badge variant="secondary">{row.original.replies?.length ?? 0}</Badge>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.is_resolved ? 'default' : 'outline'}>
          {row.original.is_resolved ? 'Resolved' : 'Open'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setReplyTarget(row.original);
              setReplyBody('');
            }}
            title="Reply as Instructor"
          >
            <MessageSquareReply className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleToggleResolved(row.original)}
            title={row.original.is_resolved ? 'Reopen question' : 'Mark resolved'}
          >
            <CheckCircle2
              className={`h-4 w-4 ${row.original.is_resolved ? 'text-emerald-600' : 'text-muted-foreground'}`}
            />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteTarget(row.original)}
            title="Delete discussion"
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Q&A Discussions"
        description="Answer student questions and moderate course discussions."
      />

      <div className="flex items-center justify-between gap-4">
        <Select
          value={resolvedFilter}
          onValueChange={(val) => setResolvedFilter(val as 'all' | 'false' | 'true')}
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Questions</SelectItem>
            <SelectItem value="false">Open Only</SelectItem>
            <SelectItem value="true">Resolved Only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={data?.discussions ?? []}
        isLoading={isLoading}
        searchPlaceholder="Search questions..."
      />

      <Dialog open={!!replyTarget} onOpenChange={(open) => !open && setReplyTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reply to Question</DialogTitle>
            <DialogDescription>{replyTarget?.title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <p className="rounded-md bg-muted p-3 text-sm">{replyTarget?.body}</p>
            <Textarea
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              placeholder="Write your instructor answer..."
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplyTarget(null)}>
              Cancel
            </Button>
            <Button onClick={handleReplySubmit} disabled={isReplying || !replyBody.trim()}>
              {isReplying ? 'Posting...' : 'Post Answer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Discussion"
        description={`Are you sure you want to delete "${deleteTarget?.title ?? ''}"?`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
