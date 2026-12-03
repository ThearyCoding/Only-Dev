import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import crypto from 'crypto';
import { Model } from 'mongoose';
import { AuditService } from '../../audit/service/audit.service.js';
import { Bundle, BundleDocument } from '../../bundles/schemas/bundle.schema.js';
import { BundlesService } from '../../bundles/service/bundles.service.js';
import { CouponsService } from '../../coupons/service/coupons.service.js';
import { Course, CourseDocument } from '../../courses/schemas/course.schema.js';
import { EnrollmentsService } from '../../enrollments/service/enrollments.service.js';
import { CreatePaymentIntentDto } from '../dto/payment.dto.js';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly configService: ConfigService,
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Bundle.name)
    private readonly bundleModel: Model<BundleDocument>,
    @Optional() private readonly enrollmentsService?: EnrollmentsService,
    @Optional() private readonly bundlesService?: BundlesService,
    @Optional() private readonly couponsService?: CouponsService,
    @Optional() private readonly auditService?: AuditService,
  ) {}

  async createPaymentIntent(userId: string, dto: CreatePaymentIntentDto) {
    let basePrice = 0;
    let title = '';
    let couponCourseId: string | undefined;

    if (dto.targetType === 'course') {
      const course = await this.courseModel.findById(dto.targetId).lean().exec();
      if (!course) throw new NotFoundException('Course not found');
      basePrice = Number(course.price ?? 0);
      title = course.title;
      couponCourseId = dto.targetId;
    } else {
      const bundle = await this.bundleModel.findById(dto.targetId).lean().exec();
      if (!bundle || !bundle.isPublished) {
        throw new NotFoundException('Bundle not found');
      }
      basePrice = Number(bundle.price ?? 0);
      title = bundle.title;
      couponCourseId = bundle.courseIds?.[0]?.toString();
    }

    let finalPrice = basePrice;
    let discountPercent = 0;
    if (dto.couponCode && dto.couponCode.trim().length > 0 && this.couponsService) {
      const validated = await this.couponsService.validate(
        dto.couponCode,
        couponCourseId,
      );
      discountPercent = validated.discountPercent;
      finalPrice = Number(
        (basePrice * (1 - discountPercent / 100)).toFixed(2),
      );
    }

    const currency = (dto.currency || 'usd').toLowerCase();
    const amountCents = Math.max(0, Math.round(finalPrice * 100));

    if (amountCents === 0) {
      return {
        mode: 'free',
        paymentIntentId: null,
        clientSecret: null,
        amountCents: 0,
        currency,
        discountPercent,
      };
    }

    const stripeSecret = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (!stripeSecret) {
      const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');
      if (nodeEnv === 'production') {
        throw new BadRequestException(
          'STRIPE_SECRET_KEY is required in production',
        );
      }
      const stubId = `pi_dev_${Date.now()}`;
      return {
        mode: 'test_stub',
        paymentIntentId: stubId,
        clientSecret: `${stubId}_secret_dev`,
        amountCents,
        currency,
        discountPercent,
      };
    }

    const params = new URLSearchParams({
      amount: String(amountCents),
      currency,
      description: `Only Dev: ${title}`,
      'metadata[user_id]': userId,
      'metadata[target_type]': dto.targetType,
      'metadata[target_id]': dto.targetId,
      ...(dto.couponCode ? { 'metadata[coupon_code]': dto.couponCode.trim().toUpperCase() } : {}),
    });

    const response = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeSecret}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new BadRequestException(`Stripe error: ${errText}`);
    }

    const intent = (await response.json()) as {
      id: string;
      client_secret: string;
    };

    return {
      mode: 'stripe',
      paymentIntentId: intent.id,
      clientSecret: intent.client_secret,
      amountCents,
      currency,
      discountPercent,
    };
  }

  verifyStripeSignature(
    payloadString: string,
    signatureHeader: string | undefined,
    secret: string,
  ): boolean {
    if (!signatureHeader) return false;
    const parts = Object.fromEntries(
      signatureHeader.split(',').map((part) => {
        const [k, v] = part.split('=');
        return [k?.trim(), v?.trim()];
      }),
    );
    const timestamp = parts.t;
    const signature = parts.v1;
    if (!timestamp || !signature) return false;

    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}.${payloadString}`)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  }

  async handleWebhook(
    event: Record<string, any>,
    rawBody?: string,
    signatureHeader?: string,
  ) {
    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');
    if (webhookSecret) {
      const payloadString = rawBody ?? JSON.stringify(event);
      const valid = this.verifyStripeSignature(
        payloadString,
        signatureHeader,
        webhookSecret,
      );
      if (!valid) {
        throw new UnauthorizedException('Invalid Stripe webhook signature');
      }
    }

    if (event?.type === 'payment_intent.succeeded') {
      const obj = event.data?.object ?? {};
      const metadata = obj.metadata ?? {};
      const userId = metadata.user_id;
      const targetType = metadata.target_type;
      const targetId = metadata.target_id;
      const couponCode = metadata.coupon_code;

      if (userId && targetId) {
        if (targetType === 'bundle' && this.bundlesService) {
          await this.bundlesService.enrollBundle(targetId, userId, couponCode);
        } else if (targetType === 'course' && this.enrollmentsService) {
          await this.enrollmentsService.enroll(userId, {
            courseId: targetId,
            enrollmentType: 'paid',
            couponCode,
            pricePaid: {
              amount: Number(((obj.amount_received ?? obj.amount ?? 0) / 100).toFixed(2)),
              currency: String(obj.currency ?? 'USD').toUpperCase(),
              paymentMethod: 'stripe',
              transactionId: obj.id,
            },
          });
        }

        await this.auditService?.log({
          actorId: userId,
          action: 'payment.succeeded',
          resourceType: targetType || 'payment',
          resourceId: targetId,
          summary: `Stripe PaymentIntent ${obj.id ?? ''} succeeded`,
        });
      }
    }

    return { received: true };
  }
}
