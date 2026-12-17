import { Controller, Get, Module, ServiceUnavailableException } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseService } from './database/database.service';
import { AuthGuard, AuthService } from './auth/auth.service';
import { CatalogoService } from './subastas/catalogo.service';
import { SubastasService } from './subastas/subastas.service';
import {
  ActasController,
  ConsultasController,
  OfertasController,
  SaldosController,
  SubastasController,
} from './subastas/subastas.controller';
import { ActasService } from './actas/actas.service';
import { SaldosService } from './saldos/saldos.service';
import { EventosService } from './eventos/eventos.service';
import { SubastasGateway } from './eventos/subastas.gateway';

@Controller('health')
class HealthController {
  constructor(
    private readonly db: DatabaseService,
    private readonly eventos: EventosService,
  ) {}
  @Get() async health() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.all([this.db.query('SELECT 1'), this.eventos.ping()]),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('timeout')), 2000);
        }),
      ]);
      return { status: 'ok', servicio: 'ms-subastas' };
    } catch {
      throw new ServiceUnavailableException('PostgreSQL o Redis no disponible');
    } finally {
      clearTimeout(timer);
    }
  }
}
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' })],
  controllers: [
    HealthController,
    SubastasController,
    OfertasController,
    SaldosController,
    ActasController,
    ConsultasController,
  ],
  providers: [
    DatabaseService,
    AuthService,
    AuthGuard,
    CatalogoService,
    SubastasService,
    SaldosService,
    ActasService,
    SubastasGateway,
    EventosService,
  ],
})
export class AppModule {}
