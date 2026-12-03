import clienteApi from '@/plugins/axios'
import { mensajeDeError, notify } from '@/helpers/notificaciones'

/** Carga una lista desde la API; si falla avisa y no toca la pantalla. */
export async function cargarRegistros<T>(
  destino: { value: T[] },
  ruta: string,
  mensajeError: string,
): Promise<void> {
  try {
    const { data } = await clienteApi.get(ruta)
    destino.value = Array.isArray(data) ? data : []
  } catch (error) {
    notify.error(mensajeDeError(error, mensajeError))
  }
}
