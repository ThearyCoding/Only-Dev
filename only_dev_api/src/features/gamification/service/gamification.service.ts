import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import {
  LearningStreak,
  LearningStreakDocument,
} from '../schemas/learning-streak.schema.js';

export const BADGE_DEFINITIONS = [
  { id: 'first_lesson', title: 'First Step', description: 'Completed your first lesson' },
  { id: 'streak_3', title: '3-Day Streak', description: 'Learned 3 days in a row' },
  { id: 'streak_7', title: 'Week Warrior', description: 'Learned 7 days in a row' },
  { id: 'lessons_10', title: 'Dedicated Learner', description: 'Completed 10 lessons' },
  {
    id: 'learning_path_completed',
    title: 'Path Finisher',
    description: 'Completed every course in a Learning Path',
  },
];

@Injectable()
export class GamificationService {
  constructor(
    @InjectModel(LearningStreak.name)
    private readonly streakModel: Model<LearningStreakDocument>,
  ) {}

  private toUtcDateKey(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  private evaluateBadges(doc: {
    currentStreakDays: number;
    longestStreakDays: number;
    totalLessonsCompleted: number;
    unlockedBadges: string[];
  }): string[] {
    const badges = new Set<string>(doc.unlockedBadges || []);
    if (doc.totalLessonsCompleted >= 1) badges.add('first_lesson');
    if (doc.totalLessonsCompleted >= 10) badges.add('lessons_10');
    if (doc.longestStreakDays >= 3 || doc.currentStreakDays >= 3) {
      badges.add('streak_3');
    }
    if (doc.longestStreakDays >= 7 || doc.currentStreakDays >= 7) {
      badges.add('streak_7');
    }
    return Array.from(badges);
  }

  async recordLessonCompleted(userId: string, now: Date = new Date()) {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const today = this.toUtcDateKey(now);
    const yesterday = this.toUtcDateKey(
      new Date(now.getTime() - 24 * 60 * 60 * 1000),
    );

    let streak = await this.streakModel.findOne({ userId: userObjId });
    if (!streak) {
      streak = new this.streakModel({
        userId: userObjId,
        currentStreakDays: 1,
        longestStreakDays: 1,
        lastActivityDate: today,
        totalLessonsCompleted: 1,
        unlockedBadges: ['first_lesson'],
      });
      return streak.save();
    }

    streak.totalLessonsCompleted += 1;
    if (streak.lastActivityDate === today) {
      // Same day: keep currentStreakDays unchanged
    } else if (streak.lastActivityDate === yesterday) {
      streak.currentStreakDays += 1;
      streak.lastActivityDate = today;
    } else {
      streak.currentStreakDays = 1;
      streak.lastActivityDate = today;
    }

    if (streak.currentStreakDays > streak.longestStreakDays) {
      streak.longestStreakDays = streak.currentStreakDays;
    }

    streak.unlockedBadges = this.evaluateBadges(streak);
    return streak.save();
  }

  async unlockBadge(userId: string, badgeId: string) {
    const userObjId = new mongoose.Types.ObjectId(userId);
    return this.streakModel
      .findOneAndUpdate(
        { userId: userObjId },
        {
          $setOnInsert: { userId: userObjId },
          $addToSet: { unlockedBadges: badgeId },
        },
        { upsert: true, new: true },
      )
      .exec();
  }

  async getMyProfile(userId: string) {
    const streak = await this.streakModel
      .findOne({ userId: new mongoose.Types.ObjectId(userId) })
      .lean()
      .exec();

    const unlocked = new Set<string>(streak?.unlockedBadges ?? []);
    return {
      currentStreakDays: streak?.currentStreakDays ?? 0,
      longestStreakDays: streak?.longestStreakDays ?? 0,
      lastActivityDate: streak?.lastActivityDate ?? null,
      totalLessonsCompleted: streak?.totalLessonsCompleted ?? 0,
      unlockedBadges: Array.from(unlocked),
      badges: BADGE_DEFINITIONS.map((b) => ({
        ...b,
        unlocked: unlocked.has(b.id),
      })),
    };
  }

  async getLeaderboard(limitInput = 10) {
    const limit = Math.max(1, Math.min(50, Number(limitInput || 10)));
    return this.streakModel
      .find({ totalLessonsCompleted: { $gt: 0 } })
      .populate('userId', 'fullName avatarUrl')
      .sort({ totalLessonsCompleted: -1, longestStreakDays: -1 })
      .limit(limit)
      .lean()
      .exec();
  }
}
