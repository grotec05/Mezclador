# Carga de mezclas desde el juego (Mezclador de Almas)

Pestaña de Chrome con el juego, ventana del Mezclador abierta. Coordenadas en marco 1440x727.
NUNCA tocar: MEZCLAR (730,540), botón −5 gemas (620,475), ni los ELEGIR de "Posibles resultados" (suben probabilidad con cash).

Por pareja (A fija en la ranura izquierda):
1. ELEGIR derecha (947,523), esperar 1 → tocar la tropa B en la lista "Compatibles con A"
   (columnas x 467/567/667/767/867/967, filas y 282/402/522), esperar 2.
2. Zoom nombres ranuras [400,300,1040,330] escala 0.6 para confirmar A y B.
3. PROBABILIDADES (730,468), esperar 1.5, hover (720,620), zoom [415,180,1015,560] escala 1 = página 1.
4. Flecha (1042,360), esperar 1, hover, zoom igual escala 0.3 para ver si hay "2 / 2" (si hay, volver y capturar p2 a escala 1).
5. Cerrar con X (1052,88) DOS veces (la segunda por si la primera no cerró).
Cambiar A: ELEGIR izquierda (503,523); la lista excluye las tropas ya puestas en las ranuras.

Registro: `. ../sync.sh; rec "A" "B" blobP1[+blobP2] "28,48 24,37 0,17x6"` (sufijo del blob = id de 6 letras).
Desconocidas: hover sobre la carta (cx,cy) y zoom [cx-120,cy-115,cx+120,cy-40]; luego
`python -I cartas.py "$G" fill "A" "B" nombre1 nombre2 ...`.

Compatibles: B con ataque >= A/3. Total 284 parejas distintas + 7 iguales (tropas con x2 o más).
Orden del ejército por ataque: Ballestero élfico 3000, Supremo celestial 2960, Necroguerrero alado 2475, Ent 2160,
Draggy dinastía 2145, Esbirro del pantano 1750, Medusa 1705, Aquiles 1550 (x2), Jinete de elefante 1500 (x8), Thor 1500,
Neptuno 1250, Guerrero infernal 1140 (x4), Espadachín guardián 1120, Valquiria 1040, Lancero celestial 988, Tigre élfico 980,
Mago rojo 938, Soldado celestial 875 (x2), Alto elfo 825, Caballero real 810, Príncipe Arturo 720, Mago 700 (x23),
Caballero cangrejo 650, Espadachín real 563 (x39), Princesa guerrera 540, Guerrero atlante 440, Arquero infernal 245,
Arquero poderoso 150 (x6).
Hechas: ver mezclas.tsv (cada A con todas sus B de menor ataque).

## Terminado (2026-12-14)
Captura completa: 266 mezclas en mezclas.tsv. Archivo final: `python -I construir.py GRIDS catalogo-completo.mezclador` (194 tropas, validado con store.readBundle + L.mergeImport).
