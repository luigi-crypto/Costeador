// =====================================================================
// src/components/AgregarProducto.jsx
// Pestaña con el formulario para dar de alta un producto.
//   - Valida los campos antes de enviar
//   - Cambia la etiqueta de "cantidad" según el tipo elegido
//   - Muestra una vista previa del cálculo mientras escribes
// =====================================================================

import { useState } from 'react'
import { TIPOS, buscarTipo } from '../utils/tipos'
import { aNumero, conCalculos, aDinero, aPorcentaje } from '../utils/calculos'
import { crearProducto } from '../api'

// Estado inicial del formulario (también sirve para limpiarlo).
const FORMULARIO_VACIO = {
  nombre: '',
  tipo: 'caja',
  piezas: '',
  costo: '',
  recargo: '',
  proveedor: '',
}

// Revisa el formulario y devuelve una lista con los problemas encontrados.
// Si la lista queda vacía, todo está bien.
const validar = ({ nombre, piezas, costo, recargo, proveedor }) => {
  const errores = []
  if (!nombre.trim()) errores.push('Escribe el nombre del producto')
  if (!(aNumero(piezas) > 0)) errores.push('La cantidad debe ser un número mayor a 0')
  if (!(aNumero(costo) > 0)) errores.push('El costo debe ser un número mayor a 0')
  if (!(aNumero(recargo) >= 0)) errores.push('El recargo sobre el costo debe ser un número (ej. 30 o 30%)')
  if (!proveedor.trim()) errores.push('Escribe dónde lo compraste')
  return errores
}

// "alCrear" es una función que nos pasa App.jsx (se recibe como prop).
// La llamamos cuando el servidor confirma que el producto se guardó.
// "nombreInicial" viene del buscador cuando el producto no existía y el
// usuario eligió crearlo: así el nombre ya aparece escrito.
// "redondeo" es el paso elegido en el selector de App.jsx (0 = sin redondeo).
function AgregarProducto({ alCrear, nombreInicial = '', redondeo = 0 }) {
  const [formulario, setFormulario] = useState({ ...FORMULARIO_VACIO, nombre: nombreInicial })
  const [errores, setErrores] = useState([])
  const [enviando, setEnviando] = useState(false)

  // Información del tipo seleccionado (su etiqueta de cantidad, si es fijo, etc.)
  const tipoActual = buscarTipo(formulario.tipo)

  // Se ejecuta cada vez que el usuario escribe en un campo.
  const manejarCambio = ({ target }) => {
    const { name, value } = target // deconstrucción: nombre del campo y su valor

    if (name === 'tipo') {
      const { fija } = buscarTipo(value)
      // Si el tipo tiene piezas fijas (docena = 12) las ponemos solas.
      setFormulario({ ...formulario, tipo: value, piezas: fija ?? '' })
      return
    }

    // [name] es un nombre de propiedad dinámico: actualiza SOLO ese campo
    // y deja los demás igual (spread).
    setFormulario({ ...formulario, [name]: value })
  }

  const manejarEnvio = async (evento) => {
    evento.preventDefault() // evita que la página se recargue

    const problemas = validar(formulario)
    setErrores(problemas)
    if (problemas.length > 0) return // no enviamos nada si hay errores

    setEnviando(true)
    try {
      const creado = await crearProducto(formulario)
      alCrear(creado)
      setFormulario(FORMULARIO_VACIO) // limpiamos el formulario
    } catch (error) {
      setErrores([error.message]) // error del servidor (duplicado, red caída...)
    } finally {
      setEnviando(false) // pase lo que pase, se vuelve a habilitar el botón
    }
  }

  // ---- Vista previa del cálculo ----
  const numeros = {
    costo: aNumero(formulario.costo),
    piezas: aNumero(formulario.piezas),
    recargo: aNumero(formulario.recargo),
  }
  const hayVistaPrevia =
    numeros.piezas > 0 && numeros.costo > 0 && numeros.recargo >= 0

  // Usamos las mismas fórmulas que la tabla, así la vista previa siempre coincide.
  const vista = hayVistaPrevia ? conCalculos(numeros, redondeo) : null

  return (
    <section className="tarjeta">
      <h2>Agregar producto</h2>

      <form className="formulario" onSubmit={manejarEnvio} noValidate>
        <div className="campo campo-ancho">
          <label htmlFor="nombre">Nombre del producto</label>
          <input
            id="nombre"
            name="nombre"
            value={formulario.nombre}
            onChange={manejarCambio}
            placeholder="Ej. Aceite vegetal 1 L"
          />
        </div>

        <div className="campo">
          <label htmlFor="tipo">Tipo de presentación</label>
          <select id="tipo" name="tipo" value={formulario.tipo} onChange={manejarCambio}>
            {/* map convierte cada tipo del catálogo en una opción de la lista */}
            {TIPOS.map(({ valor, etiqueta }) => (
              <option key={valor} value={valor}>
                {etiqueta}
              </option>
            ))}
          </select>
        </div>

        <div className="campo">
          <label htmlFor="piezas">{tipoActual.cantidad}</label>
          <input
            id="piezas"
            name="piezas"
            inputMode="decimal"
            value={formulario.piezas}
            onChange={manejarCambio}
            readOnly={Boolean(tipoActual.fija)}
            placeholder="Ej. 12"
          />
        </div>

        <div className="campo">
          <label htmlFor="costo">Costo total pagado ($)</label>
          <input
            id="costo"
            name="costo"
            inputMode="decimal"
            value={formulario.costo}
            onChange={manejarCambio}
            placeholder="Ej. 240"
          />
          <small className="ayuda">Lo que pagaste por toda la caja, paquete o bulto</small>
        </div>

        <div className="campo">
          <label htmlFor="recargo">Recargo sobre el costo (%)</label>
          <input
            id="recargo"
            name="recargo"
            inputMode="decimal"
            value={formulario.recargo}
            onChange={manejarCambio}
            placeholder="Ej. 30"
          />
          <small className="ayuda">Lo que le sumas al costo: 30 significa costo × 1.30</small>
        </div>

        <div className="campo campo-ancho">
          <label htmlFor="proveedor">¿Dónde lo compraste?</label>
          <input
            id="proveedor"
            name="proveedor"
            value={formulario.proveedor}
            onChange={manejarCambio}
            placeholder="Ej. Bodega Central"
          />
        </div>

        {hayVistaPrevia && (
          <div className="vista-previa campo-ancho">
            <span>
              Costo por {tipoActual.valor === 'a granel' ? 'kilo' : 'pieza'}:{' '}
              <strong>{aDinero(vista.costoUnidad)}</strong>
            </span>
            <span>
              Precio de venta: <strong>{aDinero(vista.precio)}</strong>
            </span>
            <span>
              Margen de utilidad: <strong>{aPorcentaje(vista.margenUtilidad)}</strong>
            </span>
          </div>
        )}

        {errores.length > 0 && (
          <ul className="errores campo-ancho">
            {errores.map((mensaje) => (
              <li key={mensaje}>{mensaje}</li>
            ))}
          </ul>
        )}

        <div className="botones campo-ancho">
          <button type="submit" className="boton" disabled={enviando}>
            {enviando ? 'Guardando...' : 'Guardar producto'}
          </button>
          <button
            type="button"
            className="boton boton-secundario"
            onClick={() => {
              setFormulario(FORMULARIO_VACIO)
              setErrores([])
            }}
          >
            Limpiar
          </button>
        </div>
      </form>
    </section>
  )
}

export default AgregarProducto