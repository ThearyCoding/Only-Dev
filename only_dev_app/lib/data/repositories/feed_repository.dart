import '../../features/feed/model/feed_item.dart';
import '../datasources/feed_remote_data_source.dart';

/// Lesson videos for the TikTok-style Feed tab (`GET /feed`).
abstract class FeedRepository {
  Future<FeedPage> getFeed({String? cursor, int limit = 10});
}

class FeedRepositoryImpl implements FeedRepository {
  final FeedRemoteDataSource _remoteDataSource;

  FeedRepositoryImpl(this._remoteDataSource);

  @override
  Future<FeedPage> getFeed({String? cursor, int limit = 10}) =>
      _remoteDataSource.getFeed(cursor: cursor, limit: limit);
}
