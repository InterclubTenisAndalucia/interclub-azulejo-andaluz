# Interclub Tenis Andalucía — Azulejo

Variante visual independiente del sitio principal del Interclub. Esta copia conserva la estructura, los resultados ilustrativos y las reglas de clasificación del prototipo publicado, con una identidad inspirada en la azulejería andaluza.

## Diseño

- Azulejo vectorial propio con estrella de ocho puntas, medallón floral y filigrana fina en verde bosque, salvia y marfil.
- Fotografía de portada creada para Interclub, optimizada para cargar rápido y compuesta para dejar aire al titular.
- Paleta de verde bosque y marfil, con un verde salvia discreto para los detalles.
- Fraunces para titulares y Manrope para lectura y datos. El logo del Interclub aparece en la cabecera.
- Revelados escalonados, estados de competición con movimiento y microinteracciones. Todo respeta `prefers-reduced-motion`.
- Escala fluida con `clamp()`, números tabulares en clasificaciones y diseño adaptable.

## Publicar y conectar Supabase

1. En Supabase → SQL Editor, ejecuta `supabase/migrations/20261207190000_interclub_results.sql`.
2. Copia la **publishable key** (no la contraseña ni la secret/service-role key) de Project Settings → API Keys en `supabase-config.js`.
3. Publica el contenido de esta carpeta en GitHub Pages, manteniendo los nombres de archivos.
4. Crea la cuenta de la organización en Authentication → Users. En Table Editor → `organizers`, añade esa cuenta usando su UUID.
5. Añade los clubes en el panel `admin.html`, crea la temporada y el calendario. Desde «Escudos de clubes», la organización puede subir PNG, JPG o WebP de hasta 2 MB; se guardan en el bucket público `club-crests`, y solo la organización puede cargar o reemplazar imágenes.
6. Para dar acceso a cada equipo, invita desde Authentication → Users al correo personal del capitán. El capitán crea su contraseña desde el enlace del correo. Después, copia el UUID de esa cuenta y crea una fila en Table Editor → `club_members` con `user_id`, `club_id` y `role = captain`. No compartas contraseñas entre clubes ni habilites el registro público. Para cambiarla, cada persona usa «Forgot password» en el inicio de sesión.

La portada pública lee clubes y temporada de Supabase y calcula la clasificación solo con actas validadas. Si las tablas aún no tienen contenido oficial, se mostrarán listas vacías; la maqueta de demostración se conserva como alternativa mientras no haya conexión configurada. La contraseña de la base de datos nunca se pone en archivos web.

La URL del panel es `/admin.html`. El acceso no tiene registro público; las cuentas se crean desde Supabase. Los resultados no aparecen en la página pública hasta que la organización los aprueba.


