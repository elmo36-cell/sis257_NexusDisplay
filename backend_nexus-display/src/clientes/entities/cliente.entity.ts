import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToOne,
  JoinColumn,
  RelationId,
} from 'typeorm';

import { Usuario } from '../../usuarios/entities/usuario.entity';

@Entity('clientes')
export class Cliente {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  nombre: string;

  // El frontend y la API lo llaman "ci", pero en la tabla la columna es
  // "documento"; el mapeo evita que synchronize cree una columna duplicada.
  @Column({ type: 'varchar', name: 'documento', length: 30, unique: true })
  ci: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  telefono: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  direccion: string | null;

  // Sucursal de la cartera del cliente. Es opcional para los clientes que se
  // registran solos desde la web.
  @Column('int', { name: 'id_almacen', nullable: true })
  idAlmacen: number | null;

  // Vinculación opcional con una cuenta de Usuario
  @OneToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: 'id_usuario' })
  usuario: Usuario | null;

  @RelationId((cliente: Cliente) => cliente.usuario)
  idUsuario: number | null;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fechaCreacion: Date;

  @UpdateDateColumn({ name: 'fecha_modificacion' })
  fechaModificacion: Date;

  @DeleteDateColumn({ name: 'fecha_eliminacion', nullable: true })
  fechaEliminacion: Date;
}