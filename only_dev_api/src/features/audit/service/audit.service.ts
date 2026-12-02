import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { AuditLog, AuditLogDocument } from '../schemas/audit-log.schema.js';

export interface RecordAuditParams {
  actorId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  summary: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditLogModel: Model<AuditLogDocument>,
  ) {}

  async log(params: RecordAuditParams): Promise<void> {
    try {
      const entry = new this.auditLogModel({
        actorId: params.actorId
          ? new mongoose.Types.ObjectId(params.actorId)
          : undefined,
        action: params.action,
        resourceType: params.resourceType,
        resourceId: params.resourceId,
        summary: params.summary,
        metadata: params.metadata,
      });
      await entry.save();
    } catch (error) {
      this.logger.warn(
        `Failed to record audit log (${params.action}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  async listForAdmin(query: {
    page?: number;
    limit?: number;
    resourceType?: string;
    action?: string;
  }) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(100, Number(query.limit || 25)));
    const filter: Record<string, unknown> = {};
    if (query.resourceType) filter.resourceType = query.resourceType;
    if (query.action) filter.action = query.action;

    const [logs, total] = await Promise.all([
      this.auditLogModel
        .find(filter)
        .populate('actorId', 'fullName email role')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.auditLogModel.countDocuments(filter),
    ]);

    return {
      logs,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }
}
