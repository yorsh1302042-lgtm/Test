# Portafolio - Jorge Alberto Valenzuela Castañón

Pequeño sitio estático (portfolio) con soporte i18n mediante JSON y CVs en `public/`.

Estructura importante
- `mpjv.html` — página principal.
- `style.css` — estilos (no requiere Tailwind build; ya convertido a CSS puro).
- `scrpts.js` — lógica: inicializa íconos, carga `i18n/*.json` y `data/cv-*.json`, rellena DOM y gestiona selección de idioma.
- `i18n/` — archivos de traducción por idioma (ej. `es.json`, `en.json`).
- `data/` — archivos de CV en JSON (`cv-es.json`, `cv-en.json`).
- `public/` — imágenes y PDFs del CV. El script busca varios patrones de nombre para el PDF (p.ej. `Curriculum Vitae (Español).pdf`).

Cómo probar localmente
1. Abrir un servidor estático en la carpeta del proyecto (necesario para que `fetch()` cargue los JSON):

PowerShell (con Python instalado):
```powershell
python -m http.server 5500
```
O usando Node (si tienes http-server):
```powershell
npx http-server -p 5500
```

2. Abrir en el navegador: http://localhost:5500/mpjv.html

Notas sobre i18n y CVs
- Los textos de la UI y arrays (proyectos, skills, typewriter) vienen de `i18n/<lang>.json`.
- El contenido del CV (nombre, título, resumen, contacto, lista de skills opcional) viene de `data/cv-<lang>.json`.
- Para actualizar la web desde tu CV: edita `data/cv-es.json` y `data/cv-en.json`. Si quieres que copie datos desde el PDF automáticamente, sube el PDF o pega el texto y puedo convertirlo a JSON.

Subir a GitHub
- Ya se añadió `origin` y se empujó la rama `main`. Si necesitas volver a hacerlo:
```powershell
git add .
git commit -m "Actualiza: ..."
git push -u origin main
```

Problemas comunes
- Si los iconos no aparecen: asegura que `scrpts.js` se cargue después de `lucide.js` (ya está configurado) y que la página se sirva por HTTP.
- Si no aparecen traducciones/JSON: abre la consola del navegador y revisa errores de `fetch` (posible bloqueo por file:// o ruta incorrecta).

Contacto
- Email: jorge130204@gmail.com

---
Si quieres, puedo:
- Rellenar `data/cv-*.json` con el contenido del PDF si subes o pegas el CV.
- Renombrar/duplicar los PDFs en `public/` para nombres sin espacios (ej. `CurriculumVitae-es.pdf`).
- Añadir un script npm para levantar el servidor.
 