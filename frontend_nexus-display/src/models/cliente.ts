export interface Cliente {
  id: number
  nombre: string
  documento: string
  telefono?: string | null
  direccion?: string | null
}
