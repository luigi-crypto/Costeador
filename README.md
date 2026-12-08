#  Costeador para Tienda de Abarrotes

Aplicación web para calcular el **costo por pieza** y el **precio de venta** de los productos de una tienda de abarrotes, y para **comparar proveedores** y quedarse con el más barato.

Proyecto de la materia **Desarrollo Web Avanzado** (Node.js + React con Vite).

---

##  ¿Qué problema resuelve?

En una tienda de abarrotes los productos se compran en presentaciones distintas (caja, colchón de papel de baño, bulto, paquete, a granel...) pero se venden por pieza. Calcular a mano cuánto cuesta cada pieza y cuánto cobrar para ganar lo que uno quiere es tardado y propenso a errores.

Este costeador lo hace automáticamente y guarda el historial de proveedores para que sea fácil comparar precios.

---

##  Funcionalidades

- **Agregar productos** con nombre, tipo de presentación, cantidad de piezas, costo, recargo sobre el costo y proveedor.
- **Cálculo automático** del costo por pieza, el precio de venta, la ganancia por pieza y el **margen de utilidad**.
- **Tabla de productos** visible en pantalla, con descarga en **PDF**.
- **Buscador**:
  - Si el producto existe, lo muestra (con todos sus proveedores) y permite modificarlo.
  - Si no existe, ofrece crearlo.
- **Comparación de proveedores**: se resalta el proveedor con menor costo por pieza.
- **Modificar y eliminar** productos (CRUD completo).
- **Manejo de errores**: validación de formularios, estados de carga y mensajes claros ante errores 404, 500 o fallos de red.
- **Diseño responsive** para escritorio y móvil.

---

##  Cómo se calcula

```
costo por pieza  = costo de compra ÷ piezas
precio de venta    = costo por pieza × (1 + recargo / 100)
ganancia por pieza = precio de venta − costo por pieza
margen de utilidad = ganancia por pieza ÷ precio de venta × 100
```

> **Recargo vs. margen de utilidad:** el *recargo* es el porcentaje que se le suma al **costo** (lo que el usuario escribe). El *margen de utilidad* es la parte del **precio de venta** que es ganancia. Con el mismo precio, el margen siempre sale menor que el recargo.

**Ejemplo:** una caja de 12 piezas a $240 con 30 % de recargo.

| Concepto | Resultado |
|---|---|
| Costo por pieza | $20.00 |
| Precio de venta | $26.00 |
| Ganancia por pieza | $6.00 |
| Margen de utilidad | 23.08 % |

---

##  Tipos de presentación

| Tipo | Significado de "cantidad" |
|---|---|
| A granel | Kilogramos |
| Pieza | Piezas sueltas compradas |
| Caja | Piezas por caja |
| Colchón | Rollos por colchón (papel de baño) |
| Paquete | Piezas por paquete |
| Bulto / costal | Piezas o kilos por bulto |
| Charola | Piezas por charola |
| Docena | 12 piezas |
| Bolsa | Piezas por bolsa |
| Six-pack | 6 piezas |

---

##  Tecnologías

| Parte | Tecnología |
|---|---|
| Frontend | React + Vite |
| Backend | Node.js (módulo `http` nativo, sin frameworks) |
| Almacenamiento | Archivo JSON (`fs` de Node) |
| PDF | jsPDF + jspdf-autotable |
| Estilos | CSS |

---

##  Temas de clase aplicados

| Tema | Dónde se usa |
|---|---|
| **Arrow Functions** | Componentes, manejadores de formularios, funciones de cálculo y rutas del servidor |
| **Array.map** | Renderizado de las filas de la tabla y cálculo del precio de venta de cada producto |
| **Deconstrucción** | Props de los componentes, estado de React y datos recibidos en el cuerpo de las peticiones |
| **Operador Spread** | Actualización inmutable del estado y modificación de productos (`{ ...producto, ...cambios }`) |

---

##  Estructura del proyecto

```
Costeador/
├── server/
│   ├── index.js            # Servidor HTTP (rutas y manejo de errores)
│   └── productos.json      # Datos guardados
├── src/
│   ├── components/
│   │   ├── AgregarProducto.jsx
│   │   ├── TablaProductos.jsx
│   │   └── Buscador.jsx
│   ├── utils/
│   │   └── calculos.js     # Fórmulas de costeo
│   ├── api.js              # Funciones para comunicarse con el servidor
│   ├── App.jsx             # Pestañas y estado principal
│   ├── main.jsx
│   └── index.css
├── index.html
├── vite.config.js          # Incluye el proxy hacia /api
├── package.json
└── README.md
```

---

##  API del servidor

Base: `http://localhost:3000/api`

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/productos` | Lista todos los productos |
| GET | `/productos/buscar?nombre=` | Busca productos por nombre |
| POST | `/productos` | Crea un producto |
| PUT | `/productos/:id` | Modifica un producto |
| DELETE | `/productos/:id` | Elimina un producto |

**Modelo de producto**

```json
{
  "id": 1,
  "nombre": "Aceite vegetal 1L",
  "tipo": "caja",
  "piezas": 12,
  "costo": 240,
  "recargo": 30,
  "proveedor": "Bodega Central"
}
```

**Códigos de respuesta**

| Código | Cuándo |
|---|---|
| 200 / 201 | Operación correcta |
| 400 | Datos inválidos o incompletos |
| 404 | Producto o ruta no encontrada |
| 500 | Error interno del servidor |

---

##  Instalación y uso

**Requisitos:** Node.js 18 o superior.

```bash
# 1. Clonar el repositorio
git clone <URL-DEL-REPOSITORIO>
cd Costeador

# 2. Instalar dependencias
npm install

# 3. Iniciar el proyecto (frontend + servidor)
npm run dev
```

Después abre en el navegador: **http://localhost:5173**

El frontend corre en el puerto `5173` (Vite) y el servidor en el `3000`. Vite redirige automáticamente las peticiones que empiezan con `/api` hacia el servidor.

---

##  Cómo usar la aplicación

1. **Pestaña Agregar:** llena el formulario y guarda el producto.
2. **Pestaña Tabla:** consulta todos los productos con sus precios calculados y descarga el PDF si lo necesitas.
3. **Pestaña Buscador:** escribe el nombre de un producto para ver sus proveedores, modificarlo o crearlo si no existe.

---

##  Posibles mejoras futuras

- Redondeo del precio de venta a $0.50 o $1.00.
- Historial de cambios de precio por proveedor.
- Exportar la tabla a Excel.
- Categorías de productos y filtros.

---

##  Imagenes de prueba
<img width="1346" height="876" alt="image" src="https://github.com/user-attachments/assets/c52f1d1f-eefa-4524-bee3-b780c3b6ce39" />
<img width="1336" height="852" alt="image" src="https://github.com/user-attachments/assets/cf631b7f-2aa6-4491-8976-af8a38a7c70e" />
<img width="1382" height="857" alt="image" src="https://github.com/user-attachments/assets/19004954-ff5a-4a22-8c67-944d77ae4d3a" />


##  Autor

**Diego** — Desarrollo Web Avanzado
