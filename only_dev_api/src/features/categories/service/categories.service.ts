import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RedisService } from '../../../common/redis/redis.service.js';
import { Category, CategoryDocument } from '../../home/schemas/category.schema.js';
import { CreateCategoryDto, UpdateCategoryDto } from '../dto/category.dto.js';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name) private readonly categoryModel: Model<CategoryDocument>,
    private readonly redisService: RedisService,
  ) {}

  private slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async findAllActive(): Promise<CategoryDocument[]> {
    return this.categoryModel.find({ isActive: true }).sort({ order: 1, title: 1 }).exec();
  }

  async findAllForManagement(): Promise<CategoryDocument[]> {
    return this.categoryModel.find().sort({ order: 1, title: 1 }).exec();
  }

  async create(dto: CreateCategoryDto, userId: string): Promise<CategoryDocument> {
    const slug = dto.slug ? this.slugify(dto.slug) : this.slugify(dto.title);
    const existing = await this.categoryModel.findOne({ slug });
    if (existing) {
      throw new ConflictException(`Category with slug "${slug}" already exists`);
    }

    const category = new this.categoryModel({
      title: dto.title,
      slug,
      imageUrl: dto.imageUrl,
      blurHash: dto.blurHash ?? '',
      order: dto.order ?? (await this.categoryModel.countDocuments()),
      isActive: dto.isActive ?? true,
      createdBy: userId,
    });

    const saved = await category.save();
    await this.redisService.delByPattern('home:*');
    return saved;
  }

  async update(id: string, dto: UpdateCategoryDto, userId: string): Promise<CategoryDocument> {
    const category = await this.categoryModel.findById(id);
    if (!category) throw new NotFoundException('Category not found');

    if (dto.title !== undefined) category.title = dto.title;
    if (dto.slug !== undefined) category.slug = this.slugify(dto.slug);
    if (dto.imageUrl !== undefined) category.imageUrl = dto.imageUrl;
    if (dto.blurHash !== undefined) category.blurHash = dto.blurHash;
    if (dto.order !== undefined) category.order = dto.order;
    if (dto.isActive !== undefined) category.isActive = dto.isActive;
    category.updatedBy = userId;

    const saved = await category.save();
    await this.redisService.delByPattern('home:*');
    return saved;
  }

  async delete(id: string): Promise<{ success: boolean; message: string }> {
    const category = await this.categoryModel.findById(id);
    if (!category) throw new NotFoundException('Category not found');

    await this.categoryModel.findByIdAndDelete(id);
    await this.redisService.delByPattern('home:*');
    return { success: true, message: 'Category successfully deleted' };
  }
}
