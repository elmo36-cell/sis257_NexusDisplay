export interface Cliente {
  id: number
  nombre: string
  ci: string
  telefono: string | null
  direccion: string | null
  idUsuario?: number | null
  usuario?: {
    id: number
    nombreUsuario: string
  } | null
}
