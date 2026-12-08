// =====================================================================
// src/components/TablaProductos.jsx
// Pestaña con la tabla de todos los productos y sus precios calculados.
// Maneja tres estados antes de mostrar la tabla:
//   1. cargando  -> muestra un indicador
//   2. error     -> muestra el mensaje y un botón para reintentar
//   3. vacío     -> invita a agregar el primer producto
// Además permite descargar la tabla en PDF.
// =====================================================================

import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { conCalculos, aDinero, aPorcentaje } from '../utils/calculos'
import { buscarTipo, unidadDe } from '../utils/tipos'

// Genera y descarga el PDF con las filas que recibe.
const descargarPDF = (filas) => {
  const doc = new jsPDF({ orientation: 'landscape' }) // hoja horizontal: caben más columnas

  doc.setFontSize(16)
  doc.text('Costeador - Lista de precios', 14, 16)
  doc.setFontSize(10)
  doc.text(`Generado el ${new Date().toLocaleDateString('es-MX')}`, 14, 23)

  // autoTable dibuja la tabla. "head" son los encabezados y "body" las filas.
  // map convierte cada producto en un arreglo con el texto de cada columna.
  autoTable(doc, {
    startY: 28,
    head: [
      [
        'Producto',
        'Tipo',
        'Cantidad',
        'Costo',
        'Costo unitario',
        'Recargo',
        'Margen de utilidad',
        'Precio de venta',
        'Proveedor',
      ],
    ],
    body: filas.map(
      ({ nombre, tipo, piezas, costo, recargo, proveedor, costoUnidad, precio, margenUtilidad }) => {
      const unidad = unidadDe(tipo)
      return [
        nombre,
        buscarTipo(tipo)?.etiqueta ?? tipo,
        `${piezas} ${unidad}`,
        aDinero(costo),
        `${aDinero(costoUnidad)} / ${unidad}`,
        `${recargo}%`,
        aPorcentaje(margenUtilidad),
        `${aDinero(precio)} / ${unidad}`,
        proveedor,
      ]
    },
    ),
    headStyles: { fillColor: [31, 122, 77] }, // el verde de la app
    styles: { fontSize: 9 },
  })

  doc.save('lista-de-precios.pdf')
}

function TablaProductos({ productos, cargando, error, alReintentar, alEliminar, redondeo = 0 }) {
  if (cargando) {
    return (
      <section className="tarjeta estado">
        <div className="spinner" />
        <p>Cargando productos...</p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="tarjeta estado">
        <p className="texto-error">⚠️ {error}</p>
        <button className="boton" onClick={alReintentar}>
          Reintentar
        </button>
      </section>
    )
  }

  if (productos.length === 0) {
    return (
      <section className="tarjeta estado">
        <p>Todavía no hay productos. Agrega el primero en la pestaña "Agregar producto".</p>
      </section>
    )
  }

  // Preparamos las filas:
  //  1. [...productos] -> spread: copia del arreglo (sort modifica el arreglo
  //     original y no queremos tocar el estado de React)
  //  2. sort           -> ordena alfabéticamente por nombre
  //  3. map(...)         -> agrega costo por unidad, precio y margen de utilidad a cada producto
  const filas = [...productos]
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .map((p) => conCalculos(p, redondeo))

  return (
    <section className="tarjeta">
      <div className="tabla-encabezado">
        <h2>Tabla de precios</h2>
        <button className="boton" onClick={() => descargarPDF(filas)}>
          📄 Descargar PDF
        </button>
      </div>

      <div className="tabla-contenedor">
        <table>
          <thead>
            <tr>
              <th>Producto</th>
              <th>Tipo</th>
              <th>Cantidad</th>
              <th>Costo</th>
              <th>Costo unitario</th>
              <th>Recargo</th>
              <th>Margen de utilidad</th>
              <th>Precio de venta</th>
              <th>Proveedor</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {/* map: cada producto se convierte en una fila <tr> */}
            {filas.map(
              ({
                id,
                nombre,
                tipo,
                piezas,
                costo,
                recargo,
                proveedor,
                costoUnidad,
                precio,
                margenUtilidad,
              }) => {
                const unidad = unidadDe(tipo)
                return (
                  <tr key={id}>
                    <td data-label="Producto">
                      <strong>{nombre}</strong>
                    </td>
                    <td data-label="Tipo">
                      <span className="etiqueta">{buscarTipo(tipo)?.etiqueta ?? tipo}</span>
                    </td>
                    <td data-label="Cantidad">
                      {piezas} {unidad}
                    </td>
                    <td data-label="Costo">{aDinero(costo)}</td>
                    <td data-label="Costo unitario">
                      {aDinero(costoUnidad)} / {unidad}
                    </td>
                    <td data-label="Recargo">{recargo}%</td>
                    <td data-label="Margen de utilidad">{aPorcentaje(margenUtilidad)}</td>
                    <td data-label="Precio de venta" className="precio">
                      {aDinero(precio)} / {unidad}
                    </td>
                    <td data-label="Proveedor">{proveedor}</td>
                    <td>
                      <button
                        className="boton boton-peligro boton-chico"
                        onClick={() => alEliminar(id)}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                )
              },
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default TablaProductos