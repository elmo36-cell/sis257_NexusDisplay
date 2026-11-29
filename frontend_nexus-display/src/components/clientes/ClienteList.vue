<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import type { Cliente } from '@/models/cliente'
import clienteApi from '@/plugins/axios'
import { coincideBusqueda } from '@/helpers/busqueda'
import { cargarRegistros } from '@/helpers/listas'
import { mensajeDeError, notify } from '@/helpers/notificaciones'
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
            <th>N.º</th>
            <th>Nombre</th>
            <th>CI/NIT</th>
            <th>Teléfono</th>
            <th>Dirección</th>
            <th>Cuenta de acceso</th>
            <th>Acciones</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="(cliente, index) in clientesFiltrados" :key="cliente.id">
            <td>{{ index + 1 }}</td>
            <td>{{ cliente.nombre }}</td>
            <td>{{ cliente.ci }}</td>
            <td>{{ cliente.telefono || '-' }}</td>
            <td>{{ cliente.direccion || '-' }}</td>

            <td>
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

          <tr v-if="clientesFiltrados.length === 0">
            <td colspan="7" class="sin-registros">No se encontraron clientes.</td>
          </tr>
        </tbody>
      </table>
    </div>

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
