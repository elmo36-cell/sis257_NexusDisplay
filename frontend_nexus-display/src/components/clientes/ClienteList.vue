
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import type { Cliente } from '@/models/cliente';
import clienteApi from '@/plugins/axios';
import { coincideBusqueda } from '@/helpers/busqueda'
import { cargarRegistros } from '@/helpers/listas'
import { mensajeDeError, notify } from '@/helpers/notificaciones'
import { Button, Dialog, InputGroup, InputGroupAddon, InputText } from 'primevue';

const RUTA_API = 'clientes';

const clientes = ref<Cliente[]>([]);
const clienteDelete = ref<Cliente | null>(null);
const mostrarConfirmacion = ref(false);
const busqueda = ref('');

const emit = defineEmits(['edit']);

const clientesFiltrados = computed(() =>
  clientes.value.filter(cliente =>
    coincideBusqueda(busqueda.value, [
      cliente.nombre,
      cliente.documento,
      cliente.telefono ?? '',
      cliente.direccion ?? '',
    ]),
  ),
);

async function obtenerLista() {
  await cargarRegistros(
    clientes,
    RUTA_API,
    'No se pudo cargar la lista de clientes',
  );
}

function editar(cliente: Cliente) {
  emit('edit', cliente);
}

function confirmarEliminar(cliente: Cliente) {
  clienteDelete.value = cliente;
  mostrarConfirmacion.value = true;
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

onMounted(obtenerLista);

defineExpose({ obtenerLista });
</script>

<template>
  <div class="clientes-lista">
    <InputGroup class="buscador">
      <InputGroupAddon>
        <i class="pi pi-search"></i>
      </InputGroupAddon>

      <InputText
        v-model="busqueda"
        placeholder="Buscar cliente..."
      />
    </InputGroup>

    <div class="tabla-contenedor">
      <table class="tabla-clientes">
        <thead>
          <tr>
            <th>N.º</th>
            <th>Nombre</th>
            <th>Documento</th>
            <th>Teléfono</th>
            <th>Dirección</th>
            <th>Acciones</th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="(cliente, index) in clientesFiltrados"
            :key="cliente.id"
          >
            <td>{{ index + 1 }}</td>
            <td>{{ cliente.nombre }}</td>
            <td>{{ cliente.documento }}</td>
            <td>{{ cliente.telefono || '-' }}</td>
            <td>{{ cliente.direccion || '-' }}</td>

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
            <td colspan="6" class="sin-registros">
              No se encontraron clientes.
            </td>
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
          <strong>{{ clienteDelete?.nombre }}</strong>?
        </p>
      </div>

      <template #footer>
        <Button
          label="Cancelar"
          severity="secondary"
          outlined
          @click="mostrarConfirmacion = false"
        />

        <Button
          label="Eliminar"
          severity="danger"
          @click="eliminar"
        />
      </template>
    </Dialog>
  </div>
</template>


<style scoped>
.clientes-lista {
  width: 100%;
}

/* Buscador */
.buscador {
  width: 100%;
  margin-bottom: 16px;
}

.buscador :deep(.p-inputtext) {
  border-radius: 0 8px 8px 0;
  padding: 11px;
  font-size: 0.95rem;
}

.buscador :deep(.p-inputgroupaddon) {
  background: var(--surface-card);
  border-radius: 8px 0 0 8px;
}

/* Contenedor de tabla */
.tabla-contenedor {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--surface-border);
  border-radius: 15px;
}

/* Tabla */
.tabla-clientes {
  width: 100%;
  border-collapse: collapse;
  min-width: 750px;
}

.tabla-clientes th {
  padding: 12px 10px;
  text-align: left;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: var(--text-color-secondary);
  background: var(--surface-ground);
  border-bottom: 1px solid var(--surface-border);
}

.tabla-clientes td {
  padding: 13px 10px;
  font-size: 0.85rem;
  color: var(--text-color);
  border-bottom: 1px solid var(--surface-border);
}

.tabla-clientes tbody tr:last-child td {
  border-bottom: none;
}

.tabla-clientes tbody tr:hover {
  background: var(--surface-hover);
}

/* Acciones */
.acciones {
  white-space: nowrap;
}

.acciones :deep(.p-button) {
  width: 32px;
  height: 32px;
}

/* Estado vacío */
.sin-registros {
  text-align: center !important;
  padding: 25px !important;
  color: var(--text-color-secondary) !important;
  font-size: 0.85rem !important;
}

/* Confirmación */
.confirmacion-contenido {
  display: flex;
  align-items: center;
  gap: 15px;
}

.confirmacion-contenido i {
  font-size: 1.8rem;
  color: var(--orange-500);
}

.confirmacion-contenido p {
  margin: 0;
  line-height: 1.5;
}

@media (max-width: 600px) {
  .tabla-clientes {
    min-width: 650px;
  }
}
</style>
