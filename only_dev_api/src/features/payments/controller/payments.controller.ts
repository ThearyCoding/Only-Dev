import {
  Body,
  Controller,
  Headers,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../../../common/decorators/current-user.decorator.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { CreatePaymentIntentDto } from '../dto/payment.dto.js';
import { PaymentsService } from '../service/payments.service.js';

@Controller('payments')
@UseGuards(JwtAuthGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('intent')
  async createPaymentIntent(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreatePaymentIntentDto,
  ) {
    return this.paymentsService.createPaymentIntent(user.userId, dto);
  }

  @Public()
  @Post('webhook')
  async handleWebhook(
    @Body() body: Record<string, any>,
    @Req() req: Request & { rawBody?: Buffer },
    @Headers('stripe-signature') signature?: string,
  ) {
    const raw = req.rawBody ? req.rawBody.toString('utf8') : undefined;
    return this.paymentsService.handleWebhook(body, raw, signature);
  }
}
