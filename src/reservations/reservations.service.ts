import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Reservation, ReservationStatus } from './entities/reservation.entity';
import { Court } from '../courts/entities/court.entity';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UserRole } from '../common/enums/user-role.enum';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation)
    private readonly reservationRepo: Repository<Reservation>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Crea una reserva validando que no haya solapamiento con otras reservas
   * activas de la misma cancha. La validación se hace dentro de una
   * transacción con bloqueo pesimista para evitar condiciones de carrera
   * cuando dos clientes intentan reservar la misma franja al mismo tiempo.
   */
  async create(dto: CreateReservationDto, user: AuthenticatedUser) {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);

    // ---- Validaciones de negocio básicas ----
    if (start >= end) {
      throw new BadRequestException('startTime debe ser anterior a endTime');
    }
    if (start < new Date()) {
      throw new BadRequestException('No puedes reservar en el pasado');
    }
    const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (durationHours < 0.5) {
      throw new BadRequestException('La reserva mínima es de 30 minutos');
    }
    if (durationHours > 6) {
      throw new BadRequestException('La reserva máxima es de 6 horas');
    }

    return this.dataSource.transaction(async (manager) => {
      // 1. Bloqueo la cancha para evitar condiciones de carrera.
      const court = await manager.findOne(Court, {
        where: { id: dto.courtId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!court) throw new NotFoundException('Cancha no encontrada');
      if (!court.isActive) {
        throw new BadRequestException('La cancha no está activa');
      }

      // 2. Busco reservas activas que se solapen con la ventana solicitada.
      //    Dos intervalos [a, b) y [c, d) se solapan si:  a < d  AND  b > c
      const overlap = await manager
        .createQueryBuilder(Reservation, 'r')
        .where('r.court_id = :courtId', { courtId: dto.courtId })
        .andWhere('r.status IN (:...activeStatuses)', {
          activeStatuses: [
            ReservationStatus.PENDING,
            ReservationStatus.CONFIRMED,
          ],
        })
        .andWhere('r.start_time < :end AND r.end_time > :start', {
          start,
          end,
        })
        .getOne();

      if (overlap) {
        throw new ConflictException(
          'La cancha ya está reservada en ese horario',
        );
      }

      // 3. Calculo el precio total (precio por hora * duración).
      const totalPrice = Number(court.pricePerHour) * durationHours;

      // 4. Creo la reserva.
      const reservation = manager.create(Reservation, {
        courtId: dto.courtId,
        userId: user.id,
        startTime: start,
        endTime: end,
        totalPrice: Number(totalPrice.toFixed(2)),
        status: ReservationStatus.PENDING,
        notes: dto.notes,
      });

      return manager.save(reservation);
    });
  }

  findMine(user: AuthenticatedUser) {
    return this.reservationRepo.find({
      where: { userId: user.id },
      relations: ['court', 'court.venue'],
      order: { startTime: 'DESC' },
    });
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const reservation = await this.reservationRepo.findOne({
      where: { id },
      relations: ['court', 'court.venue', 'user'],
    });
    if (!reservation) throw new NotFoundException('Reserva no encontrada');

    const isOwner = reservation.userId === user.id;
    const isVenueOwner = reservation.court.venue.ownerId === user.id;
    const isAdmin = user.role === UserRole.ADMIN;

    if (!isOwner && !isVenueOwner && !isAdmin) {
      throw new ForbiddenException('No puedes ver esta reserva');
    }
    return reservation;
  }

  async cancel(id: string, user: AuthenticatedUser) {
    const reservation = await this.findOne(id, user);
    if (
      reservation.status === ReservationStatus.CANCELLED ||
      reservation.status === ReservationStatus.COMPLETED
    ) {
      throw new BadRequestException(
        `No se puede cancelar una reserva en estado ${reservation.status}`,
      );
    }
    reservation.status = ReservationStatus.CANCELLED;
    return this.reservationRepo.save(reservation);
  }

  async confirm(id: string, user: AuthenticatedUser) {
    const reservation = await this.findOne(id, user);

    const isVenueOwner = reservation.court.venue.ownerId === user.id;
    const isAdmin = user.role === UserRole.ADMIN;
    if (!isVenueOwner && !isAdmin) {
      throw new ForbiddenException('Solo el dueño del complejo o un admin puede confirmar');
    }
    if (reservation.status !== ReservationStatus.PENDING) {
      throw new BadRequestException(
        `Solo se pueden confirmar reservas en estado PENDING`,
      );
    }
    reservation.status = ReservationStatus.CONFIRMED;
    return this.reservationRepo.save(reservation);
  }
}
