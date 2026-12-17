import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuarioRol } from './entities/usuario-rol.entity';
import { UsuarioRolService } from './usuario-rol.service';
import { UsuarioRolController } from './usuario-rol.controller';

@Module({
  controllers: [UsuarioRolController],
  providers: [UsuarioRolService],
  imports: [TypeOrmModule.forFeature([UsuarioRol])],
  exports: [UsuarioRolService],
})
export class UsuarioRolModule {}
