# CHANGELOG - CajaFlow 🚀

Todos los cambios notables realizados en este proyecto serán documentados en este archivo.

## [1.2.6] - 2026-03-01
### Añadido
- **Balances basados en Base de Datos:** Los saldos globales y particulares ahora se recalculan exclusivamente usando funciones RPC en Supabase y ya no en local, garantizando exactitud matemática absoluta y evitando sobrescrituras en la interfaz visual.
- **Transmisión de Saldo Tiempo Real:** Refresco inmediato visual del balance en la caja cada vez que existe un borrado o agregado offline y online.

## [1.2.4] - 2026-03-01
### Corregido
- **Pantalla de Carga Offline:** Se solucionó el problema que hacía que la aplicación se quedara "congelada" en la pantalla de Splash cuando no había conexión a internet, debido a comprobaciones de licencia y perfil online. Ahora entra al instante usando la caché.

## [1.2.3] - 2026-02-07
### Añadido
- **Saldo Anterior en Historial:** Ahora se muestra el balance que existía justo antes de cada operación en la lista del historial, facilitando el seguimiento del flujo de caja.

## [1.2.2] - 2026-02-07
### Añadido
- **Notificaciones de Operaciones:** Alertas del sistema cuando se crea, edita o elimina una transacción, mostrando detalles del movimiento en la barra de notificaciones.
- **Corrección de Duplicados:** Se ha resuelto el problema de la doble contabilidad en la interfaz al sincronizar los IDs de las transacciones entre el teléfono y el servidor.
- **Optimización de Tiempo Real:** Uso de referencias y sincronización automática de caché para garantizar la integridad de los datos.

## [1.2.1] - 2026-02-06
### Añadido
- **Notificaciones de Sistema:** Alertas nativas en la barra de notificaciones del teléfono cuando el saldo cae por debajo de los límites configurados.
- **Gestión de Permisos:** Manejo automático de solicitud de permisos de notificación al usuario.

## [1.2.0] - 2026-02-03
### Añadido
- **Persistencia de Licencia Offline:** La validación de licencia ahora se cachea localmente. La aplicación permanece activa aunque no haya conexión a internet tras la activación inicial.
- **Splash Screen Profesional:** Nueva pantalla de bienvenida con branding de "Proenza GO".
- **Reporte de Cierre Optimizado (WhatsApp):** 
  - El balance ahora refleja el **saldo total acumulado** de la cuenta (dinero real restante).
  - Agrupación automática por cuentas (**Efectivo / Digital**) en el detalle del reporte.
  - Formato visual mejorado con emojis y diseño profesional solicitado.
- **APK v1.2:** Nueva compilación estable disponible en la raíz del proyecto.

## [1.1.0] - 2026-01-31
### Añadido
- **Independencia de Red (Local Assets):** Migración total de estilos (Tailwind), fuentes y librerías de iconos a archivos locales.
- **Buscador de Historial:** Barra de búsqueda en la sección de transacciones para filtrar por descripción, nota o monto.
- **Backups Automáticos:** Sistema de respaldo diario que genera archivos JSON en el almacenamiento del dispositivo.
- **Soporte Android:** Configuración completa de Capacitor para generar archivos APK nativos.

## [1.0.1] - 2026-01-25
### Añadido
- **Sincronización en Tiempo Real:** Integración con Supabase para persistencia en la nube.
- **Gestión de Roles:** Implementación de niveles de acceso: ADMIN, MANAGER y VIEWER.
- **Arqueo de Caja:** Función para ajustar el balance del sistema con el conteo físico de dinero.

### Modificado
- **Rediseño de UI:** Nueva disposición de selectores de cuenta y botones de acción rápida para optimizar el uso en vertical (móvil).

## [1.0.0] - Versión Inicial
- Lanzamiento de CajaFlow: Gestión básica de ingresos, gastos y balances multimoneda (CUP/USD).
