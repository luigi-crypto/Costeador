// =====================================================================
// server/index.js
// Servidor del Costeador usando SOLO Node.js (módulo http, sin Express).
//
// Idea general: el servidor escucha peticiones HTTP, revisa el método
// (GET, POST, PUT, DELETE) y la ruta (/api/productos...), lee o escribe
// el archivo productos.json y responde siempre en formato JSON.
// =====================================================================

// ---- 1. Importaciones (módulos que ya trae Node, no se instala nada) ----
import http from 'node:http' // crear el servidor
import { readFile, writeFile } from 'node:fs/promises' // leer/escribir archivos con promesas
import { fileURLToPath } from 'node:url' // ayuda para calcular rutas de archivos
import path from 'node:path' // unir rutas de carpetas

// ---- 2. Configuración ----
const PUERTO = 3000

// En módulos ES no existe __dirname, así que lo construimos nosotros.
// Así el servidor siempre encuentra productos.json sin importar desde
// qué carpeta lo ejecutes.
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ARCHIVO = path.join(__dirname, 'productos.json')

// Tamaño máximo del cuerpo de una petición (un producto pesa menos de 1 KB).
const LIMITE_CUERPO = 10_000

// Tipos de presentación permitidos (los mismos del formulario)
const TIPOS_VALIDOS = [
  'a granel',
  'pieza',
  'caja',
  'colchon',
  'paquete',
  'bulto',
  'charola',
  'docena',
  'bolsa',
  'six-pack',
]

// ---- 3. Error personalizado ----
// Un error que además lleva el código HTTP que debemos responder
// (400, 404, 409...). Así, desde cualquier parte del código podemos
// hacer "throw new ErrorHttp(404, 'No existe')" y el servidor sabrá
// qué responder.
class ErrorHttp extends Error {
  constructor(estado, mensaje) {
    super(mensaje)
    this.estado = estado
  }
}

// ---- 4. Funciones de apoyo (todas son arrow functions) ----

// Compatibilidad con productos guardados antes: el recargo se llamaba "margen".
// Deconstrucción con resto: sacamos "margen" y dejamos lo demás en "resto".
// Si el producto es viejo, lo devolvemos con el campo nuevo (spread).
const migrar = ({ margen, ...resto }) =>
  margen !== undefined && resto.recargo === undefined ? { ...resto, recargo: margen } : resto

// Lee el archivo y lo convierte de texto JSON a un arreglo de JavaScript.
// Si el archivo todavía no existe, devuelve un arreglo vacío.
const leerProductos = async () => {
  try {
    const texto = await readFile(ARCHIVO, 'utf-8')
    return JSON.parse(texto).map(migrar)
  } catch (error) {
    if (error.code === 'ENOENT') return [] // ENOENT = "el archivo no existe"
    throw error // cualquier otro fallo sí es un problema real (llegará como 500)
  }
}

// Convierte el arreglo a texto JSON (con sangría para que sea legible)
// y lo guarda en el archivo.
const guardarProductos = (productos) =>
  writeFile(ARCHIVO, JSON.stringify(productos, null, 2), 'utf-8')

// Responde al navegador con un código de estado y un objeto convertido a JSON.
const enviarJSON = (res, estado, datos) => {
  res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(datos))
}

// Lee el cuerpo (body) de una petición POST o PUT.
// El cuerpo llega en "trozos" (chunks); los juntamos y al final los
// convertimos de texto a objeto. Se usa una Promise para poder usar
// "await" más adelante.
const leerCuerpo = (req) =>
  new Promise((resolve, reject) => {
    let texto = ''
    let excedido = false

    req.on('data', (trozo) => {
      if (excedido) return // ya pasó el límite: ignoramos el resto
      texto += trozo
      if (texto.length > LIMITE_CUERPO) {
        excedido = true
        texto = ''
      }
    })
    req.on('end', () => {
      if (excedido) {
        // 413 = "Payload Too Large": los datos enviados son demasiado grandes
        reject(new ErrorHttp(413, 'Los datos enviados son demasiado grandes'))
        return
      }
      try {
        resolve(texto ? JSON.parse(texto) : {})
      } catch {
        reject(new ErrorHttp(400, 'El cuerpo de la petición no es un JSON válido'))
      }
    })
    req.on('error', reject)
  })

// Quita acentos, mayúsculas y espacios sobrantes para comparar textos.
// "Azúcar " y "azucar" quedan iguales. Sirve para el buscador y para
// detectar productos duplicados.
const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD') // separa las letras de sus acentos
    .replace(/[\u0300-\u036f]/g, '') // elimina los acentos
    .toLowerCase()
    .trim()

// Convierte lo que escriba el usuario en número.
// Acepta "30", "30%" y "30,5". Si no es un número válido devuelve NaN.
const aNumero = (valor) => {
  const limpio = String(valor ?? '')
    .replace('%', '')
    .replace(',', '.')
    .trim()
  return limpio === '' ? NaN : Number(limpio)
}

// Revisa los datos de un producto. Si algo está mal lanza un error 400
// con todos los problemas juntos; si todo está bien devuelve el producto
// ya limpio (textos sin espacios extra y números como números).
const validarProducto = (datos) => {
  // Deconstrucción: sacamos cada campo del objeto en una sola línea
  const { nombre, tipo, piezas, costo, recargo, proveedor } = datos

  const producto = {
    nombre: String(nombre ?? '').trim(),
    tipo: normalizar(tipo),
    piezas: aNumero(piezas),
    costo: aNumero(costo),
    recargo: aNumero(recargo),
    proveedor: String(proveedor ?? '').trim(),
  }

  const errores = []
  if (!producto.nombre) errores.push('El nombre es obligatorio')
  if (!TIPOS_VALIDOS.includes(producto.tipo)) errores.push('El tipo no es válido')
  if (!Number.isFinite(producto.piezas) || producto.piezas <= 0)
    errores.push('Las piezas (o kilos) deben ser un número mayor a 0')
  if (!Number.isFinite(producto.costo) || producto.costo <= 0)
    errores.push('El costo debe ser un número mayor a 0')
  if (!Number.isFinite(producto.recargo) || producto.recargo < 0)
    errores.push('El recargo sobre el costo debe ser un número de 0 en adelante')
  if (!producto.proveedor) errores.push('El proveedor es obligatorio')

  if (errores.length > 0) throw new ErrorHttp(400, errores.join('. '))
  return producto
}

// ¿Ya existe el mismo producto, del mismo tipo y con el mismo proveedor?
// "idIgnorado" sirve al modificar: un producto no cuenta como duplicado
// de sí mismo.
const esDuplicado = (productos, { nombre, tipo, proveedor }, idIgnorado = null) =>
  productos.some(
    (p) =>
      p.id !== idIgnorado &&
      normalizar(p.nombre) === normalizar(nombre) &&
      normalizar(p.tipo) === normalizar(tipo) &&
      normalizar(p.proveedor) === normalizar(proveedor),
  )

// ---- 5. Rutas ----
// Aquí se decide qué hacer según el método y la ruta de la petición.
const manejarPeticion = async (req, res) => {
  // Deconstrucción otra vez: de la URL sacamos la ruta y los parámetros
  // (lo que va después del "?", por ejemplo ?nombre=aceite)
  const { pathname, searchParams } = new URL(req.url, `http://${req.headers.host}`)
  const { method } = req

  // GET /api/productos  ->  lista todos los productos
  if (method === 'GET' && pathname === '/api/productos') {
    const productos = await leerProductos()
    return enviarJSON(res, 200, productos)
  }

  // GET /api/productos/buscar?nombre=aceite  ->  busca por nombre
  // Si no hay coincidencias responde 200 con un arreglo vacío; el
  // frontend usa eso para preguntar "¿quieres crearlo?".
  if (method === 'GET' && pathname === '/api/productos/buscar') {
    const busqueda = normalizar(searchParams.get('nombre'))
    if (!busqueda) throw new ErrorHttp(400, 'Escribe el nombre a buscar')

    const productos = await leerProductos()
    const resultados = productos.filter((p) => normalizar(p.nombre).includes(busqueda))
    return enviarJSON(res, 200, resultados)
  }

  // POST /api/productos  ->  crea un producto nuevo
  if (method === 'POST' && pathname === '/api/productos') {
    const nuevo = validarProducto(await leerCuerpo(req))
    const productos = await leerProductos()

    if (esDuplicado(productos, nuevo)) {
      throw new ErrorHttp(409, 'Ya existe ese producto con ese tipo y proveedor')
    }

    // Nuevo id = el id más grande que exista + 1.
    // map saca solo los ids y el spread (...) los pasa a Math.max uno por uno.
    const id = Math.max(0, ...productos.map((p) => p.id)) + 1

    const producto = { id, ...nuevo } // spread: copia los campos de "nuevo" y agrega el id
    await guardarProductos([...productos, producto]) // spread: arreglo nuevo con todo lo anterior + el nuevo
    return enviarJSON(res, 201, producto)
  }

  // Rutas con id: /api/productos/5
  // La expresión regular revisa que la ruta termine en un número y lo
  // captura. coincide[1] es ese número (como texto).
  const coincide = pathname.match(/^\/api\/productos\/(\d+)$/)
  if (coincide) {
    const [, idTexto] = coincide // deconstrucción de arreglo: nos saltamos la posición 0
    const id = Number(idTexto)
    const productos = await leerProductos()
    const indice = productos.findIndex((p) => p.id === id)

    // PUT /api/productos/5  ->  modifica un producto
    if (method === 'PUT') {
      if (indice === -1) throw new ErrorHttp(404, 'Producto no encontrado')

      // Mezclamos lo guardado con lo nuevo. Lo que venga en el cuerpo
      // sobrescribe; lo que no venga se queda igual (por eso se puede
      // mandar solo el campo que cambió).
      const cambios = await leerCuerpo(req)
      const actualizado = validarProducto({ ...productos[indice], ...cambios })

      if (esDuplicado(productos, actualizado, id)) {
        throw new ErrorHttp(409, 'Ya existe ese producto con ese tipo y proveedor')
      }

      const resultado = { id, ...actualizado }
      // map recorre la lista y reemplaza solo el producto modificado
      await guardarProductos(productos.map((p) => (p.id === id ? resultado : p)))
      return enviarJSON(res, 200, resultado)
    }

    // DELETE /api/productos/5  ->  elimina un producto
    if (method === 'DELETE') {
      if (indice === -1) throw new ErrorHttp(404, 'Producto no encontrado')

      // filter se queda con todos menos el que se elimina
      await guardarProductos(productos.filter((p) => p.id !== id))
      return enviarJSON(res, 200, { mensaje: 'Producto eliminado' })
    }
  }

  // Si ninguna ruta coincidió, esa ruta no existe
  throw new ErrorHttp(404, 'Ruta no encontrada')
}

// ---- 6. Crear y encender el servidor ----
const servidor = http.createServer(async (req, res) => {
  try {
    await manejarPeticion(req, res)
  } catch (error) {
    // Todo error de arriba llega aquí. Si es un ErrorHttp usamos su
    // código (400, 404, 409...). Si es otro tipo de error (un bug, un
    // archivo dañado...) respondemos 500 sin mostrar detalles internos
    // al usuario. Gracias a este try/catch el servidor NO se cae.
    const estado = error instanceof ErrorHttp ? error.estado : 500
    if (estado === 500) console.error('Error interno:', error)

    enviarJSON(res, estado, {
      error: estado === 500 ? 'Error interno del servidor' : error.message,
    })
  }
})

servidor.listen(PUERTO, () => {
  console.log(`Servidor listo en http://localhost:${PUERTO}`)
})