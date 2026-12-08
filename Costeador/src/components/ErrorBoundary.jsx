// =====================================================================
// src/components/ErrorBoundary.jsx
// Red de seguridad: si un componente falla al dibujarse (por ejemplo un
// dato inesperado), en vez de dejar la pantalla en blanco mostramos un
// mensaje amable con un botón para reintentar.
//
// Nota: React solo permite hacer esto con un componente de CLASE
// (no existe todavía una versión con funciones).
// =====================================================================

import { Component } from 'react'

class ErrorBoundary extends Component {
  state = { huboError: false }

  // React llama a esta función cuando un componente hijo lanza un error:
  // devolvemos el nuevo estado para pasar a la pantalla de error.
  static getDerivedStateFromError() {
    return { huboError: true }
  }

  // Aquí dejamos registro del error técnico en la consola (para el programador).
  componentDidCatch(error, info) {
    console.error('Error al dibujar la pantalla:', error, info.componentStack)
  }

  render() {
    if (this.state.huboError) {
      return (
        <section className="tarjeta estado">
          <p className="texto-error">⚠️ Algo salió mal al mostrar esta pantalla.</p>
          <button className="boton" onClick={() => this.setState({ huboError: false })}>
            Intentar de nuevo
          </button>
        </section>
      )
    }

    return this.props.children // sin error: mostramos lo normal
  }
}

export default ErrorBoundary