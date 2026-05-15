import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreateReservationDto {
  @ApiProperty({ example: 'uuid-de-la-cancha' })
  @IsUUID()
  courtId: string;

  @ApiProperty({ example: '2026-05-20T18:00:00.000Z' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ example: '2026-05-20T19:30:00.000Z' })
  @IsDateString()
  endTime: string;

  @ApiProperty({ required: false, example: 'Partido del miércoles' })
  @IsOptional()
  @IsString()
  notes?: string;
}
