# CloudOps Mission Control – Google Cloud ACE Exam Simulator

Simulador de entrenamiento para la certificación **Google Cloud Associate Cloud Engineer (ACE)**: 336 preguntas, Study / Exam / Challenge Mode, explicaciones en español y seguimiento del progreso.

🌐 **Sitio:** https://diegoqvcr.github.io/ace_exam_v1/

## Publicar en GitHub Pages
1. Sube **todo el contenido** de esta carpeta a la raíz del repositorio `ace_exam_v1` (no la carpeta en sí): `index.html`, `.nojekyll`, `README.md`, `data/` y `src/`.
2. En el repositorio: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
3. Espera el ✅ en la pestaña **Actions** (1–2 min) y abre la URL de arriba.

## Usarlo sin Internet
Abre `index.html` con doble clic en Chrome, Edge o Firefox. No requiere servidor, backend ni dependencias externas.

## Estructura
| Ruta | Descripción |
|---|---|
| `index.html` | Aplicación completa y autocontenida (es el archivo que publica GitHub Pages). |
| `.nojekyll` | Indica a GitHub Pages que sirva los archivos tal cual, sin procesarlos con Jekyll. |
| `data/ace_question_bank.json` | Banco de 336 preguntas (texto original en inglés + explicaciones en español). |
| `src/engine.js` | Lógica: selección, rangos, aleatorización y puntuación. |
| `src/app.js` | Datos, persistencia, progreso, logros e interfaz. |
| `src/style.css`, `src/template.html` | Estilos y plantilla HTML. |
| `src/build.py` | Regenera `index.html` tras editar: `cd src && python build.py` |
| `src/test.js` | Pruebas del motor (Node.js): `cd src && node test.js` |

## Progreso
Se guarda en el `localStorage` del navegador, por separado para cada dirección (la URL de GitHub y el archivo local tienen progresos distintos). Para moverlo usa **My Progress → Exportar / Importar progreso**.

## Incidencias del PDF (no se inventó contenido)
- **#265:** el enunciado dice "Choose two", pero el PDF publica solo **A**. Se conserva la respuesta del documento y se muestra un aviso.
- **#98:** la opción D es una sentencia DDL que en el PDF es una imagen; se muestra como imagen.
- **#23, #42, #53, #72, #94:** diagramas, YAML o salida de comandos se muestran como imágenes del PDF.

> Las explicaciones (secciones B–F) son contenido educativo adicional generado, no extraído del PDF.
