import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';
import { Sport } from '../entities/court.entity';

export class CreateCourtDto {
  @ApiProperty({ example: 'Cancha 1' })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({ enum: Sport, example: Sport.FUTBOL })
  @IsEnum(Sport)
  sport: Sport;

  @ApiProperty({ example: 15000 })
  @IsNumber()
  @IsPositive()
  pricePerHour: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ example: 'uuid-del-venue' })
  @IsUUID()
  venueId: string;
}
