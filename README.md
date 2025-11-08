# Parking Network - Red de Estacionamientos en Tiempo Real

Aplicación web tipo "Red" para gestión y visualización de estacionamientos con actualizaciones en tiempo real mediante Server-Sent Events (SSE).

## Características

- 🗺️ **Mapa Interactivo**: Visualización de estacionamientos en un mapa con marcadores que muestran disponibilidad en tiempo real
- 📍 **Búsqueda por Viewport**: Consulta automática de estacionamientos al mover o hacer zoom en el mapa
- 🔄 **Actualizaciones en Vivo**: Sincronización automática de disponibilidad mediante SSE
- 📊 **Panel de Detalles**: Información completa de cada estacionamiento (horarios, tarifas, disponibilidad)
- ⚙️ **Panel de Administración**: Simulación de cambios de estado de espacios para pruebas
- 🔐 **Autenticación**: Sistema de login para administradores

## Tecnologías

- **Backend**: Node.js, Express, SQLite
- **Frontend**: React, React Leaflet, Axios
- **Real-time**: Server-Sent Events (SSE)
- **Autenticación**: JWT

## Instalación

### Prerrequisitos

- Node.js (v14 o superior)
- npm o yarn

### Pasos

1. Clonar o descargar el proyecto

2. Instalar dependencias:

```bash
npm run install-all
```

3. Configurar variables de entorno (opcional):

```bash
cp .env.example .env
```

Edita `.env` si deseas cambiar la configuración por defecto.

4. Iniciar la aplicación:

```bash
npm run dev
```

Esto iniciará:
- Backend en `http://localhost:3001`
- Frontend en `http://localhost:3000`

## Uso

### Como Usuario

1. Abre `http://localhost:3000` en tu navegador
2. El mapa se centrará en la ubicación por defecto (Buenos Aires)
3. Los marcadores muestran la cantidad de espacios libres
4. Haz clic en un marcador para ver los detalles del estacionamiento
5. Los datos se actualizan automáticamente cuando cambia la disponibilidad

### Como Administrador (Simulación)

1. Haz clic en el botón "⚙️ Admin" en la esquina superior derecha
2. Inicia sesión con:
   - Usuario: `admin`
   - Contraseña: `admin123`
3. Expande un estacionamiento para ver sus espacios individuales
4. Cambia el estado de los espacios (Libre/Reservado/Ocupado)
5. Los cambios se reflejarán inmediatamente en el mapa para todos los usuarios

## API Endpoints

### Públicos

- `GET /api/parking-lots?bbox=minLat,minLng,maxLat,maxLng` - Obtener estacionamientos por bounding box
- `GET /api/parking-lots/:id` - Obtener detalles de un estacionamiento
- `GET /api/stream/availability` - Stream SSE de actualizaciones de disponibilidad

### Protegidos (requieren autenticación)

- `POST /api/auth/login` - Iniciar sesión como administrador
- `GET /api/admin/parking-lots` - Listar todos los estacionamientos con espacios
- `POST /api/admin/spaces/:id/status` - Cambiar estado de un espacio

## Estructura del Proyecto

```
.
├── server/
│   ├── index.js              # Servidor Express principal
│   ├── database.js           # Configuración y consultas SQLite
│   ├── routes/
│   │   ├── parking.js        # Rutas de estacionamientos
│   │   ├── admin.js          # Rutas de administración
│   │   ├── auth.js           # Rutas de autenticación
│   │   └── stream.js         # Ruta SSE
│   └── middleware/
│       └── auth.js           # Middleware de autenticación JWT
├── client/
│   ├── public/
│   ├── src/
│   │   ├── App.js            # Componente principal
│   │   ├── components/
│   │   │   ├── MapView.js    # Componente del mapa
│   │   │   ├── ParkingDetails.js  # Panel de detalles
│   │   │   └── AdminPanel.js # Panel de administración
│   │   └── index.js
│   └── package.json
└── package.json
```

## Base de Datos

La aplicación usa SQLite con las siguientes tablas:

- `parking_lots`: Información de estacionamientos
- `parking_spaces`: Espacios individuales con su estado
- `availability_snapshots`: Historial de cambios de disponibilidad
- `admin_users`: Usuarios administradores

## Notas de Desarrollo

- La base de datos se inicializa automáticamente con datos de ejemplo
- El usuario admin por defecto tiene la contraseña `admin123` (hash bcrypt)
- Los marcadores del mapa cambian de color según la disponibilidad:
  - Verde: >50% libre
  - Amarillo: 20-50% libre
  - Rojo: <20% libre
- Las actualizaciones SSE se emiten cuando cambia el estado de cualquier espacio

## Licencia

MIT
