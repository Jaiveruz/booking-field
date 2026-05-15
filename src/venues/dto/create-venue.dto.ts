import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateVenueDto {
  @ApiProperty({ example: 'Polideportivo Central' })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty({ example: 'Av. Siempre Viva 742' })
  @IsString()
  @MinLength(3)
  address: string;

  @ApiProperty({ required: false, example: 'Complejo con 5 canchas iluminadas' })
  @IsOptional()
  @IsString()
  description?: string;
}
