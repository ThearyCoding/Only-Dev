import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:only_dev_app/features/discussions/model/discussion_model.dart';
import 'package:only_dev_app/features/discussions/provider/discussions_provider.dart';
import 'package:only_dev_app/utils/app_toast_utils.dart';
import 'package:only_dev_app/utils/auth_guard_utils.dart';
import 'package:only_dev_app/widgets/app_widgets/app_image_widget.dart';
import 'package:only_dev_app/widgets/app_widgets/app_textfield_widget.dart';

class CourseDiscussionsScreen extends ConsumerWidget {
  const CourseDiscussionsScreen({
    super.key,
    required this.courseId,
    this.courseTitle,
    this.lessonId,
  });

  final String courseId;
  final String? courseTitle;
  final String? lessonId;

  DiscussionsQueryParams get _queryParams =>
      (courseId: courseId, lessonId: lessonId);

  Future<void> _showAskDialog(BuildContext context, WidgetRef ref) async {
    final loggedIn = await AuthGuard.requireAuth(
      context,
      title: 'Sign In to Ask a Question',
      message: 'Please sign in to post a question in this course Q&A.',
    );
    if (!loggedIn || !context.mounted) return;

    final titleController = TextEditingController();
    final bodyController = TextEditingController();

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (sheetCtx) => Padding(
        padding: EdgeInsets.only(
          left: 20,
          right: 20,
          top: 20,
          bottom: MediaQuery.of(sheetCtx).viewInsets.bottom + 20,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Ask a Question',
              style: Theme.of(sheetCtx).textTheme.titleLarge,
            ),
            const SizedBox(height: 16),
            AppTextField(
              controller: titleController,
              labelText: 'Question Title',
              hintText: 'Summarize your question...',
              isRequired: true,
            ),
            const SizedBox(height: 12),
            AppTextField(
              controller: bodyController,
              labelText: 'Details',
              hintText: 'Provide context or code snippets...',
              minLines: 3,
              maxLines: 5,
              isRequired: true,
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: () async {
                if (titleController.text.trim().length < 3 ||
                    bodyController.text.trim().length < 3) {
                  AppToastUtils.error('Please enter a title and details.');
                  return;
                }
                final ok = await ref
                    .read(discussionsProvider(_queryParams).notifier)
                    .askQuestion(
                      title: titleController.text,
                      body: bodyController.text,
                    );
                if (!sheetCtx.mounted) return;
                if (ok) {
                  Navigator.pop(sheetCtx);
                  AppToastUtils.success('Question posted!');
                } else {
                  AppToastUtils.error('Failed to post question.');
                }
              },
              child: const Text('Post Question'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _showReplyDialog(
    BuildContext context,
    WidgetRef ref,
    DiscussionModel discussion,
  ) async {
    final loggedIn = await AuthGuard.requireAuth(
      context,
      title: 'Sign In to Reply',
      message: 'Please sign in to reply to this question.',
    );
    if (!loggedIn || !context.mounted) return;

    final replyController = TextEditingController();
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (sheetCtx) => Padding(
        padding: EdgeInsets.only(
          left: 20,
          right: 20,
          top: 20,
          bottom: MediaQuery.of(sheetCtx).viewInsets.bottom + 20,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Reply to "${discussion.title}"',
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(sheetCtx).textTheme.titleMedium,
            ),
            const SizedBox(height: 12),
            AppTextField(
              controller: replyController,
              labelText: 'Your Answer',
              hintText: 'Write a helpful reply...',
              minLines: 3,
              maxLines: 5,
              isRequired: true,
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: () async {
                if (replyController.text.trim().isEmpty) {
                  AppToastUtils.error('Please write a reply.');
                  return;
                }
                final ok = await ref
                    .read(discussionsProvider(_queryParams).notifier)
                    .addReply(
                      discussionId: discussion.id,
                      body: replyController.text,
                    );
                if (!sheetCtx.mounted) return;
                if (ok) {
                  Navigator.pop(sheetCtx);
                  AppToastUtils.success('Reply posted!');
                } else {
                  AppToastUtils.error('Failed to post reply.');
                }
              },
              child: const Text('Post Reply'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(discussionsProvider(_queryParams));
    final notifier = ref.read(discussionsProvider(_queryParams).notifier);

    return Scaffold(
      appBar: AppBar(
        title: Text(courseTitle ?? 'Course Q&A'),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showAskDialog(context, ref),
        icon: const Icon(Icons.add_comment_outlined),
        label: const Text('Ask Question'),
      ),
      body: RefreshIndicator(
        onRefresh: notifier.loadDiscussions,
        child: _buildBody(context, ref, state, notifier),
      ),
    );
  }

  Widget _buildBody(
    BuildContext context,
    WidgetRef ref,
    DiscussionsState state,
    DiscussionsNotifier notifier,
  ) {
    if (state.isLoading && state.items.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    if (state.items.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(24),
        children: [
          const SizedBox(height: 90),
          Icon(
            Icons.forum_outlined,
            size: 64,
            color: Theme.of(context).colorScheme.primary,
          ),
          const SizedBox(height: 16),
          Text(
            'No Questions Yet',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 8),
          Text(
            'Be the first to ask a question or start a discussion for this course.',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                ),
          ),
        ],
      );
    }

    return ListView.separated(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 88),
      itemCount: state.items.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final item = state.items[index];
        return _DiscussionCard(
          discussion: item,
          onReply: () => _showReplyDialog(context, ref, item),
        );
      },
    );
  }
}

class _DiscussionCard extends StatelessWidget {
  const _DiscussionCard({
    required this.discussion,
    required this.onReply,
  });

  final DiscussionModel discussion;
  final VoidCallback onReply;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: colorScheme.outlineVariant),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                AppCircleAvatar(
                  imageUrl: discussion.authorAvatar ?? '',
                  radius: 16,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    discussion.authorName ?? 'Student',
                    style: Theme.of(context).textTheme.labelLarge,
                  ),
                ),
                if (discussion.isResolved)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: colorScheme.primaryContainer,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      'Resolved',
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: colorScheme.onPrimaryContainer,
                            fontWeight: FontWeight.w600,
                          ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 10),
            Text(
              discussion.title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
            ),
            const SizedBox(height: 6),
            Text(
              discussion.body,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: colorScheme.onSurfaceVariant,
                  ),
            ),
            if (discussion.replies.isNotEmpty) ...[
              const SizedBox(height: 12),
              const Divider(height: 1),
              const SizedBox(height: 10),
              ...discussion.replies.map(
                (reply) => Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: reply.isInstructorReply
                          ? colorScheme.primaryContainer.withValues(alpha: 0.35)
                          : colorScheme.surfaceContainerHighest
                              .withValues(alpha: 0.4),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Text(
                              reply.authorName ?? 'Member',
                              style: Theme.of(context)
                                  .textTheme
                                  .labelMedium
                                  ?.copyWith(fontWeight: FontWeight.w600),
                            ),
                            if (reply.isInstructorReply) ...[
                              const SizedBox(width: 6),
                              Text(
                                'Instructor',
                                style: Theme.of(context)
                                    .textTheme
                                    .labelSmall
                                    ?.copyWith(
                                      color: colorScheme.primary,
                                      fontWeight: FontWeight.w700,
                                    ),
                              ),
                            ],
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(
                          reply.body,
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
            const SizedBox(height: 4),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton.icon(
                onPressed: onReply,
                icon: const Icon(Icons.reply_rounded, size: 18),
                label: Text(
                  discussion.replies.isEmpty
                      ? 'Reply'
                      : 'Reply (${discussion.replies.length})',
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
