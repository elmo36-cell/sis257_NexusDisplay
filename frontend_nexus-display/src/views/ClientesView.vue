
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
  documento: '',
  telefono: '',
  direccion: '',
});

function abrirFormulario() {
  modoEdicion.value = false;

  clienteSeleccionado.value = {
    id: 0,
    nombre: '',
    documento: '',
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
  <div class="clientes-pagina">
    <div class="encabezado-pagina">
      <h2>Gestión de Clientes</h2>

      <button class="btn-nuevo" @click="abrirFormulario">
        <i class="pi pi-plus"></i>
        Registrar Cliente
      </button>
    </div>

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

<style scoped>
.clientes-pagina {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 30px 20px;
  box-sizing: border-box;
}

.encabezado-pagina {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
}

.encabezado-pagina h1 {
  font-size: 1.1rem;
  font-weight: 700;
  margin: 0;
  color: var(--text-color);
}

.btn-nuevo {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border: none;
  border-radius: 10px;
  background: #0891b2;
  color: white;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s;
}

.btn-nuevo:hover {
  background: #0e7490;
  transform: translateY(-1px);
}

@media (max-width: 600px) {
  .clientes-pagina {
    padding: 20px 14px;
  }

  .encabezado-pagina {
    align-items: flex-start;
  }

  .encabezado-pagina h1 {
    font-size: 1rem;
  }

  .btn-nuevo {
    padding: 9px 12px;
    font-size: 0.85rem;
  }
}
</style>
