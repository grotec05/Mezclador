# Mezclador de tropas — app .exe (diseño)

## Para qué
El mismo registro de mezclas (A + B → posibles tropas con %), pero como programa de Windows que el usuario puede pasar a otras personas. Cada persona tiene su propio catálogo. Debe guardar imágenes y datos de forma confiable, y la pantalla debe ser más cómoda.

## Metas
- Un solo `.exe` portable: doble clic y abre, sin instalar.
- Datos por persona en `Documentos\Mezclador`: `datos.json` + carpeta `imagenes\` con archivos reales.
- Rediseño: catálogo siempre visible al costado con buscador y botones A/B por tropa; mezcla con dos ranuras grandes, ⇄ invertir y limpiar; resultados en lista con barra de probabilidad y % editable en la fila.
- "¿De dónde sale?": por tropa, las mezclas que pueden darla, con su %; tocar una carga esa pareja.
- Deshacer (botón y Ctrl+Z).
- Exportar / importar el catálogo completo con imágenes en un archivo `.mezclador`. Al importar: combinar (las tropas con el mismo nombre se unen) o reemplazar.
- Imagen de tropa: elegir archivo, arrastrar y soltar, o pegar (Ctrl+V).
- Se mantiene: A + B = B + A, % con coma, aviso si la suma no es 100, borrar tropa la quita de sus mezclas.

## Lo que no entra
- Datos compartidos en vivo entre personas (descartado por el usuario: cada uno su catálogo).
- Botón "Mezclar" al azar, estrellas/rareza, firma digital del .exe, icono propio.
- Cargar las tropas del juego del usuario (se verá aparte, después del .exe).

## Enfoques considerados
1. **Electron, .exe portable** — elegido. Trae su propio navegador: se ve y funciona igual en cualquier Windows. ~80 MB.
2. Tauri / Neutralino: .exe chico, pero depende de WebView2 instalado en cada PC y (Tauri) de compilar Rust aquí; más riesgo de "en mi PC no abre".
3. Seguir con el HTML suelto: los datos viven en el navegador y se pierden al borrarlo; no es un programa para pasar.

## Restricciones
- Funciona sin internet (fuentes incluidas, nada remoto).
- Nunca perder datos: escritura atómica de `datos.json`; un `datos.json` dañado se renombra, no se pisa; reemplazar al importar guarda copia en `copias\`.
- Una sola ventana a la vez (dos ventanas pisarían el archivo).
- Windows mostrará "Windows protegió su PC" por no estar firmado (aceptado).

## Decide quien lo construye
Detalles visuales dentro de la estética oscura actual (bordó y dorado), tamaños, textos de ayuda.
