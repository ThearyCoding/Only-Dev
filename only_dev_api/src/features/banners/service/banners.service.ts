import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RedisService } from '../../../common/redis/redis.service.js';
import { Banner, BannerDocument } from '../../home/schemas/banner.schema.js';
import { CreateBannerDto, UpdateBannerDto } from '../dto/banner.dto.js';

@Injectable()
export class BannersService {
  constructor(
    @InjectModel(Banner.name) private readonly bannerModel: Model<BannerDocument>,
    private readonly redisService: RedisService,
  ) {}

  async findAllActive(): Promise<BannerDocument[]> {
    return this.bannerModel.find({ isActive: true }).sort({ order: 1, createdAt: -1 }).exec();
  }

  async findAllForManagement(): Promise<BannerDocument[]> {
    return this.bannerModel.find().sort({ order: 1, createdAt: -1 }).exec();
  }

  async create(dto: CreateBannerDto, userId: string): Promise<BannerDocument> {
    const actionType = dto.actionType ?? (dto.targetUrl ? 'webview' : 'none');
    const banner = new this.bannerModel({
      title: dto.title ?? '',
      description: dto.description ?? '',
      imageUrl: dto.imageUrl,
      actionType,
      targetId: dto.targetId ?? '',
      targetUrl: dto.targetUrl ?? '',
      order: dto.order ?? (await this.bannerModel.countDocuments()),
      isActive: dto.isActive ?? true,
      createdBy: userId,
    });

    const saved = await banner.save();
    await this.redisService.delByPattern('home:*');
    return saved;
  }

  async update(id: string, dto: UpdateBannerDto, userId: string): Promise<BannerDocument> {
    const banner = await this.bannerModel.findById(id);
    if (!banner) throw new NotFoundException('Banner not found');

    if (dto.title !== undefined) banner.title = dto.title;
    if (dto.description !== undefined) banner.description = dto.description;
    if (dto.imageUrl !== undefined) banner.imageUrl = dto.imageUrl;
    if (dto.actionType !== undefined) banner.actionType = dto.actionType;
    if (dto.targetId !== undefined) banner.targetId = dto.targetId;
    if (dto.targetUrl !== undefined) banner.targetUrl = dto.targetUrl;
    if (dto.order !== undefined) banner.order = dto.order;
    if (dto.isActive !== undefined) banner.isActive = dto.isActive;
    banner.updatedBy = userId;

    const saved = await banner.save();
    await this.redisService.delByPattern('home:*');
    return saved;
  }

  async delete(id: string): Promise<{ success: boolean; message: string }> {
    const banner = await this.bannerModel.findById(id);
    if (!banner) throw new NotFoundException('Banner not found');

    await this.bannerModel.findByIdAndDelete(id);
    await this.redisService.delByPattern('home:*');
    return { success: true, message: 'Banner successfully deleted' };
  }
}
