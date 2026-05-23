# Biblia RV60 – Plugin para OBS Studio
**Desarrollado por a**

---

## Archivos del plugin

```
📁 Tu carpeta del proyecto
├── index.html          ← Panel de control (tú lo usas)
├── display.html        ← Pantalla de presentación (OBS la captura)
├── biblia-obs.css      ← Estilos
├── biblia-obs.js       ← Lógica
└── biblia_rv60.json    ← La Biblia Reina-Valera 1960
```

> ⚠️ **Todos los archivos deben estar en la misma carpeta.**

---

## Instalación y uso

### 1. Servidor local (necesario para que cargue el JSON)
El navegador bloquea la carga de archivos JSON locales por seguridad.
Tienes dos opciones sencillas:

**Opción A – VS Code + Live Server**
1. Abre la carpeta en VS Code.
2. Instala la extensión "Live Server".
3. Haz clic derecho en `index.html` → *Open with Live Server*.

**Opción B – Python (si lo tienes instalado)**
```bash
cd carpeta-del-plugin
python -m http.server 8080
```
Luego abre `http://localhost:8080` en tu navegador.

---

### 2. Configurar OBS Studio

1. En OBS, añade una fuente **"Navegador" (Browser Source)**.
2. Marca la opción **"Archivo local"** o pega la URL:
   `http://localhost:8080/display.html`
3. Resolución recomendada: **1280 × 720** o **1920 × 1080**.
4. Marca **"Fondo transparente"** (o usa Chroma Key si lo necesitas).

---

### 3. Usar el panel de control

1. Abre `http://localhost:8080/index.html` en tu navegador.
2. Selecciona un **libro** de la lista izquierda.
3. Escribe el **capítulo** y el **versículo**.
4. Haz clic en **"Buscar"** para ver la vista previa.
5. Haz clic en **"▶ Enviar a OBS"** — el versículo aparece en OBS al instante.
6. Usa **"✕ Limpiar pantalla"** para ocultar el versículo.
7. El **historial reciente** guarda los últimos 20 versículos enviados.

---

## Funciona 100% sin internet

Una vez descargadas las fuentes de Google Fonts (al primer uso con conexión),
el plugin funciona completamente offline. Si necesitas uso offline desde el inicio,
descarga las fuentes manualmente y ajusta las rutas en `biblia-obs.css`.

---

## Comunicación entre panel y pantalla

El plugin usa `localStorage` del navegador para pasar versículos entre
`index.html` y `display.html`. La pantalla se actualiza automáticamente
cada 500ms sin necesidad de recargar.

---

*Biblia Reina-Valera 1960 · Plugin para OBS Studio · Desarrollado por a*
