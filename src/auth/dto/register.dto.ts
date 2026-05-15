import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { UserRole } from '../../common/enums/user-role.enum';

export class RegisterDto {
  @ApiProperty({ example: 'jaiver@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'MiPasswordSegura123' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: 'Jaiver Uzcategui' })
  @IsString()
  @MinLength(2)
  fullName: string;

  @ApiProperty({ required: false, example: '+57 300 000 0000' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ enum: UserRole, required: false, default: UserRole.CLIENT })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
