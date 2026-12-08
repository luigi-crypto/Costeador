// =====================================================================
// src/App.jsx
// Componente principal. Guarda el ESTADO compartido (la lista de
// productos, la pestaña activa, los avisos) y se lo pasa a cada pestaña
// mediante props.
// =====================================================================

import { useState, useEffect } from 'react'
import AgregarProducto from './components/AgregarProducto'
import TablaProductos from './components/TablaProductos'
import Buscador from './components/Buscador'
import ErrorBoundary from './components/ErrorBoundary'
import { OPCIONES_REDONDEO } from './utils/calculos'
import { obtenerProductos, eliminarProducto } from './api'

// Las pestañas como datos: así se dibujan con map en vez de repetir botones.
const PESTANAS = [
  { id: 'agregar', texto: '➕ Agregar producto' },
  { id: 'tabla', texto: '📋 Tabla de precios' },
  { id: 'buscar', texto: '🔍 Buscador' },
]

function App() {
  const [pestana, setPestana] = useState('agregar')
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState(null) // { texto, tipo } o null
  const [intento, setIntento] = useState(0) // sirve para "reintentar" la carga
  const [nombreNuevo, setNombreNuevo] = useState('') // nombre que viene del buscador
  const [redondeo, setRedondeo] = useState(0) // paso de redondeo del precio (0 = ninguno)

  // Se ejecuta al abrir la página y cada vez que cambia "intento".
  // Trae los productos guardados en el servidor.
  useEffect(() => {
    obtenerProductos()
      .then(setProductos)
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false))
  }, [intento])

  const reintentar = () => {
    setCargando(true)
    setError('')
    setIntento(intento + 1) // al cambiar, el useEffect de arriba se vuelve a ejecutar
  }

  // Muestra un mensaje flotante que desaparece solo a los 3 segundos.
  const mostrarAviso = (texto, tipo = 'ok') => {
    setAviso({ texto, tipo })
    setTimeout(() => setAviso(null), 3000)
  }

  // Cambio de pestaña normal: limpia el nombre que había traído el buscador.
  const cambiarPestana = (id) => {
    setNombreNuevo('')
    setPestana(id)
  }

  // Desde el buscador ("no existe, ¿quieres crearlo?"): vamos al formulario
  // de agregar con el nombre ya escrito.
  const irAAgregarConNombre = (nombre) => {
    setNombreNuevo(nombre)
    setPestana('agregar')
  }

  // Cuando el formulario guarda un producto, lo agregamos a la lista.
  // Spread: creamos un arreglo NUEVO con lo anterior + el producto nuevo
  // (React necesita un arreglo nuevo para saber que algo cambió).
  const alCrearProducto = (nuevo) => {
    setProductos([...productos, nuevo])
    setNombreNuevo('')
    mostrarAviso(`"${nuevo.nombre}" guardado correctamente`)
  }

  // Cuando el buscador modifica un producto, reemplazamos ese en la lista.
  const alActualizarProducto = (actualizado) => {
    setProductos(productos.map((p) => (p.id === actualizado.id ? actualizado : p)))
  }

  const alEliminarProducto = async (id) => {
    if (!window.confirm('¿Seguro que quieres eliminar este producto?')) return

    try {
      await eliminarProducto(id)
      // filter deja todos los productos menos el eliminado
      setProductos(productos.filter((p) => p.id !== id))
      mostrarAviso('Producto eliminado')
    } catch (e) {
      mostrarAviso(e.message, 'error')
    }
  }

  return (
    <div className="app">
      <header className="encabezado">
        <h1>🛒 Costeador de Abarrotes</h1>
        <p>Calcula el precio de venta de cada producto y compara proveedores</p>
      </header>

      <nav className="pestanas">
        {PESTANAS.map(({ id, texto }) => (
          <button
            key={id}
            className={`pestana ${pestana === id ? 'activa' : ''}`}
            onClick={() => cambiarPestana(id)}
          >
            {texto}
          </button>
        ))}

        {/* Selector de redondeo: afecta el precio de venta en toda la app */}
        <label className="opcion-redondeo">
          Redondeo del precio
          <select value={redondeo} onChange={({ target }) => setRedondeo(Number(target.value))}>
            {OPCIONES_REDONDEO.map(({ valor, texto }) => (
              <option key={valor} value={valor}>
                {texto}
              </option>
            ))}
          </select>
        </label>
      </nav>

      {/* key={pestana}: al cambiar de pestaña, el ErrorBoundary se reinicia solo */}
      <ErrorBoundary key={pestana}>
      <main>
        {pestana === 'agregar' && (
          <AgregarProducto
            alCrear={alCrearProducto}
            nombreInicial={nombreNuevo}
            redondeo={redondeo}
          />
        )}

        {pestana === 'tabla' && (
          <TablaProductos
            productos={productos}
            cargando={cargando}
            error={error}
            alReintentar={reintentar}
            alEliminar={alEliminarProducto}
            redondeo={redondeo}
          />
        )}

        {pestana === 'buscar' && (
          <Buscador
            alCrearNuevo={irAAgregarConNombre}
            alActualizar={alActualizarProducto}
            mostrarAviso={mostrarAviso}
            redondeo={redondeo}
          />
        )}
      </main>
      </ErrorBoundary>

      {aviso && <div className={`aviso ${aviso.tipo}`}>{aviso.texto}</div>}
    </div>
  )
}

export default App