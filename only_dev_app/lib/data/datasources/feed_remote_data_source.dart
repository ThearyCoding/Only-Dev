import '../../features/feed/model/feed_item.dart';
import '../../service/api/api_endpoints.dart';
import '../../service/api/dio_client.dart';

abstract class FeedRemoteDataSource {
  Future<FeedPage> getFeed({String? cursor, int limit = 10});
}

class FeedRemoteDataSourceImpl implements FeedRemoteDataSource {
  final DioClient _dioClient;

  FeedRemoteDataSourceImpl(this._dioClient);

  @override
  Future<FeedPage> getFeed({String? cursor, int limit = 10}) async {
    final response = await _dioClient.get(
      ApiEndpoints.feed,
      queryParameters: {
        'limit': limit,
        if (cursor != null && cursor.isNotEmpty) 'cursor': cursor,
      },
    );
    final data = response.data is Map ? response.data['data'] : null;
    if (data is Map) {
      return FeedPage.fromMap(data.cast<String, dynamic>());
    }
    throw Exception('Failed to load the feed');
  }
}
