import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, FindOptionsWhere, Repository } from 'typeorm';
import { Court, Sport } from './entities/court.entity';
import { CreateCourtDto } from './dto/create-court.dto';
import { VenuesService } from '../venues/venues.service';
import { UserRole } from '../common/enums/user-role.enum';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Reservation, ReservationStatus } from '../reservations/entities/reservation.entity';

@Injectable()
export class CourtsService {
  constructor(
    @InjectRepository(Court)
    private readonly courtRepo: Repository<Court>,
    @InjectRepository(Reservation)
    private readonly reservationRepo: Repository<Reservation>,
    private readonly venuesService: VenuesService,
  ) {}

  findAll(filters: { venueId?: string; sport?: Sport }) {
    const where: FindOptionsWhere<Court> = {};
    if (filters.venueId) where.venueId = filters.venueId;
    if (filters.sport) where.sport = filters.sport;
    return this.courtRepo.find({ where, relations: ['venue'] });
  }

  async findOne(id: string) {
    const court = await this.courtRepo.findOne({
      where: { id },
      relations: ['venue'],
    });
    if (!court) throw new NotFoundException('Cancha no encontrada');
    return court;
  }

  async create(dto: CreateCourtDto, user: AuthenticatedUser) {
    const venue = await this.venuesService.findOne(dto.venueId);
    if (user.role !== UserRole.ADMIN && venue.ownerId !== user.id) {
      throw new ForbiddenException('No puedes crear canchas en este complejo');
    }
    const court = this.courtRepo.create(dto);
    return this.courtRepo.save(court);
  }

  async update(id: string, dto: Partial<CreateCourtDto>, user: AuthenticatedUser) {
    const court = await this.findOne(id);
    if (user.role !== UserRole.ADMIN && court.venue.ownerId !== user.id) {
      throw new ForbiddenException('No tienes permiso sobre esta cancha');
    }
    Object.assign(court, dto);
    return this.courtRepo.save(court);
  }

  async remove(id: string, user: AuthenticatedUser) {
    const court = await this.findOne(id);
    if (user.role !== UserRole.ADMIN && court.venue.ownerId !== user.id) {
      throw new ForbiddenException('No tienes permiso sobre esta cancha');
    }
    await this.courtRepo.remove(court);
    return { ok: true };
  }

  /**
   * Devuelve las reservas activas de la cancha en una fecha dada,
   * útil para que el frontend dibuje los horarios disponibles.
   */
  async getAvailability(courtId: string, date: string) {
    await this.findOne(courtId);

    const dayStart = new Date(`${date}T00:00:00.000Z`);
    const dayEnd = new Date(`${date}T23:59:59.999Z`);

    const busy = await this.reservationRepo.find({
      where: {
        courtId,
        startTime: Between(dayStart, dayEnd),
        status: ReservationStatus.CONFIRMED,
      },
      order: { startTime: 'ASC' },
    });

    return {
      date,
      busySlots: busy.map((r) => ({
        startTime: r.startTime,
        endTime: r.endTime,
      })),
    };
  }
}
