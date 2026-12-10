# Miku Snake

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-663399?style=flat-square&logo=css&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=171717)
![Diseño adaptable](https://img.shields.io/badge/Dise%C3%B1o-adaptable-007B69?style=flat-square)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-publicaci%C3%B3n-222222?style=flat-square&logo=github&logoColor=white)](#publicar-la-demo-en-github-pages)

Una versión web del clásico Snake con temática de Hatsune Miku, creada por **Manuel Valenzuela**. El proyecto nació como un juego en Excel y VBA. La versión web conserva el tablero de 20 × 20, la ilustración, la música y el sonido al comer una manzana.

[Captura en escritorio](.verification/desktop-light.png) · [Captura en móvil](.verification/mobile-dark.png)

## Jugar la demo

[![Jugar demo](https://img.shields.io/badge/JUGAR-DEMO-28a745?style=for-the-badge&logo=githubpages&logoColor=white)](https://yuukis3rl14.github.io/MikuSnake/index.html)

### Abrir con doble clic

Descarga y descomprime el proyecto. Abre la carpeta que contiene `MikuSnake.html` y haz doble clic en `MikuSnake.html` o `index.html`. Ambos abren el mismo juego en el navegador. Mantén junto a los archivos HTML la carpeta `assets/` y los archivos `styles.css` y `game.js`.

### Iniciar un servidor web local

Con Python instalado, abre PowerShell en la carpeta del juego y ejecuta:

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

Abre [la demo local](http://127.0.0.1:8000/) en el navegador. Para detener este servidor, presiona `Ctrl+C` en la misma terminal.

## Controles y opciones

| Acción | Control |
| --- | --- |
| Mover la serpiente | Flechas, `WASD`, botones táctiles o un deslizamiento sobre el tablero |
| Iniciar, pausar o continuar | Botones del juego o `Espacio` |
| Pausar | `Esc` o cambiar de pestaña |
| Reiniciar | Botón **Reiniciar** |

Cada manzana suma un punto y hace crecer a la serpiente. La partida termina al chocar contra una pared o el propio cuerpo.

- Cambia los colores del fondo de la página, el tablero, el cuerpo y la cabeza de la serpiente.
- Activa el modo oscuro o silencia la música y los efectos con los interruptores superiores.
- El navegador guarda el récord y tus preferencias para la dirección desde la que juegas.

## Estructura del proyecto

```text
MikuSnake.html        Juego
index.html            Entrada para el navegador y GitHub Pages
styles.css            Diseño y temas
game.js               Lógica del juego, audio y preferencias
assets/               Icono PNG, música y efecto de sonido
.nojekyll             Publicación estática en GitHub Pages
requirements-dev.txt  Herramientas para inspeccionar el VBA y verificar la web
```

## Entorno de desarrollo

El juego funciona directamente en el navegador. Para recrear el entorno virtual con las herramientas de desarrollo, ejecuta desde PowerShell:

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
```

## Autor

**Manuel Valenzuela**
