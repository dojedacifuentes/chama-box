# Chama Box · Performance OS

> Sistema personal para Brayan Morales. Personal trainer · box · Yamaha R3.
> Web app PWA · vanilla JS · sin backend · sin frameworks · sin npm.

---

## Qué incluye

- **Hoy (Dashboard)**: resumen del día, energía/sueño/agua, clientes agendados, pagos del mes, monitor de sistemas (clientes, pagos, disciplina, R3).
- **Clientes**: CRUD completo. Nombre, objetivo, nivel, frecuencia, lesiones, cuota, estado, horarios (día + hora), notas. Filtros + buscador.
- **Rutinas**: programación por cliente. Días → ejercicios (series, reps, carga, RPE, descanso, observaciones). Editor anidado.
- **Pagos**: resumen del mes (esperado / recibido / pendiente), CRUD de pagos con estado (al día / pendiente / atrasado), filtros.
- **Box Mode**: agenda táctica del día seleccionado — quién viene, hora, objetivo, estado de pago, rutina vinculada, restricciones.
- **R3 (Yamaha)**: bitácora (combustible, KM, aceite, neumáticos, cadena, frenos, papeles), upgrades (planeado/comprado/instalado), rutas. Dashboard con dials.
- **Nutrición**: comidas + proteína estimada, vasos de agua, suplementos del día (Creatina, Magnesio, Omega 3, Multi, Whey).
- **Disciplina**: checklist diario editable + racha, mejor racha, conteo semanal.
- **Configuración**: identidad, cuota default, día de cobro, modelo/patente moto, lista personalizada de hábitos.

---

## Estructura

```
chama-box/
├── index.html
├── style.css
├── app.js
├── manifest.json
├── service-worker.js
├── icon.svg
├── icon-maskable.svg
├── icon-192.png
├── icon-512.png
└── README.md
```

Todas las rutas son relativas (`./`). Funciona abriendo `index.html` o desplegado.

---

## Uso local

```bash
# Python 3 (necesario para que el service worker se registre)
python3 -m http.server 8000
# luego http://localhost:8000
```

Abrir `index.html` directo (file://) también funciona, pero sin SW / offline.

---

## Subir a GitHub

```bash
cd chama-box
git init
git add .
git commit -m "Chama Box · v1"
git branch -M main
git remote add origin https://github.com/<tu-usuario>/chama-box.git
git push -u origin main
```

Sin terminal: en GitHub creá repo `chama-box`, "Upload files", arrastrá toda la carpeta, commit.

---

## Desplegar en Vercel

1. [vercel.com](https://vercel.com) → login con GitHub.
2. **Import Git Repository** → seleccioná `chama-box`.
3. **Framework Preset**: `Other`.
4. **Build Command**: vacío.
5. **Output Directory**: vacío.
6. **Deploy**.

URL: `https://chama-box-xxx.vercel.app`. Abrir desde el celular → instalar como app.

---

## Instalar como PWA

- **Android (Chrome)**: menú → "Instalar app".
- **iOS (Safari)**: compartir → "Añadir a pantalla de inicio".
- **Desktop (Chrome/Edge)**: ícono de instalación en barra de URL.

Funciona offline tras la primera carga gracias al service worker.

---

## Persistencia

Todo en `localStorage` bajo `chamaBox:v1`. Cero backend.

Reset total: Configuración → "Resetear datos" (doble confirmación).

---

## Accesibilidad

- Botones grandes (mínimo 44px).
- Contraste alto en modo oscuro.
- Tipografía clara (Saira / Saira Condensed).
- Flujos de máximo 3 pasos en formularios principales.
- Presets en metadatos (energía 1–5, suplementos toggleables).
- Etiquetas claras en mayúsculas espaciadas para escaneo rápido.
- Soporte teclado (Esc cierra modales/drawer).
- Respeta `prefers-reduced-motion`.

---

## Stack

HTML + CSS + vanilla JS. Cero npm. Cero build. Una sola dependencia externa: Google Fonts (Saira / Saira Condensed / JetBrains Mono), cacheada por SW.

---

## Roadmap (no incluido en v1)

- Exportar / importar JSON
- Sync multi-dispositivo (Supabase)
- Notificaciones push (clase próxima, pago vencido)
- Historial de progresión por ejercicio (con gráfico)
- Tracker de PRs (1RM, repeticiones máximas)
- Galería de fotos de progreso por cliente
- Modo "sesión activa" con cronómetro y registro en vivo

---

**Chama Box · v1.0 · El cuerpo no negocia.**
