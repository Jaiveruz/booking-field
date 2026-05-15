# 🏟️ Court Booking API

API REST construida con **NestJS + TypeORM + PostgreSQL** para la gestión y reserva de canchas deportivas. Permite a clubes/complejos publicar sus canchas y a los clientes reservar franjas horarias, con validación robusta de solapamiento de reservas, autenticación JWT y control de acceso por roles.

> Proyecto pensado como caso de estudio de portafolio: cubre los conceptos backend más solicitados en entrevistas (auth + roles, relaciones complejas, transacciones, validaciones de negocio no triviales, documentación OpenAPI y contenedorización).

---

## ✨ Features

- 🔐 **Autenticación JWT** con registro, login y refresh tokens.
- 👥 **Control de acceso por roles**: `ADMIN`, `OWNER` (dueño de complejo) y `CLIENT`.
- 🏢 **Gestión de complejos deportivos (Venues)** y de **canchas (Courts)** con precio por hora y deporte.
- 📅 **Reservas con validación de solapamiento** a nivel de base de datos (transacción + bloqueo pesimista) — la lógica más interesante del proyecto.
- 💰 **Cálculo automático del precio** según duración de la reserva.
- 🔄 **Estados de reserva**: `PENDING`, `CONFIRMED`, `CANCELLED`, `COMPLETED`.
- 📖 **Documentación interactiva con Swagger** en `/api/docs`.
- ✅ **Validación de DTOs** con `class-validator`.
- 🐳 **Docker Compose** para levantar PostgreSQL en un comando.
- 🧪 **Listo para tests** con Jest (configurado en `package.json`).

---

## 🛠️ Stack

| Categoría | Tecnología |
|---|---|
| Framework | NestJS 10 |
| Lenguaje | TypeScript |
| ORM | TypeORM |
| Base de datos | PostgreSQL 16 |
| Auth | Passport JWT + bcrypt |
| Validación | class-validator + class-transformer |
| Docs | Swagger (OpenAPI 3) |
| Contenedores | Docker + docker-compose |

---

## 📂 Estructura del proyecto

```
court-booking-api/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
├── nest-cli.json
└── src/
    ├── main.ts
    ├── app.module.ts
    ├── config/
    │   └── typeorm.config.ts
    ├── common/
    │   ├── decorators/
    │   │   ├── current-user.decorator.ts
    │   │   └── roles.decorator.ts
    │   ├── enums/
    │   │   └── user-role.enum.ts
    │   └── guards/
    │       └── roles.guard.ts
    ├── auth/
    │   ├── auth.module.ts
    │   ├── auth.controller.ts
    │   ├── auth.service.ts
    │   ├── strategies/jwt.strategy.ts
    │   └── dto/
    │       ├── register.dto.ts
    │       └── login.dto.ts
    ├── users/
    │   ├── users.module.ts
    │   ├── users.service.ts
    │   └── entities/user.entity.ts
    ├── venues/
    │   ├── venues.module.ts
    │   ├── venues.controller.ts
    │   ├── venues.service.ts
    │   ├── dto/create-venue.dto.ts
    │   └── entities/venue.entity.ts
    ├── courts/
    │   ├── courts.module.ts
    │   ├── courts.controller.ts
    │   ├── courts.service.ts
    │   ├── dto/create-court.dto.ts
    │   └── entities/court.entity.ts
    └── reservations/
        ├── reservations.module.ts
        ├── reservations.controller.ts
        ├── reservations.service.ts
        ├── dto/create-reservation.dto.ts
        └── entities/reservation.entity.ts
```

---

## 🗃️ Modelo de datos

```
┌──────────┐ 1     N ┌──────────┐ 1     N ┌──────────┐
│   User   │────────│  Venue   │────────│  Court   │
│ (OWNER)  │  owns   │ (Club)   │  has    │ (Cancha) │
└──────────┘         └──────────┘         └──────────┘
     │ 1                                       │ 1
     │                                         │
     │ N                                       │ N
     └─────────► ┌────────────────┐ ◄──────────┘
                 │  Reservation   │
                 │  (Reserva)     │
                 └────────────────┘
```

| Entidad | Campos clave |
|---|---|
| `User` | id, email, passwordHash, fullName, phone, role, timestamps |
| `Venue` | id, name, address, description, ownerId → User, timestamps |
| `Court` | id, name, sport, pricePerHour, isActive, venueId → Venue, timestamps |
| `Reservation` | id, courtId → Court, userId → User, startTime, endTime, totalPrice, status, notes, timestamps |

---

## 🔌 Endpoints principales

### Auth (`/auth`)
| Método | Ruta | Descripción | Acceso |
|---|---|---|---|
| POST | `/auth/register` | Registrar usuario | Público |
| POST | `/auth/login` | Iniciar sesión, devuelve JWT | Público |
| GET  | `/auth/me` | Datos del usuario autenticado | JWT |

### Venues (`/venues`)
| Método | Ruta | Descripción | Acceso |
|---|---|---|---|
| GET | `/venues` | Listar complejos | Público |
| GET | `/venues/:id` | Detalle de un complejo | Público |
| POST | `/venues` | Crear complejo | OWNER / ADMIN |
| PATCH | `/venues/:id` | Editar complejo | OWNER (dueño) / ADMIN |
| DELETE | `/venues/:id` | Eliminar complejo | OWNER (dueño) / ADMIN |

### Courts (`/courts`)
| Método | Ruta | Descripción | Acceso |
|---|---|---|---|
| GET | `/courts` | Listar canchas (filtros: ?venueId, ?sport) | Público |
| GET | `/courts/:id` | Detalle | Público |
| GET | `/courts/:id/availability?date=YYYY-MM-DD` | Horarios libres del día | Público |
| POST | `/courts` | Crear cancha en un venue | OWNER / ADMIN |
| PATCH | `/courts/:id` | Editar | OWNER (dueño) / ADMIN |
| DELETE | `/courts/:id` | Eliminar | OWNER (dueño) / ADMIN |

### Reservations (`/reservations`)
| Método | Ruta | Descripción | Acceso |
|---|---|---|---|
| GET | `/reservations` | Mis reservas | JWT |
| GET | `/reservations/:id` | Detalle | JWT (dueño de la reserva, owner del venue o admin) |
| POST | `/reservations` | Crear reserva (valida solapamiento) | CLIENT |
| PATCH | `/reservations/:id/cancel` | Cancelar | JWT |
| PATCH | `/reservations/:id/confirm` | Confirmar (owner del venue) | OWNER / ADMIN |

---

## 🚀 Cómo correr el proyecto

### Requisitos
- Node.js 20+
- Docker (para PostgreSQL) — o tu propia instancia local de Postgres
- npm o pnpm

### 1. Clonar e instalar dependencias
```bash
git clone https://github.com/<tu-usuario>/court-booking-api.git
cd court-booking-api
npm install
```

### 2. Variables de entorno
```bash
cp .env.example .env
```
Edita `.env` con tus credenciales.

### 3. Levantar PostgreSQL con Docker
```bash
docker-compose up -d
```

### 4. Correr la app en modo desarrollo
```bash
npm run start:dev
```

La API queda disponible en `http://localhost:3000` y la documentación Swagger en `http://localhost:3000/api/docs`.

---

## 🧠 Lo más interesante: validación de solapamiento

La parte más rica técnicamente. Dos reservas se solapan si y solo si:

```
existing.startTime < new.endTime  AND  existing.endTime > new.startTime
```

En `reservations.service.ts` esto se resuelve dentro de una **transacción con bloqueo pesimista** sobre la cancha (`SELECT ... FOR UPDATE`), de modo que dos peticiones concurrentes no puedan crear reservas conflictivas.

```ts
return this.dataSource.transaction(async (manager) => {
  // 1. Bloqueo la cancha para evitar race conditions
  const court = await manager.findOne(Court, {
    where: { id: courtId },
    lock: { mode: 'pessimistic_write' },
  });

  // 2. Busco solapamientos
  const overlap = await manager
    .createQueryBuilder(Reservation, 'r')
    .where('r.courtId = :courtId', { courtId })
    .andWhere('r.status IN (:...active)', { active: ['PENDING', 'CONFIRMED'] })
    .andWhere('r.startTime < :end AND r.endTime > :start', { start, end })
    .getOne();

  if (overlap) throw new ConflictException('La cancha ya está reservada en ese horario');

  // 3. Creo la reserva
  return manager.save(Reservation, { ... });
});
```

---

## 🗺️ Roadmap (futuras mejoras)

- [ ] Tests E2E con Supertest.
- [ ] Notificaciones por email (Nodemailer) al crear/cancelar reserva.
- [ ] Horarios de apertura por venue / día de la semana.
- [ ] Sistema de reviews y rating de canchas.
- [ ] Integración con Stripe para pagos.
- [ ] Dashboard de métricas para dueños (ocupación, ingresos).
- [ ] WebSockets para notificar disponibilidad en tiempo real.

---

## 📝 Licencia

MIT
