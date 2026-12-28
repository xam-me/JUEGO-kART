# Cuatro Mundos - Cómo usarlo

## Probar en tu computadora
1. Descomprime el .zip (clic derecho > Extraer todo).
2. Doble clic en `index.html`. Se abre en Chrome o Edge.

## Controles
Flechas o WASD: manejar · Espacio: derrape (carga turbo) · Shift: turbo · C: cámara
Esc o ☰: pausa y menú · Q: calidad alta/baja · M: silencio · R: reiniciar

## Subir a GitHub
1. Entra a github.com y crea una cuenta.
2. Botón **New** (nuevo repositorio), nombre `cuatro-mundos`, **Public**, **Create repository**.
3. Pulsa **uploading an existing file**.
4. Abre la carpeta del juego, selecciona TODO lo de adentro (index.html y las carpetas) y arrástralo.
5. **Commit changes**.

## Publicar (elige UNA opción)
**GitHub Pages (la más fácil):** en el repositorio, Settings > Pages > Source: "Deploy from a branch" > rama `main`, carpeta `/(root)` > Save.
Espera unos minutos y aparecerá el enlace.

**Render:** New > Static Site > conecta el repositorio. Build Command: vacío. Publish Directory: `.` > Deploy.

## Instalar en el celular
Abre el enlace. Android (Chrome): menú ⋮ > Instalar app / Agregar a pantalla principal.
iPhone (Safari): Compartir > Agregar a inicio. Juega con el celular en horizontal.

## Carpetas
- `index.html`: la página que abre todo
- `codigo/`: mapa, gráficos, autos en 3D, reglas de la carrera y menús (`menu.js`)
- `personajes/autos.js`: AQUÍ cambias colores, tamaño, forma, número, calcomanía y velocidad
- `sonidos/sonidos.js`: música y efectos
- `documentos/`: este archivo y el guion (`guion.js`, puedes editar los textos)
- `libs/`: librería 3D

Si cambias algo y vuelves a subirlo, recarga la página dos veces.
La calcomanía (`imagen`) solo se ve con el juego publicado, no con doble clic.

## De dónde salen las cosas
- Música, efectos, texturas y modelos: generados con código en este proyecto (no se descargó nada).
- Librería 3D: three.js, licencia MIT (ver `libs/LICENCIA-three.txt`).

## Versión 2: modos de juego
Campeonato (3 capítulos), Carrera rápida, Contrarreloj con auto fantasma, Garaje (carrocerías, colores, mejoras) y Opciones.
La partida se guarda en el navegador de cada dispositivo (no se pasa de la computadora al celular).
