import { BeforeInsert, BeforeUpdate, Column, CreateDateColumn, DeleteDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Compra } from '../../compras/entities/compra.entity';
import { Venta } from '../../ventas/entities/venta.entity';
import * as bcrypt from 'bcrypt';
import { RolNombre } from '../enums/rol-nombre.enum';
import { ID_ROL_POR_NOMBRE } from '../enums/rol-id.enum';

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn('identity')
  id: number;

  @Column('int', { name: 'id_rol' })
  idRol: number;

  @Column('varchar', { length: 100, unique: true, name: 'nombre_usuario' })
  nombreUsuario: string;

  @Column('varchar', { length: 100, nullable: true })
  nombre: string | null;

  @Column('varchar', { name: 'primer_apellido', length: 100, nullable: true })
  primerApellido: string | null;

  @Column('varchar', { name: 'segundo_apellido', length: 100, nullable: true })
  segundoApellido: string | null;

  @Column('varchar',{ length: 100, unique: true })
  correo: string;

  @Column('varchar', { length: 30, nullable: true })
  telefono: string;

  @Column('varchar', { length: 30, nullable: true })
  documento: string | null;

  @Column('varchar',{ length: 255, select: false })
  clave: string;

  @Column('varchar', { length: 20, default: RolNombre.CLIENTE })
  rol: RolNombre;

  @Column('int', { name: 'id_almacen', nullable: true })
  idAlmacen: number | null;

  @Column('boolean',{ default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fechaCreacion: Date;

  @UpdateDateColumn({ name: 'fecha_modificacion' })
  fechaModificacion: Date;

  @DeleteDateColumn({ name: 'fecha_eliminacion' })
  fechaEliminacion: Date;

  @OneToMany(() => Compra, compras => compras.usuario)
  compras: Compra[];

  @OneToMany(() => Venta, ventas => ventas.usuario)
  ventas: Venta[];

  @BeforeInsert()
  @BeforeUpdate()
  asegurarIdRol() {
    /*Mantengo id_rol y rol alineados: si cambian el rol de un usuario, el
     id_rol se actualiza con él en vez de quedar con el valor anterior*/
    if (this.rol) {
      this.idRol = ID_ROL_POR_NOMBRE[this.rol];
    }
  }

  @BeforeInsert()
  @BeforeUpdate()
  async encriptarClave() {
    if (this.clave && !this.clave.startsWith('$2b$')) {
      const salt = await bcrypt.genSalt(10);
      this.clave = await bcrypt.hash(this.clave, salt);
    }
  }
}
