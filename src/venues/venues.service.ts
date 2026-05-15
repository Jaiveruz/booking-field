import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Venue } from './entities/venue.entity';
import { CreateVenueDto } from './dto/create-venue.dto';
import { UserRole } from '../common/enums/user-role.enum';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class VenuesService {
  constructor(
    @InjectRepository(Venue)
    private readonly venueRepo: Repository<Venue>,
  ) {}

  findAll() {
    return this.venueRepo.find({ relations: ['courts'] });
  }

  async findOne(id: string) {
    const venue = await this.venueRepo.findOne({
      where: { id },
      relations: ['courts', 'owner'],
    });
    if (!venue) throw new NotFoundException('Complejo no encontrado');
    return venue;
  }

  create(dto: CreateVenueDto, user: AuthenticatedUser) {
    const venue = this.venueRepo.create({ ...dto, ownerId: user.id });
    return this.venueRepo.save(venue);
  }

  async update(id: string, dto: Partial<CreateVenueDto>, user: AuthenticatedUser) {
    const venue = await this.findOne(id);
    this.assertCanManage(venue, user);
    Object.assign(venue, dto);
    return this.venueRepo.save(venue);
  }

  async remove(id: string, user: AuthenticatedUser) {
    const venue = await this.findOne(id);
    this.assertCanManage(venue, user);
    await this.venueRepo.remove(venue);
    return { ok: true };
  }

  private assertCanManage(venue: Venue, user: AuthenticatedUser) {
    if (user.role === UserRole.ADMIN) return;
    if (venue.ownerId !== user.id) {
      throw new ForbiddenException('No tienes permiso sobre este complejo');
    }
  }
}
