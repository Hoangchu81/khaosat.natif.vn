import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'user@company.vn' })
  @IsEmail({}, { message: 'Email không hợp lệ.' })
  email!: string;

  @ApiProperty({ example: 'P@ssword123' })
  @IsString()
  @MinLength(8, { message: 'Mật khẩu phải có ít nhất 8 ký tự.' })
  password!: string;
}
