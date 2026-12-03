// El dibujo del QR es de 21x21 celdas, el mismo tamaño que declara la grilla
// .qr-demo en app.css. Si cambia uno hay que cambiar el otro.
const LADO_QR = 21

/** Arma el patrón decorativo del QR de demostración con una semilla fija. */
export function generarPatronQr(): boolean[] {
  const celdas: boolean[] = []
  let semilla = 20261118
  for (let indice = 0; indice < LADO_QR * LADO_QR; indice += 1) {
    semilla = (semilla * 1103515245 + 12345) % 2147483648
    celdas.push(semilla % 100 > 46)
  }
  return celdas
}
