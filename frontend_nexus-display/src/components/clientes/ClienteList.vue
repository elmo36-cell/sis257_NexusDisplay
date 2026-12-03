<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import type { Cliente } from '@/models/cliente'
import clienteApi from '@/plugins/axios'
import { coincideBusqueda } from '@/helpers/busqueda'
import { cargarRegistros } from '@/helpers/listas'
import { mensajeDeError, notify } from '@/helpers/notificaciones'
import { usePaginacion } from '@/helpers/paginacion'
import PaginacionTabla from '@/components/PaginacionTabla.vue'
import { Button, Dialog, InputGroup, InputGroupAddon, InputText } from 'primevue'

const RUTA_API = 'clientes'

const clientes = ref<Cliente[]>([])
const clienteDelete = ref<Cliente | null>(null)
const mostrarConfirmacion = ref(false)
const busqueda = ref('')

const emit = defineEmits(['edit'])

const clientesFiltrados = computed(() =>
  clientes.value.filter((cliente) =>
    coincideBusqueda(busqueda.value, [
      cliente.nombre,
      cliente.ci,
      cliente.telefono ?? '',
      cliente.direccion ?? '',
      cliente.usuario?.nombreUsuario ?? '',
    ]),
  ),
)

// La cartera puede ser larga, así que la pagino de 9 en 9 igual que el
// resto de los listados, en vez de obligar a scrollear toda la tabla.
const { paginaActual, totalPaginas, filasPagina, inicioRango, finRango, paginasBloque, irAPagina, irABloque } =
  usePaginacion(clientesFiltrados)

watch(busqueda, () => irAPagina(1))

async function obtenerLista() {
  await cargarRegistros(clientes, RUTA_API, 'No se pudo cargar la lista de clientes')
}

function editar(cliente: Cliente) {
  emit('edit', cliente)
}

function confirmarEliminar(cliente: Cliente) {
  clienteDelete.value = cliente
  mostrarConfirmacion.value = true
}

async function eliminar() {
  try {
    await clienteApi.delete(`${RUTA_API}/${clienteDelete.value?.id}`)
    await obtenerLista()
    mostrarConfirmacion.value = false
    notify.success('Cliente eliminado correctamente')
  } catch (error) {
    notify.error(mensajeDeError(error, 'No se pudo eliminar el cliente'))
  }
}

onMounted(obtenerLista)

defineExpose({ obtenerLista })
</script>

<template>
  <div class="clientes-lista">
    <div class="filter-bar mb-3">
      <InputGroup class="filter-bar__search">
        <InputGroupAddon>
          <i class="pi pi-search"></i>
        </InputGroupAddon>

        <InputText v-model="busqueda" placeholder="Buscar cliente..." />
      </InputGroup>
    </div>

    <div class="table-responsive">
      <table class="nexus-table">
        <thead>
          <tr>
            <th class="d-none d-sm-table-cell">N.º</th>
            <th>Nombre</th>
            <th class="d-none d-md-table-cell">CI/NIT</th>
            <th class="d-none d-lg-table-cell">Teléfono</th>
            <th class="d-none d-xl-table-cell">Dirección</th>
            <th class="d-none d-md-table-cell">Cuenta de acceso</th>
            <th>Acciones</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="(cliente, index) in filasPagina" :key="cliente.id">
            <td class="d-none d-sm-table-cell">{{ inicioRango + index }}</td>
            <td>
              {{ cliente.nombre }}
              <div class="cell-muted d-md-none">{{ cliente.ci }}</div>
            </td>
            <td class="d-none d-md-table-cell">{{ cliente.ci }}</td>
            <td class="d-none d-lg-table-cell">{{ cliente.telefono || '-' }}</td>
            <td class="d-none d-xl-table-cell">{{ cliente.direccion || '-' }}</td>

            <td class="d-none d-md-table-cell">
              <span v-if="cliente.usuario?.nombreUsuario" class="cuenta-usuario">
                <i class="pi pi-user"></i>
                {{ cliente.usuario.nombreUsuario }}
              </span>

              <span v-else class="sin-cuenta">
                <i class="pi pi-user-minus"></i>
                Sin cuenta
              </span>
            </td>

            <td class="acciones">
              <Button
                icon="pi pi-pencil"
                severity="info"
                text
                rounded
                @click="editar(cliente)"
                v-tooltip="'Editar cliente'"
              />

              <Button
                icon="pi pi-trash"
                severity="danger"
                text
                rounded
                @click="confirmarEliminar(cliente)"
                v-tooltip="'Eliminar cliente'"
              />
            </td>
          </tr>

          <tr v-if="!clientesFiltrados.length">
            <td colspan="7" class="sin-registros">No se encontraron clientes.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <PaginacionTabla :pagina-actual="paginaActual" :total-paginas="totalPaginas"
      :inicio-rango="inicioRango" :fin-rango="finRango" :total-registros="clientesFiltrados.length"
      :paginas-bloque="paginasBloque" etiqueta="clientes" aria-label="Paginación de clientes"
      @ir-a-pagina="irAPagina" @ir-a-bloque="irABloque" />

    <Dialog
      v-model:visible="mostrarConfirmacion"
      modal
      header="Confirmar eliminación"
      :style="{ width: '400px' }"
    >
      <div class="confirmacion-contenido">
        <i class="pi pi-exclamation-triangle"></i>

        <p>
          ¿Está seguro de eliminar al cliente
          <strong>{{ clienteDelete?.nombre }}</strong
          >?
        </p>
      </div>

      <template #footer>
        <Button
          label="Cancelar"
          severity="secondary"
          outlined
          @click="mostrarConfirmacion = false"
        />

        <Button label="Eliminar" severity="danger" @click="eliminar" />
      </template>
    </Dialog>
  </div>
</template>
