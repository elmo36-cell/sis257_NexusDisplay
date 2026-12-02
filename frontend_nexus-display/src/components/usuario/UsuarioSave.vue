<script setup lang="ts">
import type { Usuario } from '@/models/usuario'
import type { Almacen } from '@/models/almacen'
import clienteApi from '@/plugins/axios'
import { mensajeDeError, notify } from '@/helpers/notificaciones'
import { Button, Dialog, InputText, Select, Checkbox } from 'primevue'
import { computed, onMounted, ref, watch } from 'vue'

const RUTA_API = 'usuarios'
const props = defineProps({
  mostrar: Boolean,
  usuario: {
    type: Object as () => Usuario,
    default: () => ({}) as Usuario,
  },
  modoEdicion: Boolean,
})
const emit = defineEmits(['guardar', 'close'])

const usuario = ref<Usuario>({ ...props.usuario })
const almacenes = ref<Almacen[]>([])

async function cargarAlmacenes() {
  try {
    const { data } = await clienteApi.get('almacenes')
    almacenes.value = Array.isArray(data) ? data : []
  } catch {
    almacenes.value = []
  }
}

onMounted(cargarAlmacenes)

// Los clientes no son usuarios: se registran en el módulo Clientes.
const rolesDisponibles = ['ADMIN', 'VENDEDOR']

const dialogoVisible = computed({
  get: () => props.mostrar,
  set: (value) => {
    if (!value) emit('close')
  },
})

/**
 * Copio al formulario los datos del usuario que se va a editar. La clave no
 * viene de la API (está oculta por seguridad), así que ese campo queda vacío y
 * solo se manda si escriben una nueva.
 */
function rellenarFormulario(datos: Usuario) {
  usuario.value = {
    ...datos,
    rol: datos.rol === 'ADMIN' ? 'ADMIN' : 'VENDEDOR',
    nombreUsuario: datos.nombreUsuario ?? '',
    correo: datos.correo ?? '',
    nombre: datos.nombre || '',
    primerApellido: datos.primerApellido || '',
    segundoApellido: datos.segundoApellido || '',
    telefono: datos.telefono || '',
    documento: datos.documento || '',
    idAlmacen: datos.idAlmacen ?? null,
    clave: '',
    activo: datos.activo ?? true,
  }
}

/** Dejo el formulario en blanco para dar de alta un usuario nuevo. */
function limpiarFormulario() {
  usuario.value = {
    rol: 'VENDEDOR',
    nombreUsuario: '',
    correo: '',
    nombre: '',
    primerApellido: '',
    segundoApellido: '',
    telefono: '',
    documento: '',
    idAlmacen: null,
    clave: '',
    activo: true,
  } as Usuario
}

// Identifico cada apertura del diálogo para que una respuesta lenta de la API
// no pise el formulario si mientras tanto se abrió otro usuario.
let solicitudActual = 0

watch(
  () => [props.mostrar, props.usuario?.id] as const,
  ([mostrar]) => {
    if (!mostrar) {
      solicitudActual++
      return
    }

    // Al crear arranco con el formulario en blanco para no arrastrar los datos
    // del usuario que se editó antes.
    if (!props.modoEdicion || !props.usuario?.id) {
      limpiarFormulario()
      return
    }

    // En edición relleno primero con la fila de la lista y después pido el
    // usuario completo a la API, así los campos quedan siempre actualizados.
    rellenarFormulario(props.usuario)
    const id = props.usuario.id
    const solicitud = ++solicitudActual
    clienteApi
      .get<Usuario>(`${RUTA_API}/${id}`)
      .then(({ data }) => {
        if (solicitud === solicitudActual && data?.id) rellenarFormulario(data)
      })
      .catch(() => {
        // Si falla la carga puntual me quedo con lo que ya traía la fila.
      })
  },
)

// Armo el cuerpo solo con lo que el backend espera. La clave se manda nada más
// si escribieron una nueva.
async function guardarCambios() {
  try {
    const cuerpo: Record<string, unknown> = {
      nombreUsuario: usuario.value.nombreUsuario,
      nombre: usuario.value.nombre?.trim() || undefined,
      primerApellido: usuario.value.primerApellido?.trim() || undefined,
      segundoApellido: usuario.value.segundoApellido?.trim() || undefined,
      correo: usuario.value.correo,
      telefono: usuario.value.telefono,
      // Si dejo el NIT / CI vacío mando undefined para no borrar el que ya
      // tenía el usuario en la base.
      documento: usuario.value.documento?.trim() || undefined,
      rol: usuario.value.rol,
      activo: Boolean(usuario.value.activo),
    }
    if (usuario.value.clave && usuario.value.clave.trim() !== '') {
      cuerpo.clave = usuario.value.clave
    }
    // Solo los vendedores tienen sucursal; un admin no queda atado a ninguna.
    cuerpo.idAlmacen =
      usuario.value.rol === 'VENDEDOR' && usuario.value.idAlmacen
        ? Number(usuario.value.idAlmacen)
        : null
    if (props.modoEdicion) {
      await clienteApi.patch(`${RUTA_API}/${usuario.value.id}`, cuerpo)
    } else {
      await clienteApi.post(RUTA_API, cuerpo)
    }
    emit('guardar')
    usuario.value = {} as Usuario
    dialogoVisible.value = false
    notify.success('Usuario guardado correctamente')
  } catch (error) {
    notify.error(mensajeDeError(error, 'Error al guardar el usuario'))
  }
}
</script>

<template>
  <Dialog
    v-model:visible="dialogoVisible"
    :header="
      props.modoEdicion
        ? 'Editar Usuario (Rol / Teléfono / Contraseña)'
        : 'Crear Usuario (Vendedor / Admin)'
    "
    class="dialog-lg"
    modal
  >
    <div class="usuario-grid pt-2">
      <!-- ROL -->
      <div class="campo-2">
        <div class="d-flex flex-column gap-1">
          <label class="fw-semibold">Rol</label>
          <Select
            v-model="usuario.rol"
            :options="rolesDisponibles"
            placeholder="Seleccione un rol"
            class="w-100"
          />
        </div>
      </div>

      <!-- SUCURSAL -->
      <div v-if="usuario.rol !== 'ADMIN'" class="campo-2">
        <div class="d-flex flex-column gap-1">
          <label class="fw-semibold">Sucursal asignada</label>

          <Select
            v-model="usuario.idAlmacen"
            :options="almacenes"
            optionLabel="nombre"
            optionValue="id"
            placeholder="Seleccione la sucursal del vendedor"
            showClear
            filter
            class="w-100"
          />

          <small class="text-muted">
            El vendedor solo verá y registrará ventas de esta sucursal.
          </small>
        </div>
      </div>

      <!-- NOMBRE -->
      <div class="campo-3">
        <div class="d-flex flex-column gap-1">
          <label class="fw-semibold">Nombre</label>
          <InputText v-model="usuario.nombre" class="w-100" placeholder="Ej: Juan" />
        </div>
      </div>

      <!-- PRIMER APELLIDO -->
      <div class="campo-3">
        <div class="d-flex flex-column gap-1">
          <label class="fw-semibold">Primer apellido</label>
          <InputText v-model="usuario.primerApellido" class="w-100" placeholder="Ej: Pérez" />
        </div>
      </div>

      <!-- SEGUNDO APELLIDO -->
      <div class="campo-3">
        <div class="d-flex flex-column gap-1">
          <label class="fw-semibold">Segundo apellido</label>
          <InputText v-model="usuario.segundoApellido" class="w-100" placeholder="Ej: Gómez" />
        </div>
      </div>

      <!-- NOMBRE DE USUARIO -->
      <div class="campo-2">
        <div class="d-flex flex-column gap-1">
          <label class="fw-semibold">Nombre de Usuario</label>
          <InputText
            v-model="usuario.nombreUsuario"
            class="w-100"
            placeholder="Ej: cliente_nuevo"
          />
        </div>
      </div>

      <!-- CORREO -->
      <div class="campo-2">
        <div class="d-flex flex-column gap-1">
          <label class="fw-semibold">Correo Electrónico</label>
          <InputText v-model="usuario.correo" class="w-100" placeholder="correo@ejemplo.com" />
        </div>
      </div>

      <!-- TELÉFONO -->
      <div class="campo-2">
        <div class="d-flex flex-column gap-1">
          <label class="fw-semibold">Teléfono / Celular de Contacto</label>
          <InputText v-model="usuario.telefono" class="w-100" placeholder="Ej: 71234567" />
        </div>
      </div>

      <!-- CI / NIT -->
      <div class="campo-2">
        <div class="d-flex flex-column gap-1">
          <label class="fw-semibold">NIT / CI</label>

          <InputText
            v-model="usuario.documento"
            class="w-100"
            maxlength="30"
            placeholder="Ej: 7123456"
          />
        </div>
      </div>

      <!-- CONTRASEÑA -->
      <div class="campo-2">
        <div class="d-flex flex-column gap-1">
          <label class="fw-semibold">
            {{ props.modoEdicion ? 'Nueva Contraseña (opcional)' : 'Contraseña' }}
          </label>

          <InputText
            v-model="usuario.clave"
            type="password"
            placeholder="Mínimo 6 caracteres"
            class="w-100"
          />
        </div>
      </div>

      <!-- ESTADO -->
      <div class="campo-2 estado-usuario">
        <div class="d-flex align-items-center gap-2 mt-2">
          <Checkbox v-model="usuario.activo" :binary="true" inputId="activoCheck" />
          <label for="activoCheck" class="fw-semibold mb-0"> Usuario Activo </label>
        </div>
      </div>

      <!-- BOTONES -->
      <div class="campo-1">
        <div class="d-flex justify-content-end gap-2 mt-2">
          <Button
            type="button"
            label="Cancelar"
            severity="secondary"
            @click="dialogoVisible = false"
          />

          <Button type="button" label="Guardar" @click="guardarCambios" />
        </div>
      </div>
    </div>
  </Dialog>
</template>
