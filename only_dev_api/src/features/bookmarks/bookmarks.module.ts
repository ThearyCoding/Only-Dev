import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CoursesModule } from '../courses/courses.module.js';
import { BookmarksController } from './controller/bookmarks.controller.js';
import { Bookmark, BookmarkSchema } from './schemas/bookmark.schema.js';
import { BookmarksService } from './service/bookmarks.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Bookmark.name, schema: BookmarkSchema }]),
    CoursesModule,
  ],
  controllers: [BookmarksController],
  providers: [BookmarksService],
  exports: [BookmarksService],
})
export class BookmarksModule {}
