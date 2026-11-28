
<script setup lang="ts">
import { ref } from 'vue';
import type { Cliente } from '@/models/cliente';
import ClienteList from '@/components/clientes/ClienteList.vue';
import ClienteSave from '@/components/clientes/ClienteSave.vue';

const listaRef = ref<InstanceType<typeof ClienteList> | null>(null);

const mostrarFormulario = ref(false);
const modoEdicion = ref(false);

const clienteSeleccionado = ref<Cliente>({
  id: 0,
  nombre: '',
  ci: '',
  telefono: '',
  direccion: '',
});

function abrirFormulario() {
  modoEdicion.value = false;

  clienteSeleccionado.value = {
    id: 0,
    nombre: '',
    ci: '',
    telefono: '',
    direccion: '',
  };

  mostrarFormulario.value = true;
}

function editarCliente(cliente: Cliente) {
  modoEdicion.value = true;
  clienteSeleccionado.value = { ...cliente };
  mostrarFormulario.value = true;
}

function cerrarFormulario() {
  mostrarFormulario.value = false;
}

async function guardarCliente() {
  mostrarFormulario.value = false;
  await listaRef.value?.obtenerLista();
}
</script>


<template>
  <div class="page-shell container">
    <header class="page-header">
      <h1 class="page-title">Gestión de Clientes</h1>

      <button class="btn btn-primary" @click="abrirFormulario">
        <i class="pi pi-plus me-2"></i>
        Registrar Cliente
      </button>
    </header>

    <ClienteList
      ref="listaRef"
      @edit="editarCliente"
    />

    <ClienteSave
      :mostrar="mostrarFormulario"
      :cliente="clienteSeleccionado"
      :modo-edicion="modoEdicion"
      @guardar="guardarCliente"
      @close="cerrarFormulario"
    />
  </div>
</template>
