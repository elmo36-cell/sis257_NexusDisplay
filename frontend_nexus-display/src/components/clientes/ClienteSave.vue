
<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import type { Cliente } from '@/models/cliente';
import clienteApi from '@/plugins/axios';
import { mensajeDeError, notify } from '@/helpers/notificaciones'
import { Button, Dialog, InputText } from 'primevue';

const RUTA_API = 'clientes';

const props = withDefaults(
  defineProps<{
    mostrar: boolean;
    cliente?: Cliente;
    modoEdicion?: boolean;
  }>(),
  {
    cliente: () => ({
      id: 0,
      nombre: '',
      ci: '',
      telefono: '',
      direccion: '',
    }),
    modoEdicion: false,
  },
);

const emit = defineEmits(['guardar', 'close']);

const dialogoVisible = computed({
  get: () => props.mostrar,
  set: (valor) => {
    if (!valor) emit('close');
  },
});

const formCliente = ref<Cliente>({
  id: 0,
  nombre: '',
  ci: '',
  telefono: '',
  direccion: '',
});
watch(
  () => props.cliente,
  (nuevo) => {
    formCliente.value = nuevo
      ? { ...nuevo }
      : {
          id: 0,
          nombre: '',
          ci: '',
          telefono: '',
          direccion: '',
        };
  },
  { immediate: true },
);

watch(
  () => props.mostrar,
  (visible) => {
    if (visible && !props.modoEdicion) {
      formCliente.value = {
        id: 0,
        nombre: '',
        ci: '',
        telefono: '',
        direccion: '',
      };
    }
  },
);

async function guardar() {
  const datos = {
    nombre: formCliente.value.nombre.trim(),
    ci: formCliente.value.ci.trim(),
    telefono: formCliente.value.telefono?.trim() || '',
    direccion: formCliente.value.direccion?.trim() || '',
  };

  if (!datos.nombre || !datos.ci) {
    notify.error('El nombre y ci son obligatorios');
    return;
  }

  try {
    if (props.modoEdicion) {
      await clienteApi.patch(`${RUTA_API}/${formCliente.value.id}`, datos);
      notify.success('Cliente actualizado correctamente');
    } else {
      await clienteApi.post(RUTA_API, datos);
      notify.success('Cliente registrado correctamente');
    }

    emit('guardar');
    emit('close');
  } catch (error) {
    notify.error(
      mensajeDeError(error, 'No se pudo guardar el cliente'),
    );
  }
}
</script>

<template>
  <Dialog
    v-model:visible="dialogoVisible"
    modal
    class="dialog-md"
    :header="modoEdicion ? 'Editar cliente' : 'Registrar cliente'"
  >
    <form @submit.prevent="guardar" class="formulario-cliente">
      <div class="campo campo--full">
        <label for="nombre">Nombre completo *</label>

        <InputText
          id="nombre"
          v-model="formCliente.nombre"
          placeholder="Ingrese el nombre completo"
          maxlength="100"
          required
        />
      </div>

      <div class="campo">
        <label for="ci">Documento de identidad / NIT *</label>

        <InputText
          id="ci"
          v-model="formCliente.ci"
          placeholder="Ingrese el CI"
          maxlength="30"
          required
        />
      </div>

      <div class="campo">
        <label for="telefono">Teléfono</label>

        <InputText
          id="telefono"
          v-model="formCliente.telefono"
          placeholder="Ingrese el teléfono"
          maxlength="20"
        />
      </div>

      <div class="campo campo--full">
        <label for="direccion">Dirección</label>

        <InputText
          id="direccion"
          v-model="formCliente.direccion"
          placeholder="Ingrese la dirección"
          maxlength="200"
        />
      </div>

      <div class="acciones-formulario">
        <Button
          type="button"
          label="Cancelar"
          severity="secondary"
          outlined
          @click="emit('close')"
        />

        <Button
          type="submit"
          :label="modoEdicion ? 'Actualizar' : 'Guardar'"
          icon="pi pi-save"
        />
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
/* Dos columnas para aprovechar el ancho del diálogo y no scrollear. */
.formulario-cliente {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 16px;
}

.campo--full {
  grid-column: 1 / -1;
}

.campo {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.campo label {
  font-weight: 600;
  color: var(--text-color);
}

.campo :deep(.p-inputtext) {
  width: 100%;
}

.acciones-formulario {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 10px;
}
</style>
