import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LearningStreak } from '../schemas/learning-streak.schema.js';
import { GamificationService } from './gamification.service.js';

describe('GamificationService Unit Tests', () => {
  let service: GamificationService;
  let mockStreakModel: any;

  const userId = new mongoose.Types.ObjectId().toString();

  beforeEach(async () => {
    function MockStreakModel(data: any) {
      Object.assign(this, data);
      this.save = vi.fn().mockResolvedValue({ ...data });
    }
    MockStreakModel.findOne = vi.fn();
    mockStreakModel = MockStreakModel;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GamificationService,
        { provide: getModelToken(LearningStreak.name), useValue: mockStreakModel },
      ],
    }).compile();

    service = module.get<GamificationService>(GamificationService);
  });

  it('creates initial streak and unlocks first_lesson badge on first completion', async () => {
    mockStreakModel.findOne.mockResolvedValue(null);

    const result = await service.recordLessonCompleted(
      userId,
      new Date('2026-12-02T10:00:00Z'),
    );

    expect(result.currentStreakDays).toBe(1);
    expect(result.totalLessonsCompleted).toBe(1);
    expect(result.unlockedBadges).toContain('first_lesson');
  });

  it('increments streak on consecutive day and unlocks streak_3 at 3 days', async () => {
    const doc: any = {
      currentStreakDays: 2,
      longestStreakDays: 2,
      lastActivityDate: '2026-12-01',
      totalLessonsCompleted: 2,
      unlockedBadges: ['first_lesson'],
      save: vi.fn().mockImplementation(async () => doc),
    };
    mockStreakModel.findOne.mockResolvedValue(doc);

    const result = await service.recordLessonCompleted(
      userId,
      new Date('2026-12-02T10:00:00Z'),
    );

    expect(result.currentStreakDays).toBe(3);
    expect(result.longestStreakDays).toBe(3);
    expect(result.unlockedBadges).toContain('streak_3');
  });

  it('returns default profile when user has no streak record yet', async () => {
    mockStreakModel.findOne.mockReturnValue({
      lean: () => ({ exec: vi.fn().mockResolvedValue(null) }),
    });

    const profile = await service.getMyProfile(userId);
    expect(profile.currentStreakDays).toBe(0);
    expect(profile.badges.length).toBeGreaterThanOrEqual(4);
    expect(profile.badges.every((b) => !b.unlocked)).toBe(true);
  });

  it('returns top learners sorted by lessons completed', async () => {
    mockStreakModel.find = vi.fn().mockReturnValue({
      populate: () => ({
        sort: () => ({
          limit: () => ({
            lean: () => ({
              exec: vi.fn().mockResolvedValue([
                { totalLessonsCompleted: 25, longestStreakDays: 10 },
              ]),
            }),
          }),
        }),
      }),
    });

    const leaders = await service.getLeaderboard(5);
    expect(leaders).toHaveLength(1);
    expect(leaders[0].totalLessonsCompleted).toBe(25);
  });

  it('unlocks a custom milestone badge id via $addToSet', async () => {
    mockStreakModel.findOneAndUpdate = vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        unlockedBadges: ['learning_path_completed'],
      }),
    });

    const res = await service.unlockBadge(userId, 'learning_path_completed');
    expect(mockStreakModel.findOneAndUpdate).toHaveBeenCalled();
    expect(res.unlockedBadges).toContain('learning_path_completed');
  });
});
