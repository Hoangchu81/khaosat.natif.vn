import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class SurveyTokenGuard implements CanActivate {
  constructor(private jwt: JwtService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const auth: string = req.headers['authorization'] || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) throw new UnauthorizedException('Thiếu phiên khảo sát.');
    try {
      const payload: any = this.jwt.verify(token);
      if (payload.kind !== 'survey' || !payload.sid) throw new Error('bad');
      req.surveyId = BigInt(payload.sid);
      return true;
    } catch {
      throw new UnauthorizedException('Phiên khảo sát không hợp lệ hoặc đã hết hạn.');
    }
  }
}
