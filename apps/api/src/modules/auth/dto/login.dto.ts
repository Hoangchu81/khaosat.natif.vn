import { IsEmail, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'user@company.vn' })
  @IsEmail({}, { message: 'Email không hợp lệ.' })
  email!: string;

  @ApiProperty()
  @IsString()
  password!: string;
}
