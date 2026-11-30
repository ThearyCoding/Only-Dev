import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../../../common/decorators/current-user.decorator.js';
import { RegisterDeviceDto } from '../dto/device.dto.js';
import { DevicesService } from '../service/devices.service.js';

@Controller('devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Get()
  getMyDevices(@CurrentUser('userId') userId: string) {
    return this.devicesService.getMyDevices(userId);
  }

  @Post('register')
  registerDevice(
    @CurrentUser('userId') userId: string,
    @Body() dto: RegisterDeviceDto,
  ) {
    return this.devicesService.registerDevice(userId, dto);
  }

  @Delete(':deviceId')
  unregisterDevice(
    @CurrentUser('userId') userId: string,
    @Param('deviceId') deviceId: string,
  ) {
    return this.devicesService.unregisterDevice(userId, deviceId);
  }
}
