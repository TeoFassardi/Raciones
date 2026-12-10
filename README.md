# Raciones

Raciones ayuda a los comedores a publicar pedidos de alimentos y a recibir aportes parciales de varios comercios. Supabase Database guarda los pedidos y los aportes. Supabase Realtime actualiza el progreso del comedor cuando se confirma o recibe un aporte.

[Probar Raciones en un solo dispositivo](https://raciones.vercel.app/)

## Preparar y ejecutar la app

1. En el proyecto de Supabase, habilitá el inicio de sesión anónimo en **Authentication → Sign In / Providers**. Ejecutá el SQL de [la migración inicial](supabase/migrations/20261210000000_raciones.sql) una sola vez en el SQL Editor.
2. Copiá `.env.example` como `.env.local`. Completá la URL y la clave publicable de Supabase.
3. Con Node.js 22, ejecutá `npm ci` y `npm run dev`. Abrí `http://localhost:3000`.
4. Para publicar, importá el repositorio de GitHub en Vercel y configurá la URL y la clave publicable de Supabase antes de desplegar.

Las sesiones del comedor y los comercios son independientes y se conservan en sus respectivos perfiles de navegador.

## Ensayar la demo

El [recorrido animado](https://raciones.vercel.app/#como-funciona) explica los pasos antes de iniciar la prueba.

1. Abrí la app y elegí **Probar la demo**. Se publica un pedido nuevo de 10 kg de arroz para mañana.
2. Elegí **Confirmar 6 kg** para el primer aporte. El pedido pasa a **Faltan 4 kg**.
3. Elegí **Confirmar 4 kg**. El pedido queda cubierto sin recargar. Elegí **Marcar 6 kg como recibidos** para terminar el recorrido.

Cada persona crea su propio pedido de prueba. Los comercios usan sesiones independientes dentro del navegador y guardan aportes reales en Supabase. Los lugares y horarios de retiro aparecen en **Detalle de aportes**. Para probar entre dispositivos, publicá un pedido desde el formulario del inicio y compartilo con **Copiar enlace**. Para repetir la demo, volvé al inicio y creá otro pedido de prueba.

Cada navegador nuevo puede abrir hasta tres sesiones anónimas para la demo. Si los votantes usan el mismo Wi‑Fi, revisá el límite de altas anónimas por IP en el proyecto de Supabase y probá el acceso desde la red del evento. [Límites de Supabase Auth](https://supabase.com/docs/guides/auth/rate-limits)

Ejecutá `npm test` para comprobar cantidades, cobertura y recepción. Ejecutá `npm run build` para comprobar la compilación de producción.
