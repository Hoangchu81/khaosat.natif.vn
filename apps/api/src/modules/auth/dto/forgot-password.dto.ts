import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'user@company.vn' })
  @IsEmail({}, { message: 'Email không hợp lệ.' })
  email!: string;
}
