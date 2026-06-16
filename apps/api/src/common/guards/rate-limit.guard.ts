import { Injectable, CanActivate, ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { Request } from 'express';

// Simple in-memory rate limiter (v1 — use Redis in production)
const requestCounts: Map<string, { count: number; resetTime: number }> = new Map();

@Injectable()
export class RateLimitGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const ip = request.ip || 'unknown';
    const key = `${ip}:${request.path}`;
    const now = Date.now();
    const limit = 10; // 10 requests per minute
    const window = 60 * 1000; // 1 minute

    const record = requestCounts.get(key);
    if (record && now < record.resetTime) {
      if (record.count >= limit) {
        throw new HttpException('Quá nhiều yêu cầu. Vui lòng thử lại sau 1 phút.', HttpStatus.TOO_MANY_REQUESTS);
      }
      record.count += 1;
    } else {
      requestCounts.set(key, { count: 1, resetTime: now + window });
    }

    return true;
  }
}

@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const ip = request.ip || 'unknown';
    const key = `auth:${ip}`;
    const now = Date.now();
    const limit = 5; // 5 login attempts
    const window = 60 * 1000; // per minute

    const record = requestCounts.get(key);
    if (record && now < record.resetTime) {
      if (record.count >= limit) {
        throw new HttpException('Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau 1 phút.', HttpStatus.TOO_MANY_REQUESTS);
      }
      record.count += 1;
    } else {
      requestCounts.set(key, { count: 1, resetTime: now + window });
    }

    return true;
  }
}
