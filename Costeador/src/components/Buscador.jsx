// =====================================================================
// src/components/Buscador.jsx
// Pestaña para buscar un producto por nombre.
//   - Si NO existe: pregunta si quieres crearlo (te lleva al formulario
//     con el nombre ya escrito).
//   - Si existe: muestra todas sus versiones (proveedores) con los
//     cálculos, marca el proveedor más barato y deja modificar.
// =====================================================================

import { useState } from 'react'
import { buscarProductos, actualizarProducto } from '../api'
import { TIPOS, buscarTipo, unidadDe } from '../utils/tipos'
import { conCalculos, aDinero, aPorcentaje } from '../utils/calculos'

// ---------------------------------------------------------------------
// Sub-componente: formulario para modificar UN producto.
// Se muestra dentro de la tarjeta cuando pulsas "Modificar".
// ---------------------------------------------------------------------
function EdicionProducto({ producto, alGuardado, alCancelar }) {
  // "borrador" es una COPIA del producto (spread): puedes cambiar cosas
  // y, si cancelas, el producto original no se toca.
  const [borrador, setBorrador] = useState({ ...producto })
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const tipoActual = buscarTipo(borrador.tipo)

  const manejarCambio = ({ target }) => {
    const { name, value } = target

    if (name === 'tipo') {
      const { fija } = buscarTipo(value)
      setBorrador({ ...borrador, tipo: value, piezas: fija ?? '' })
      return
    }
    setBorrador({ ...borrador, [name]: value })
  }

  const guardar = async (evento) => {
    evento.preventDefault()
    setGuardando(true)
    setError('')

    try {
      // Deconstrucción con "resto": separamos el id y dejamos todo lo
      // demás junto en "cambios".
      const { id, ...cambios } = borrador
      const actualizado = await actualizarProducto(id, cambios)
      alGuardado(actualizado)
    } catch (e) {
      // El servidor valida y responde con el motivo (campos vacíos,
      // duplicado, etc.). Lo mostramos tal cual.
      setError(e.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className="formulario" onSubmit={guardar} noValidate>
      <div className="campo campo-ancho">
        <label htmlFor="e-nombre">Nombre del producto</label>
        <input id="e-nombre" name="nombre" value={borrador.nombre} onChange={manejarCambio} />
      </div>

      <div className="campo">
        <label htmlFor="e-tipo">Tipo de presentación</label>
        <select id="e-tipo" name="tipo" value={borrador.tipo} onChange={manejarCambio}>
          {TIPOS.map(({ valor, etiqueta }) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </select>
      </div>

      <div className="campo">
        <label htmlFor="e-piezas">{tipoActual.cantidad}</label>
        <input
          id="e-piezas"
          name="piezas"
          inputMode="decimal"
          value={borrador.piezas}
          onChange={manejarCambio}
          readOnly={Boolean(tipoActual.fija)}
        />
      </div>

      <div className="campo">
        <label htmlFor="e-costo">Costo total pagado ($)</label>
        <input
          id="e-costo"
          name="costo"
          inputMode="decimal"
          value={borrador.costo}
          onChange={manejarCambio}
        />
      </div>

      <div className="campo">
        <label htmlFor="e-recargo">Recargo sobre el costo (%)</label>
        <input
          id="e-recargo"
          name="recargo"
          inputMode="decimal"
          value={borrador.recargo}
          onChange={manejarCambio}
        />
      </div>

      <div className="campo campo-ancho">
        <label htmlFor="e-proveedor">Proveedor</label>
        <input
          id="e-proveedor"
          name="proveedor"
          value={borrador.proveedor}
          onChange={manejarCambio}
        />
      </div>

      {error && <p className="errores campo-ancho">{error}</p>}

      <div className="botones campo-ancho">
        <button type="submit" className="boton" disabled={guardando}>
          {guardando ? 'Guardando...' : 'Guardar cambios'}
        </button>
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

// ---------------------------------------------------------------------
// Componente principal de la pestaña
//   alCrearNuevo -> lleva al formulario de "Agregar" con el nombre puesto
//   alActualizar -> avisa a App.jsx que un producto cambió
//   mostrarAviso -> mensaje flotante
// ---------------------------------------------------------------------
function Buscador({ alCrearNuevo, alActualizar, mostrarAviso, redondeo = 0 }) {
  const [consulta, setConsulta] = useState('') // lo que se está escribiendo
  const [buscado, setBuscado] = useState('') // lo que realmente se buscó
  const [resultados, setResultados] = useState(null) // null = todavía no se ha buscado
  const [buscando, setBuscando] = useState(false)
  const [error, setError] = useState('')
  const [editandoId, setEditandoId] = useState(null) // id del producto que se está editando

  const manejarBusqueda = async (evento) => {
    evento.preventDefault()

    if (!consulta.trim()) {
      setError('Escribe el nombre del producto que quieres buscar')
      return
    }

    setBuscando(true)
    setError('')
    setEditandoId(null)

    try {
      setResultados(await buscarProductos(consulta))
      setBuscado(consulta.trim())
    } catch (e) {
      setError(e.message)
      setResultados(null)
    } finally {
      setBuscando(false)
    }
  }

  // Se ejecuta cuando el servidor confirma que el producto se modificó.
  const manejarGuardado = (actualizado) => {
    // map recorre los resultados y reemplaza SOLO el producto modificado.
    setResultados(resultados.map((p) => (p.id === actualizado.id ? actualizado : p)))
    setEditandoId(null)
    alActualizar(actualizado) // también actualiza la lista general en App.jsx
    mostrarAviso('Producto modificado correctamente')
  }

  // Agregamos los cálculos a cada resultado (precio, costo unitario...).
  // (p) => conCalculos(p, redondeo): le pasamos también el redondeo elegido.
  const filas = (resultados ?? []).map((p) => conCalculos(p, redondeo))

  // ¿Este resultado es el de menor costo por unidad? Solo se compara contra
  // productos de la misma unidad (kilos con kilos, piezas con piezas).
  const esMasBarato = (fila) => {
    const comparables = filas.filter((o) => unidadDe(o.tipo) === unidadDe(fila.tipo))
    return (
      comparables.length > 1 &&
      fila.costoUnidad === Math.min(...comparables.map((o) => o.costoUnidad))
    )
  }

  return (
    <section className="tarjeta">
      <h2>Buscar producto</h2>

      <form className="buscador" onSubmit={manejarBusqueda}>
        <input
          value={consulta}
          onChange={({ target }) => setConsulta(target.value)}
          placeholder="Ej. aceite, azucar, papel..."
          aria-label="Nombre del producto a buscar"
        />
        <button type="submit" className="boton" disabled={buscando}>
          {buscando ? 'Buscando...' : '🔍 Buscar'}
        </button>
      </form>

      {error && <p className="errores">{error}</p>}

      {/* ---- Caso 1: no existe ---- */}
      {resultados !== null && resultados.length === 0 && (
        <div className="estado">
          <p>
            No encontramos “{buscado}” en tus productos. ¿Quieres crearlo?
          </p>
          <button className="boton" onClick={() => alCrearNuevo(buscado)}>
            ➕ Crear “{buscado}”
          </button>
        </div>
      )}

      {/* ---- Caso 2: existe (puede haber varios proveedores) ---- */}
      {filas.length > 0 && (
        <>
          <p className="ayuda">
            {filas.length} resultado(s) para “{buscado}”.
            {filas.length > 1 && ' El proveedor más barato por unidad está marcado.'}
          </p>

          <div className="resultados">
            {filas.map((fila) => {
              const unidad = unidadDe(fila.tipo)
              return (
                <article
                  key={fila.id}
                  className={`resultado ${esMasBarato(fila) ? 'mejor' : ''}`}
                >
                  {editandoId === fila.id ? (
                    <EdicionProducto
                      producto={resultados.find((p) => p.id === fila.id)}
                      alGuardado={manejarGuardado}
                      alCancelar={() => setEditandoId(null)}
                    />
                  ) : (
                    <>
                      <div className="resultado-cabecera">
                        <div>
                          <h3>{fila.nombre}</h3>
                          <span className="etiqueta">
                            {buscarTipo(fila.tipo)?.etiqueta ?? fila.tipo}
                          </span>
                        </div>
                        {esMasBarato(fila) && <span className="insignia">⭐ Más barato</span>}
                      </div>

                      <div className="datos">
                        <div className="dato">
                          <span>Proveedor</span>
                          <strong>{fila.proveedor}</strong>
                        </div>
                        <div className="dato">
                          <span>Cantidad</span>
                          <strong>
                            {fila.piezas} {unidad}
                          </strong>
                        </div>
                        <div className="dato">
                          <span>Costo</span>
                          <strong>{aDinero(fila.costo)}</strong>
                        </div>
                        <div className="dato">
                          <span>Costo unitario</span>
                          <strong>
                            {aDinero(fila.costoUnidad)} / {unidad}
                          </strong>
                        </div>
                        <div className="dato">
                          <span>Recargo sobre costo</span>
                          <strong>{fila.recargo}%</strong>
                        </div>
                        <div className="dato">
                          <span>Margen de utilidad</span>
                          <strong>{aPorcentaje(fila.margenUtilidad)}</strong>
                        </div>
                        <div className="dato destacado">
                          <span>Precio de venta</span>
                          <strong>
                            {aDinero(fila.precio)} / {unidad}
                          </strong>
                        </div>
                      </div>

                      <button
                        className="boton boton-secundario boton-chico"
                        onClick={() => setEditandoId(fila.id)}
                      >
                        ✏️ Modificar
                      </button>
                    </>
                  )}
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

export default Buscador