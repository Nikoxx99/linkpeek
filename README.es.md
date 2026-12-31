[![LinkPeek](public/og-es.jpg)](https://linkpeek.nicodelatam.com/es)

# LinkPeek

Mira cómo se ve cualquier URL al compartirla en WhatsApp, iMessage, X, LinkedIn, Facebook, Slack, Discord y Telegram, descubre qué falla en sus metaetiquetas y copia las corregidas.

**[linkpeek.nicodelatam.com/es](https://linkpeek.nicodelatam.com/es)** · [English](README.md)

- **Vistas previas** en claro y oscuro, con las reglas de cada app sobre tamaño, peso y tipo de tarjeta.
- **Diagnóstico** de Open Graph, Twitter Card, título, descripción, imagen (tamaño real, peso, proporción y formato), dirección canónica y favicon.
- **Etiquetas corregidas** en HTML o como metadata de Next.js. Cambia el texto o prueba una imagen de tu computador y las vistas previas se actualizan.
- **Pegar HTML** para revisar una página que todavía no está publicada.

## Correrlo

Necesita Node 26 y pnpm.

```sh
pnpm install
pnpm dev
```

O con Docker:

```sh
docker build -t linkpeek .
docker run -p 3000:3000 linkpeek
```

No usa base de datos, cuentas ni variables de entorno. La API, los límites y la seguridad están explicados en el [README en inglés](README.md).

## Licencia

[MIT](LICENSE). Los componentes de interfaz vienen de GENESIS, basado en shadcn/ui ([avisos](GENESIS_THIRD_PARTY_NOTICES.md)); las tipografías de `src/fonts` tienen licencia OFL. Hecho por [Ni.CO](https://nicodelatam.com). Proyectos a medida: hola@nicodelatam.com
