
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
      documento: '',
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
  documento: '',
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
          documento: '',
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
        documento: '',
        telefono: '',
        direccion: '',
      };
    }
  },
);

async function guardar() {
  const datos = {
    nombre: formCliente.value.nombre.trim(),
    documento: formCliente.value.documento.trim(),
    telefono: formCliente.value.telefono?.trim() || '',
    direccion: formCliente.value.direccion?.trim() || '',
  };

  if (!datos.nombre || !datos.documento) {
    notify.error('El nombre y documento son obligatorios');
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
    :header="modoEdicion ? 'Editar cliente' : 'Registrar cliente'"
    :style="{ width: '500px' }"
    :breakpoints="{ '640px': '95vw' }"
  >
    <form @submit.prevent="guardar" class="formulario-cliente">
      <div class="campo">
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
        <label for="documento">Documento de identidad / NIT *</label>

        <InputText
          id="documento"
          v-model="formCliente.documento"
          placeholder="Ingrese el documento"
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

      <div class="campo">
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
.formulario-Cliente {
  display: flex;
  flex-direction: column;
  gap: 18px;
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
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 10px;
}
</style>
