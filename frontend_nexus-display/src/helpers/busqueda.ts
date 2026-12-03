/** Paso el texto a minúsculas y le quito los espacios de los extremos. */
export function normalizarTexto(texto: string | null | undefined): string {
  return (texto ?? '').trim().toLowerCase()
}

/** Compara los campos juntos; buscador vacío = todo coincide. */
export function coincideBusqueda(
  texto: string,
  campos: (string | null | undefined)[],
): boolean {
  const buscado = normalizarTexto(texto)
  if (!buscado) return true
  return campos.join(' ').toLowerCase().includes(buscado)
}
