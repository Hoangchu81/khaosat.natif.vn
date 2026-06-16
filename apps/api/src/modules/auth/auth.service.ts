import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { RegisterDto } from './dto/register.dto';

const TOKEN_TTL_HOURS = 24;
const RESET_TTL_HOURS = 2;

function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private notification: NotificationService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email đã được đăng ký.');

    const passwordHash = await argon2.hash(dto.password);
    const emailVerifyToken = generateToken();
    const emailVerifyExpiresAt = new Date(Date.now() + TOKEN_TTL_HOURS * 3600_000);

    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash, emailVerifyToken, emailVerifyExpiresAt },
    });

    await this.sendVerificationEmail(user.email, emailVerifyToken);

    return {
      id: user.id.toString(),
      email: user.email,
      message: `Đã gửi email xác thực tới ${user.email}. Vui lòng kiểm tra hộp thư.`,
    };
  }

  async verifyEmail(token: string) {
    const user = await this.prisma.user.findUnique({
      where: { emailVerifyToken: token },
    });
    if (!user) throw new BadRequestException('Mã xác thực không hợp lệ hoặc đã được sử dụng.');
    if (user.emailVerifyExpiresAt && user.emailVerifyExpiresAt < new Date()) {
      throw new BadRequestException('Mã xác thực đã hết hạn. Vui lòng yêu cầu gửi lại.');
    }
    if (user.emailVerified) throw new BadRequestException('Email đã được xác thực trước đó.');

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        emailVerifyToken: null,
        emailVerifyExpiresAt: null,
      },
    });

    return { message: 'Email đã được xác thực thành công. Bạn có thể đăng nhập.' };
  }

  async resendVerification(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản với email này.');
    if (user.emailVerified) throw new BadRequestException('Email đã được xác thực.');

    const emailVerifyToken = generateToken();
    const emailVerifyExpiresAt = new Date(Date.now() + TOKEN_TTL_HOURS * 3600_000);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { emailVerifyToken, emailVerifyExpiresAt },
    });

    await this.sendVerificationEmail(email, emailVerifyToken);

    return { message: `Đã gửi lại email xác thực tới ${email}.` };
  }

  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng.');
    }
    const valid = await argon2.verify(user.passwordHash, password);
    if (!valid) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng.');
    }
    if (!user.emailVerified) {
      throw new UnauthorizedException(
        'Email chưa được xác thực. Vui lòng kiểm tra hộp thư và click vào link xác thực.',
      );
    }
    return user;
  }

  async login(user: { id: bigint; email: string; role: string }) {
    const payload = { sub: user.id.toString(), email: user.email, role: user.role };
    const accessToken = this.jwt.sign(payload);
    const refreshToken = this.jwt.sign(payload, {
      secret: this.config.get('JWT_REFRESH_SECRET'),
      expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '7d'),
    });
    return { accessToken, refreshToken };
  }

  async refreshToken(token: string) {
    try {
      const payload = this.jwt.verify<{ sub: string; email: string; role: string }>(token, {
        secret: this.config.get('JWT_REFRESH_SECRET'),
      });
      const user = await this.prisma.user.findUnique({ where: { id: BigInt(payload.sub) } });
      if (!user || !user.isActive) throw new UnauthorizedException();
      return this.login(user);
    } catch {
      throw new UnauthorizedException('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.');
    }
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Luôn trả về cùng thông báo để không lộ email tồn tại
    if (!user || !user.isActive) {
      return { message: 'Nếu email tồn tại, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.' };
    }

    const passwordResetToken = generateToken();
    const passwordResetExpiresAt = new Date(Date.now() + RESET_TTL_HOURS * 3600_000);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordResetToken, passwordResetExpiresAt },
    });

    await this.sendPasswordResetEmail(email, passwordResetToken);

    return { message: 'Nếu email tồn tại, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.' };
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({
      where: { passwordResetToken: token },
    });
    if (!user) throw new BadRequestException('Liên kết đặt lại mật khẩu không hợp lệ hoặc đã được sử dụng.');
    if (user.passwordResetExpiresAt && user.passwordResetExpiresAt < new Date()) {
      throw new BadRequestException('Liên kết đặt lại mật khẩu đã hết hạn (2 giờ). Vui lòng yêu cầu lại.');
    }

    const passwordHash = await argon2.hash(newPassword);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, passwordResetToken: null, passwordResetExpiresAt: null },
    });

    return { message: 'Mật khẩu đã được cập nhật thành công. Vui lòng đăng nhập lại.' };
  }

  // ─── private helpers ───

  private async sendVerificationEmail(email: string, token: string) {
    const frontendUrl = this.config.get('FRONTEND_URL', 'http://localhost:3000');
    const link = `${frontendUrl}/auth/verify-email?token=${token}`;
    await this.notification.sendEmail({
      to: email,
      subject: '[NATIF] Xác thực địa chỉ email',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a5276;">Quỹ NATIF — Xác thực email</h2>
          <p>Cảm ơn bạn đã đăng ký tài khoản trên hệ thống khảo sát Quỹ NATIF.</p>
          <p>Click vào nút bên dưới để xác thực địa chỉ email:</p>
          <a href="${link}"
             style="display: inline-block; padding: 12px 24px; background-color: #1a5276;
                    color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">
            Xác thực Email
          </a>
          <p style="color: #666; font-size: 14px; margin-top: 16px;">
            Liên kết có hiệu lực trong ${TOKEN_TTL_HOURS} giờ.<br>
            Nếu bạn không đăng ký, hãy bỏ qua email này.
          </p>
        </div>
      `,
    });
  }

  private async sendPasswordResetEmail(email: string, token: string) {
    const frontendUrl = this.config.get('FRONTEND_URL', 'http://localhost:3000');
    const link = `${frontendUrl}/auth/reset-password?token=${token}`;
    await this.notification.sendEmail({
      to: email,
      subject: '[NATIF] Đặt lại mật khẩu',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a5276;">Quỹ NATIF — Đặt lại mật khẩu</h2>
          <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản <strong>${email}</strong>.</p>
          <a href="${link}"
             style="display: inline-block; padding: 12px 24px; background-color: #c0392b;
                    color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">
            Đặt lại mật khẩu
          </a>
          <p style="color: #666; font-size: 14px; margin-top: 16px;">
            Liên kết có hiệu lực trong ${RESET_TTL_HOURS} giờ.<br>
            Nếu bạn không yêu cầu, hãy bỏ qua email này — mật khẩu sẽ không thay đổi.
          </p>
        </div>
      `,
    });
  }
}
