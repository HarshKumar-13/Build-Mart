import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { db } from '../prisma/db';
import { RedisService } from '../redis/redis.service';
import { RequestOtpDto } from './dto/request-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly redis: RedisService,
    private readonly jwtService: JwtService,
  ) {}

  async requestOtp(dto: RequestOtpDto) {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const key = `otp:${dto.phone}`;

    // Store OTP in Redis for 5 minutes (300 seconds)
    await this.redis.set(key, otp, 'EX', 300);

    const isProd = process.env.NODE_ENV === 'production';
    return {
      message: 'OTP sent successfully',
      expiresInSeconds: 300,
      ...(isProd ? {} : { devOtp: otp }),
    };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const key = `otp:${dto.phone}`;
    const storedOtp = await this.redis.get(key);

    if (!storedOtp || storedOtp !== dto.otp) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    await this.redis.del(key);

    let user = await db.orm.public.User.whereUnique({
      phone: dto.phone,
    }).first();

    if (!user) {
      if (!dto.fullName || dto.dpdpConsent !== true) {
        throw new BadRequestException(
          'New users must provide fullName and dpdpConsent: true',
        );
      }

      user = await db.orm.public.User.create({
        phone: dto.phone,
        fullName: dto.fullName,
        dpdpConsentAt: new Date(),
      });
    }

    const payload = { sub: user.id, phone: user.phone, role: user.role };
    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: '15m',
    });
    const refreshToken = await this.jwtService.signAsync(payload, {
      expiresIn: '7d',
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        phone: user.phone,
        fullName: user.fullName,
        role: user.role,
        dpdpConsentAt: user.dpdpConsentAt,
      },
    };
  }

  async getProfile(userId: string) {
    const user = await db.orm.public.User.whereUnique({ id: userId }).first();
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return user;
  }
}