# Raciones

Raciones ayuda a los comedores a publicar pedidos de alimentos y a recibir aportes parciales de varios comercios. Supabase Database guarda los pedidos y los aportes. Supabase Realtime actualiza el progreso del comedor cuando se confirma o recibe un aporte.

## Preparar y ejecutar la app

1. En el proyecto de Supabase, habilitá el inicio de sesión anónimo en **Authentication → Sign In / Providers**. Ejecutá el SQL de [la migración inicial](supabase/migrations/20261210000000_raciones.sql) una sola vez en el SQL Editor.
2. Copiá `.env.example` como `.env.local`. Completá la URL y la clave publicable de Supabase. Para usar la IA en local, configurá una clave de AI Gateway o un token OIDC de desarrollo.
3. Con Node.js 22, ejecutá `npm ci` y `npm run dev`. Abrí `http://localhost:3000`.
4. Para publicar, importá el repositorio de GitHub en Vercel y configurá la URL y la clave publicable de Supabase antes de desplegar. El AI SDK usa el token OIDC del proyecto en Vercel si no hay una clave de AI Gateway configurada. [Autenticación de AI Gateway](https://vercel.com/docs/ai-gateway/authentication-and-byok#oidc-tokens)

El formulario manual está disponible si la interpretación falla o falta acceso a AI Gateway. Las sesiones del comedor y los comercios son independientes y se conservan en sus respectivos perfiles de navegador.

## Ensayar la demo

1. Abrí la app y elegí **Probar la demo**. Se publica un pedido nuevo de 10 kg de arroz para mañana.
2. En **Comercio de prueba 1**, podés usar **Completar con IA** sobre el texto de ejemplo. Revisá los **6 kg**, el horario y los datos de retiro ficticios. Confirmá el aporte y verificá que el progreso del pedido muestre **Faltan 4 kg**.
3. En **Comercio de prueba 2**, confirmá **4 kg**. El pedido debe mostrar **Cubierto** sin recargar. Marcá uno de los aportes como recibido y verificá que la cobertura se mantenga.

Cada persona crea su propio pedido de prueba. Los formularios de comercio usan sesiones independientes dentro del navegador y guardan aportes reales en Supabase. Para probar entre dispositivos, usá **Copiar enlace** y abrilo desde otros celulares. Para repetir la demo, volvé al inicio y creá otro pedido de prueba.

Cada navegador nuevo puede abrir hasta tres sesiones anónimas para la demo. Si los votantes usan el mismo Wi‑Fi, revisá el límite de altas anónimas por IP en el proyecto de Supabase y probá el acceso desde la red del evento. [Límites de Supabase Auth](https://supabase.com/docs/guides/auth/rate-limits)

Ejecutá `npm test` para comprobar cantidades, cobertura y recepción. Ejecutá `npm run build` para comprobar la compilación de producción.
