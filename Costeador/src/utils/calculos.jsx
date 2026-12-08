// =====================================================================
// src/utils/calculos.js
// Todas las fórmulas del costeador en un solo lugar, para reutilizarlas
// en el formulario, la tabla, el PDF y el buscador.
// =====================================================================

// Convierte lo que escribe el usuario en número.
// Acepta "30", "30%" y "30,5". Si no es válido devuelve NaN.
export const aNumero = (valor) => {
  const limpio = String(valor ?? '')
    .replace('%', '')
    .replace(',', '.')
    .trim()
  return limpio === '' ? NaN : Number(limpio)
}

// Opciones del selector de redondeo (el número es el "paso" en pesos).
export const OPCIONES_REDONDEO = [
  { valor: 0, texto: 'Sin redondeo' },
  { valor: 0.5, texto: 'A $0.50 hacia arriba' },
  { valor: 1, texto: 'A $1.00 hacia arriba' },
]

// Costo de cada pieza (o de cada kilo si es a granel).
// Deconstrucción en los parámetros: sacamos "costo" y "piezas" del producto.
export const costoPorUnidad = ({ costo, piezas }) => costo / piezas

// Precio de venta = costo unitario + el recargo sobre el costo
// (ej. recargo 30 -> costo × 1.30).
export const precioVenta = (producto) =>
  costoPorUnidad(producto) * (1 + producto.recargo / 100)

// Redondea el precio HACIA ARRIBA al paso elegido (así nunca pierdes ganancia).
// Ejemplo con paso 0.5: 26.13 -> 26.50. Con paso 0 no hace nada.
// toFixed(6) evita errores de decimales de JavaScript (0.1 + 0.2 ...).
export const redondearPrecio = (precio, paso = 0) =>
  paso > 0 ? Math.ceil(Number((precio / paso).toFixed(6))) * paso : precio

// Devuelve una COPIA del producto con todos los cálculos agregados.
//   ganancia        = precio de venta - costo unitario
//   margenUtilidad  = qué parte del PRECIO DE VENTA es ganancia
//                     (no es lo mismo que el recargo, que se calcula sobre el COSTO)
// Ejemplo: costo $20, precio $26 -> ganancia $6 -> 6 / 26 = 23.08 %
export const conCalculos = (producto, paso = 0) => {
  const costoUnidad = costoPorUnidad(producto)
  const precio = redondearPrecio(precioVenta(producto), paso)
  const ganancia = precio - costoUnidad

  // Spread (...producto): copia todos los campos originales sin modificar el objeto.
  return {
    ...producto,
    costoUnidad,
    precio,
    ganancia,
    margenUtilidad: (ganancia / precio) * 100,
  }
}

// Formatea un número como porcentaje con 2 decimales: 23.0769 -> "23.08%"
export const aPorcentaje = (numero) => `${numero.toFixed(2)}%`

// Formatea un número como dinero mexicano: 26 -> "$26.00"
export const aDinero = (numero) =>
  numero.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })