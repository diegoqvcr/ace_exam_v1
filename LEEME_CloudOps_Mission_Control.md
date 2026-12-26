# CloudOps Mission Control – Google Cloud ACE Exam Simulator

## Cómo ejecutarla localmente
1. Descarga `CloudOps_Mission_Control_ACE.html`.
2. Ábrelo con doble clic en Chrome, Edge o Firefox. No requiere servidor, backend, autenticación ni conexión a Internet.
3. El progreso se guarda en el `localStorage` del navegador. Puedes respaldarlo desde **My Progress → Exportar progreso**.

> Opcional (servidor local): `python -m http.server 8080` en la carpeta del archivo y abre `http://localhost:8080/CloudOps_Mission_Control_ACE.html`.

## Archivos
| Archivo | Contenido |
|---|---|
| `CloudOps_Mission_Control_ACE.html` | Aplicación completa y autocontenida (banco de preguntas embebido como JSON independiente en `<script id="bank-data">`). |
| `ace_question_bank.json` | El mismo banco de preguntas como archivo de datos reutilizable. |

## Estructura del banco (por pregunta)
`id` (ID original), `topic`, `q` (enunciado original en inglés), `opts` (opciones originales y en su orden; `img` si la opción es una imagen), `ans` (respuesta del PDF), `type` (single/multiple), `choose`, `votes` (distribución de votos de la comunidad), `mv` (Most Voted), `img` (diagramas del PDF), `d` (dominio ACE 1–4), `cat` (tema), `ex` (contenido educativo adicional en español: concepto clave, justificación, distractores, tip, remember y nota de desactualización/debate), `issues` (incidencias de extracción).

## Control de calidad realizado
- 336/336 preguntas importadas, cada una con opciones y respuesta correcta (validado automáticamente).
- Selección múltiple: #96, #159, #265, #276, #326, #331.
- Preguntas con imagen o diagrama: #23, #42, #53, #72, #94, #98 (imágenes extraídas del PDF).
- Probados: combinación de rangos sin duplicados (1–20 + 40–65 + 100–120 = 67), validación fuera de rango, puntuación múltiple (todas las correctas y ninguna incorrecta), umbral de aprobación (70% exacto = PASSED), temporizador con envío automático, navegación, reanudación tras recargar y persistencia del historial.

## Incidencias del PDF (no se inventó contenido)
- **#265:** el enunciado dice "Choose two" pero el PDF publica solo **A** como respuesta. Se conserva la respuesta del documento y la app muestra un aviso.
- **#98:** la opción D incluye una sentencia DDL que en el PDF es una imagen. Se muestra como imagen dentro de la opción.
- **#42, #53, #72, #94:** el YAML, el diagrama o la salida de comandos están en imágenes del PDF y se muestran tal cual.
