import 'dart:convert';
import 'dart:developer';

import 'package:flutter/foundation.dart';
import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';

import '../../data/models/models.dart';

/// Local offline cache contract for course catalog and full curriculum details.
abstract class CourseCacheService {
  Future<void> saveCourses(List<CourseModel> courses);
  Future<List<CourseModel>> getCachedCourses();
  Future<void> saveCourseDetail(CourseModel course);
  Future<CourseModel?> getCachedCourseDetail(String courseId);
  Future<void> clearCache();
}

/// SQLite-backed [CourseCacheService] powered by `sqflite`.
class SqfliteCourseCacheService implements CourseCacheService {
  static const String _dbName = 'only_dev_course_cache.db';
  static const int _dbVersion = 1;
  static const String _coursesTable = 'courses';
  static const String _courseDetailsTable = 'course_details';

  Database? _database;

  Future<Database?> _getDatabase() async {
    if (kIsWeb) return null;
    if (_database != null && _database!.isOpen) return _database;

    final dbPath = await getDatabasesPath();
    final path = p.join(dbPath, _dbName);
    _database = await openDatabase(
      path,
      version: _dbVersion,
      onCreate: (db, version) async {
        await db.execute('''
          CREATE TABLE $_coursesTable (
            id TEXT PRIMARY KEY,
            sort_order INTEGER NOT NULL,
            json_data TEXT NOT NULL,
            updated_at INTEGER NOT NULL
          )
        ''');
        await db.execute('''
          CREATE TABLE $_courseDetailsTable (
            course_id TEXT PRIMARY KEY,
            json_data TEXT NOT NULL,
            updated_at INTEGER NOT NULL
          )
        ''');
      },
    );
    return _database;
  }

  @override
  Future<void> saveCourses(List<CourseModel> courses) async {
    try {
      final db = await _getDatabase();
      if (db == null) return;

      final now = DateTime.now().millisecondsSinceEpoch;
      final batch = db.batch();
      batch.delete(_coursesTable);
      for (int i = 0; i < courses.length; i++) {
        final course = courses[i];
        if (course.id.isEmpty) continue;
        batch.insert(
          _coursesTable,
          {
            'id': course.id,
            'sort_order': i,
            'json_data': jsonEncode(course.toMap()),
            'updated_at': now,
          },
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }
      await batch.commit(noResult: true);
    } catch (e) {
      log('SqfliteCourseCacheService.saveCourses error: $e');
    }
  }

  @override
  Future<List<CourseModel>> getCachedCourses() async {
    try {
      final db = await _getDatabase();
      if (db == null) return [];

      final rows = await db.query(
        _coursesTable,
        orderBy: 'sort_order ASC',
      );
      return rows
          .map((row) {
            final raw = row['json_data']?.toString();
            if (raw == null || raw.isEmpty) return null;
            final decoded = jsonDecode(raw) as Map<String, dynamic>;
            return CourseModel.fromMap(decoded);
          })
          .whereType<CourseModel>()
          .toList();
    } catch (e) {
      log('SqfliteCourseCacheService.getCachedCourses error: $e');
      return [];
    }
  }

  @override
  Future<void> saveCourseDetail(CourseModel course) async {
    if (course.id.isEmpty) return;
    try {
      final db = await _getDatabase();
      if (db == null) return;

      await db.insert(
        _courseDetailsTable,
        {
          'course_id': course.id,
          'json_data': jsonEncode(course.toMap()),
          'updated_at': DateTime.now().millisecondsSinceEpoch,
        },
        conflictAlgorithm: ConflictAlgorithm.replace,
      );
    } catch (e) {
      log('SqfliteCourseCacheService.saveCourseDetail error: $e');
    }
  }

  @override
  Future<CourseModel?> getCachedCourseDetail(String courseId) async {
    if (courseId.isEmpty) return null;
    try {
      final db = await _getDatabase();
      if (db == null) return null;

      final rows = await db.query(
        _courseDetailsTable,
        where: 'course_id = ?',
        whereArgs: [courseId],
        limit: 1,
      );
      if (rows.isEmpty) return null;

      final raw = rows.first['json_data']?.toString();
      if (raw == null || raw.isEmpty) return null;
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      return CourseModel.fromMap(decoded);
    } catch (e) {
      log('SqfliteCourseCacheService.getCachedCourseDetail error: $e');
      return null;
    }
  }

  @override
  Future<void> clearCache() async {
    try {
      final db = await _getDatabase();
      if (db == null) return;
      await db.delete(_coursesTable);
      await db.delete(_courseDetailsTable);
    } catch (e) {
      log('SqfliteCourseCacheService.clearCache error: $e');
    }
  }
}
