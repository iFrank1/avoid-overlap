---
name: deploy-demo
description: >-
  Usa este skill cuando necesites hacer deploy de la app a GitHub Pages o
  Vercel, o cuando el usuario diga "subir demo", "publicar", "deploy" o "ver en
  produccion".
metadata:
  disable-model-invocation: false
---

# deploy-demo

Pasos para construir y publicar "Sin Choques" como sitio estático.

## Pasos

1. **Verificar build local**
   Ejecuta `npm run build`. Si falla, lee el error, corrige con `apply_diff` y repite. No continúes al paso 2 con un build roto.

2. **Confirmar destino con el usuario**
   Pregunta: ¿GitHub Pages o Vercel? Si ya hay configuración existente (`.github/workflows/` o `vercel.json`), léela primero.

3. **GitHub Pages**
   - Asegúrate de que `vite.config.js` tenga `base: '/<nombre-repo>/'`.
   - Ejecuta `npm run build` y luego `npx gh-pages -d dist`.
   - Reporta la URL resultante: `https://<usuario>.github.io/<repo>/`.

4. **Vercel**
   - Verifica que `vercel.json` exista; si no, créalo con `{"outputDirectory":"dist"}`.
   - Ejecuta `npx vercel --prod` y captura la URL de despliegue.
   - Si pide login, indica al usuario que corra el comando manualmente.

5. **Verificar el deploy**
   Abre la URL resultante en el navegador (modo qa-demo) y confirma que la página carga y no hay errores de consola 404.

6. **Reportar**
   Entrega la URL pública y el hash del commit desplegado (`git rev-parse --short HEAD`).
