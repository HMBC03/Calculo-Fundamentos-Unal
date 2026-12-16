# Matemáticas UNAL · Cálculo Diferencial y Fundamentos

Sitio estático de apoyo para los cursos **Cálculo Diferencial** y **Fundamentos de Matemáticas** de la Universidad Nacional de Colombia. Reúne el plan de estudios, la ruta semanal 2027-1, el avance personal, los materiales descargables y la bibliografía de cada curso.

No usa frameworks, dependencias externas ni paso de compilación: es HTML, CSS y JavaScript que se publica tal cual en GitHub Pages.

## Páginas

| Página | Contenido |
| --- | --- |
| `index.html` | Presentación, tarjetas de los cursos, ruta de estudio y enlaces oficiales. |
| `calculo.html` | Índice de Cálculo Diferencial: 5 unidades, 35 temas, ruta de 22 semanas, 9 materiales y bibliografía. |
| `fundamentos.html` | Índice de Fundamentos: 4 unidades, 31 temas, ruta de 22 semanas, 12 materiales (8 PDF, incluidos libro base, notas de clase y 6 parciales) y bibliografía. |
| `404.html` | Página de error con navegación de regreso a los cursos. |

## Estructura

```text
Calculo-Fundamentos-Unal/
├── index.html
├── calculo.html
├── fundamentos.html
├── 404.html
├── .nojekyll
├── css/
│   └── styles.css
├── js/
│   ├── data.js      # datos de ambos cursos (generado)
│   └── app.js       # render, filtros, progreso, pestañas y tema
└── assets/
    ├── favicon.svg
    ├── ilustraciones/
    ├── icons/
    └── materiales/
        ├── calculo/            # programa y talleres
        └── fundamentos/        # libro base, notas de clase y parciales/
```

## Ver el sitio localmente

El sitio funciona abriendo `index.html`, pero conviene servirlo por HTTP para que las rutas y las descargas se comporten igual que en producción:

```powershell
cd "Indice de contenidos web\Calculo-Fundamentos-Unal"
python -m http.server 8000
```

Luego abre <http://localhost:8000/>.

## Funcionalidad

- **Plan de estudios** por unidades y temas, con referencia bibliográfica, semana sugerida y notas.
- **Ruta semanal** de 22 semanas con el tema paralelo del otro curso y filtros por etapa (arranque, semestre, exámenes).
- **Avance personal**: cada tema se marca como `Pendiente`, `En proceso` o `Dominado`. Se guarda en `localStorage` con la clave `unal-progress-v1:<curso>`; no se envía a ningún servidor. El botón «Restablecer avance» borra solo el progreso del curso abierto.
- **Buscador y filtros** de temas por texto o estado.
- **Materiales** descargables y bibliografía con enlaces legales cuando existen.
- **Tema claro/oscuro** persistente (`unal-theme`) y diseño responsive.
- **Pestañas de curso por vistas**: solo se muestra una sección a la vez (plan, ruta, materiales o bibliografía), con enlaces directos por hash, historial del navegador y transición entre páginas.

## Datos

`js/data.js` es un archivo generado. Consolida:

- el libro de planificación `Plan de vacaciones Cálculo y Fundamentos.xlsx` (hojas de plan y cruce 2027-1);
- los índices oficiales de la FCEN para [Cálculo](https://fcen.unal.edu.co/index.php?id=444) y [Fundamentos](https://fcen.unal.edu.co/index.php?id=415);
- los sitios de curso en Google Sites de [Cálculo](https://sites.google.com/unal.edu.co/curso-calculo-diferencial/p%C3%A1gina-principal) y [Fundamentos](https://sites.google.com/unal.edu.co/fundamentos-de-matematicas/p%C3%A1gina-principal);
- los documentos de `assets/materiales/`.

Para actualizar contenidos, edita `js/data.js` respetando la estructura existente (`courses`, `units`, `topics`, `materials`, `bibliography`, `route`) o vuelve a generarlo desde las fuentes. El generador no se publica porque depende de rutas y archivos locales del equipo; los datos ya están consolidados en el repositorio.

## Materiales y derechos de autor

- Se publican documentos oficiales del curso, talleres y parciales de años anteriores como material de apoyo académico.
- Las notas de clase de Gonzalo Medina se publican como material de apoyo del curso. Los libros protegidos por derechos de autor (Stewart, Apostol, Bloch, Pinter, Muñoz, Epp, entre otros) **no se alojan** en el sitio: solo se referencian en la bibliografía con enlaces a editoriales o sitios legales.
- El libro *Matemáticas discretas con aplicaciones* de S. Epp, presente en la carpeta local `Material de apoyo`, no se distribuye aquí por derechos de autor.
- Si eres titular de derechos sobre algún documento publicado y consideras que no debe estar disponible, abre un issue en el repositorio para retirarlo.

## Publicación en GitHub Pages

El repositorio de destino es <https://github.com/HMBC03/Calculo-Fundamentos-Unal>.

1. En GitHub, entra a **Settings → Pages**.
2. En **Build and deployment**, elige **Deploy from a branch**.
3. Selecciona la rama `main` y la carpeta `/ (root)`.
4. Guarda. El sitio queda en <https://hmbc03.github.io/Calculo-Fundamentos-Unal/>.

El archivo `.nojekyll` evita que GitHub Pages procese el sitio con Jekyll y garantiza que las carpetas de assets se sirvan sin alteraciones.

Para publicar cambios:

```powershell
git add .
git commit -m "Actualiza contenidos del sitio"
git push origin main
```

GitHub Pages vuelve a desplegar automáticamente en uno o dos minutos.

## Créditos

- Contenido y coordinación del sitio: Héctor Manuel Beltrán Cifuentes.
- Ilustraciones SVG y composición visual: material propio del proyecto.
- Tipografías: pilas del sistema, sin fuentes externas.
- Índices y programas: Facultad de Ciencias de la Universidad Nacional de Colombia y sitios oficiales de cada curso.

Este es un sitio de apoyo no oficial; no reemplaza las comunicaciones de la Universidad ni los programas entregados por los docentes.
