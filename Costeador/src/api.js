// =====================================================================
// src/api.js
// Aquí vive TODA la comunicación con el servidor. Los componentes
// nunca usan fetch directamente; llaman a estas funciones.
// Ventaja: el manejo de errores (red caída, 404, 500...) está en un
// solo lugar y siempre produce un mensaje entendible para el usuario.
// =====================================================================

const BASE = '/api/productos'

// Función central: hace la petición y traduce cualquier problema
// en un Error con un mensaje claro.
const pedir = async (url, opciones) => {
  let respuesta

  try {
    respuesta = await fetch(url, opciones)
  } catch {
    // fetch solo falla así cuando no hay conexión con el servidor
    throw new Error('No se pudo conectar con el servidor. Revisa que esté encendido.')
  }

  // Si la respuesta no trae JSON (por ejemplo el 502 del proxy), usamos {}
  const datos = await respuesta.json().catch(() => ({}))

  if (!respuesta.ok) {
    if (datos.error) throw new Error(datos.error) // mensaje que mandó nuestro servidor
    if (respuesta.status >= 500) throw new Error('El servidor no está disponible en este momento.')
    throw new Error(`Algo salió mal (error ${respuesta.status}).`)
  }

  return datos
}

// Opciones para peticiones que mandan datos (POST y PUT)
const conCuerpo = (method, datos) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(datos),
})

export const obtenerProductos = () => pedir(BASE)

export const buscarProductos = (nombre) =>
  pedir(`${BASE}/buscar?nombre=${encodeURIComponent(nombre)}`)

export const crearProducto = (datos) => pedir(BASE, conCuerpo('POST', datos))

export const actualizarProducto = (id, cambios) =>
  pedir(`${BASE}/${id}`, conCuerpo('PUT', cambios))

export const eliminarProducto = (id) => pedir(`${BASE}/${id}`, { method: 'DELETE' })