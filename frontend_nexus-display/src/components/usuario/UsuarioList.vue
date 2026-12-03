<script setup lang="ts">
import type { Usuario } from '@/models/usuario'
import type { Almacen } from '@/models/almacen'
import clienteApi from '@/plugins/axios'
import { coincideBusqueda } from '@/helpers/busqueda'
import { cargarRegistros } from '@/helpers/listas'
import { mensajeDeError, notify } from '@/helpers/notificaciones'
import { Button, Dialog, InputText, Select } from 'primevue'
import { computed, onMounted, ref, watch } from 'vue'
import { usePaginacion } from '@/helpers/paginacion'
import PaginacionTabla from '@/components/PaginacionTabla.vue'

const RUTA_API = 'usuarios'
const usuarios = ref<Usuario[]>([])
const usuarioDelete = ref<Usuario | null>(null)
const mostrarConfirmDialog = ref<boolean>(false)
const busqueda = ref<string>('')
const filtroRol = ref<string | null>(null)
// Filtro por sucursal: guardo el id del almacén y lo comparo con el idAlmacen
// de cada usuario para encontrar rápido a un cliente.
const filtroSucursal = ref<number | null>(null)
const almacenes = ref<Almacen[]>([])
const emit = defineEmits(['edit'])

const columnas = 9

const opcionesFiltroRol = [
  { label: 'ADMIN', value: 'ADMIN' },
  { label: 'VENDEDOR', value: 'VENDEDOR' },
]

const usuariosFiltrados = computed(() =>
  usuarios.value.filter(
    (u) =>
      coincideBusqueda(busqueda.value, [u.nombreUsuario, nombreCompleto(u), u.correo, u.telefono]) &&
      (!filtroRol.value || u.rol === filtroRol.value) &&
      (!filtroSucursal.value || Number(u.idAlmacen ?? 0) === filtroSucursal.value),
  ),
)

// La lista de usuarios puede ser larga, así que la pagino: 9 filas por página
// y los números de página de 10 en 10. El composable hace la cuenta del rango
// que estoy mostrando para el texto "Mostrando X–Y de Z".
const { paginaActual, totalPaginas, filasPagina, inicioRango, finRango, paginasBloque, irAPagina, irABloque } =
  usePaginacion(usuariosFiltrados)

// Si cambio la búsqueda o algún filtro vuelvo a la página 1, porque los
// resultados son otros y la página anterior puede quedar vacía.
watch([busqueda, filtroRol, filtroSucursal], () => irAPagina(1))

async function obtenerLista() {
  await cargarRegistros(usuarios, RUTA_API, 'No se pudo cargar la lista de usuarios')
}

async function cargarAlmacenes() {
  // Sucursales para el filtro y la columna de Sucursal.
  try {
    const { data } = await clienteApi.get('almacenes')
    almacenes.value = Array.isArray(data) ? data : []
  } catch {
    almacenes.value = []
  }
}

function nombreCompleto(usuario: Usuario): string {
  return [usuario.nombre, usuario.primerApellido, usuario.segundoApellido]
    .filter((parte) => Boolean(parte && String(parte).trim()))
    .join(' ')
}

function nombreAlmacen(id?: number | null): string {
  if (!id) return '—'
  return almacenes.value.find((almacen) => almacen.id === id)?.nombre ?? `#${id}`
}

function emitirEdicion(usuario: Usuario) {
  emit('edit', usuario)
}

function mostrarEliminarConfirm(usuario: Usuario) {
  usuarioDelete.value = usuario
  mostrarConfirmDialog.value = true
}

async function eliminar() {
  try {
    await clienteApi.delete(`${RUTA_API}/${usuarioDelete.value?.id}`)
    await obtenerLista()
    mostrarConfirmDialog.value = false
    notify.success('Usuario eliminado correctamente')
  } catch (error) {
    notify.error(mensajeDeError(error, 'No se pudo eliminar el usuario'))
  }
}

onMounted(() => {
  obtenerLista()
  cargarAlmacenes()
})
defineExpose({ obtenerLista })
</script>

<template>
  <div>
    <div class="d-flex flex-wrap gap-2 align-articulos-center mt-3 mb-3">
      <InputText v-model="busqueda" type="text" placeholder="Buscar por nombre, usuario, correo o teléfono..."
        class="buscador-usuarios" />
      <Select v-model="filtroRol" :options="opcionesFiltroRol" optionLabel="label" optionValue="value"
        placeholder="Filtrar por Rol" showClear class="filtro-usuarios filtro-en-linea" />
      <Select v-model="filtroSucursal" :options="almacenes" optionLabel="nombre" optionValue="id"
        placeholder="Filtrar por sucursal" showClear filter class="filtro-usuarios filtro-en-linea" />
    </div>

    <div class="table-responsive">
      <table class="table align-middle">
        <thead>
          <tr>
            <th class="d-none d-md-table-cell">Nro.</th>
            <th>Nombre de Usuario</th>
            <th class="d-none d-md-table-cell">Nombre completo</th>
            <th class="d-none d-lg-table-cell">Correo Electrónico</th>
            <th class="d-none d-lg-table-cell">Teléfono / Celular</th>
            <th>Rol</th>
            <th class="d-none d-md-table-cell">Sucursal</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(u, indice) in filasPagina" :key="u.id">
            <td class="d-none d-md-table-cell">{{ inicioRango + indice }}</td>
            <td class="fw-bold text-dark">{{ u.nombreUsuario }}</td>
            <td class="d-none d-md-table-cell">{{ nombreCompleto(u) || 'Sin registrar' }}</td>
            <td class="d-none d-lg-table-cell">{{ u.correo }}</td>
            <td class="d-none d-lg-table-cell">{{ u.telefono || 'Sin registrar' }}</td>
            <td>
              <span class="badge px-3 py-2" :class="{
                'bg-primary text-white': u.rol === 'ADMIN',
                'bg-success text-white': u.rol === 'VENDEDOR',
              }">
                {{ u.rol }}
              </span>
            </td>
            <td class="d-none d-md-table-cell">
              <span v-if="u.idAlmacen" class="badge bg-light text-dark border">
                <i class="pi pi-building me-1"></i>{{ nombreAlmacen(u.idAlmacen) }}
              </span>
              <span v-else class="muted">Sin asignar</span>
            </td>
            <td>
              <span class="badge" :class="u.activo ? 'bg-success' : 'bg-danger'">
                {{ u.activo ? 'Activo' : 'Inactivo' }}
              </span>
            </td>
            <td>
              <Button icon="pi pi-pencil" severity="secondary" text aria-label="Editar usuario"
                title="Editar usuario" @click="emitirEdicion(u)" />
              <Button icon="pi pi-trash" severity="danger" text aria-label="Eliminar usuario"
                title="Eliminar usuario" @click="mostrarEliminarConfirm(u)" />
            </td>
          </tr>
          <tr v-if="!usuariosFiltrados.length">
            <td :colspan="columnas" class="text-center py-4 muted">No hay usuarios que coincidan con la búsqueda.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <PaginacionTabla :pagina-actual="paginaActual" :total-paginas="totalPaginas"
      :inicio-rango="inicioRango" :fin-rango="finRango" :total-registros="usuariosFiltrados.length"
      :paginas-bloque="paginasBloque" etiqueta="usuarios" aria-label="Paginación de usuarios"
      @ir-a-pagina="irAPagina" @ir-a-bloque="irABloque" />

    <Dialog v-model:visible="mostrarConfirmDialog" header="Confirmar Eliminación" :style="{ width: '25rem' }">
      <p>
        ¿Estás seguro de eliminar al usuario <strong>{{ usuarioDelete?.nombreUsuario }}</strong>?
      </p>
      <div class="d-flex justify-content-end gap-2">
        <Button type="button" label="Cancelar" severity="secondary" @click="mostrarConfirmDialog = false" />
        <Button type="button" label="Eliminar" severity="danger" @click="eliminar" />
      </div>
    </Dialog>
  </div>
</template>

<style scoped>
.buscador-usuarios {
  flex: 1 1 18rem;
  max-width: 28rem;
}

.filtro-usuarios {
  flex: 0 0 auto;
  min-width: 12rem;
}
</style>
