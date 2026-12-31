import type { Dictionary } from "./en";

const reasons: Record<string, string> = {
  dns: "su dominio no resuelve",
  timeout: "tarda demasiado en responder",
  tls: "su certificado no es válido",
  blocked: "apunta a una dirección privada",
  redirects: "redirige demasiadas veces",
};

export const es: Dictionary = {
  meta: {
    title: "LinkPeek: mira cómo se ve tu enlace al compartirlo",
    description:
      "Revisa cualquier página como aparece en WhatsApp, X, LinkedIn, Slack y más, y copia las etiquetas corregidas.",
    imageAlt: "LinkPeek: mira tu enlace como lo verán los demás",
  },
  nav: { language: "Idioma", home: "LinkPeek, inicio" },
  hero: {
    before: "Mira ",
    link: "tu enlace",
    after: " como lo verán los demás",
    lead: "Su vista previa en ocho apps, qué le falla y las etiquetas que lo corrigen.",
  },
  form: {
    url: "Dirección de la página",
    placeholder: "tusitio.com/pagina",
    html: "HTML de la página",
    htmlPlaceholder: '<head>\n  <title>…</title>\n  <meta property="og:image" content="…">\n</head>',
    submit: "Ver",
    loading: "Leyendo la página",
    useHtml: "Pegar HTML",
    useUrl: "Usar una dirección",
    network: "No pudimos llegar al servidor. Revisa tu conexión.",
  },
  summary: {
    error: ["error", "errores"],
    warn: ["advertencia", "advertencias"],
    clean: "Listo para compartir",
    recheck: "Revisar de nuevo",
  },
  view: {
    label: "Versión que se muestra",
    now: "Ahora",
    corrected: "Corregido",
    theme: "Tema de las apps",
    light: "Claro",
    dark: "Oscuro",
  },
  errors: {
    invalid_url: () => "Esa dirección no es válida. Prueba con algo como ejemplo.com/pagina.",
    blocked: () =>
      "Esa dirección es privada o usa un puerto poco común. Si la página es local, pega su HTML.",
    dns: () => "Ese dominio no existe o todavía no tiene DNS.",
    timeout: () => "La página tardó más de 10 segundos en responder.",
    tls: () => "El certificado HTTPS del sitio no es válido, así que las apps tampoco pueden leerlo.",
    connection: () => "No pudimos conectarnos a ese sitio.",
    redirects: () => "La página redirige en círculos.",
    http_status: (status) =>
      status === 401 || status === 403 || status === 429
        ? `El sitio bloquea a los lectores automáticos (${status}). Pega su HTML.`
        : `La página respondió con el error ${status}.`,
    not_html: () => "Esa dirección es un archivo, no una página.",
    rate_limited: (_, seconds = 60) => `Demasiadas revisiones seguidas. Intenta de nuevo en ${seconds} s.`,
    busy: () => "Hay muchas revisiones en curso. Intenta de nuevo en unos segundos.",
    bad_request: () => "Pega una dirección o el HTML de una página.",
  },
  previews: {
    from: "De",
    message: "Mira esto",
    imageAlt: "Imagen de la página",
    notes: {
      noImage: "La página no tiene imagen",
      imageBroken: "La imagen no carga",
      imageFormat: "Esta app no muestra ese formato",
      imageHeavy: "La imagen pesa demasiado para esta app",
      imageSmall: "La imagen es pequeña para la tarjeta grande",
      imageWide: "La imagen es muy ancha para la tarjeta grande",
      cardMissing: "Sale pequeña porque falta twitter:card",
      cardSummary: "Sale pequeña porque twitter:card dice summary",
    },
  },
  diagnosis: {
    title: "Diagnóstico",
    passed: (n) => `${n} en orden`,
    checks: {
      titleMissing: () => ["Sin título", "Las apps muestran solo el dominio. Agrega og:title."],
      titleLong: (p) => ["El título se corta", `Tiene ${p.n} caracteres. Déjalo en menos de ${p.max}.`],
      titleOk: (p) => ["Título", `${p.n} caracteres`],
      descriptionMissing: () => ["Sin descripción", "Agrega og:description con una frase sobre la página."],
      descriptionLong: (p) => [
        "La descripción se corta",
        `Tiene ${p.n} caracteres. Déjala en menos de ${p.max}; WhatsApp muestra unos 80.`,
      ],
      descriptionOk: (p) => ["Descripción", `${p.n} caracteres`],
      ogMissing: (p) => ["Faltan etiquetas Open Graph", `${p.tags}`],
      ogOk: () => ["Open Graph", "Están todas las etiquetas básicas"],
      imageMissing: () => ["Sin imagen", "Agrega og:image con un JPG o PNG de 1200 × 630."],
      imageRelative: (p) => [
        "La dirección de la imagen es relativa",
        `${p.url} necesita la dirección completa, desde https://`,
      ],
      imageHttp: () => ["Imagen sin HTTPS", "Varias apps rechazan imágenes servidas por http://"],
      imageUnreachable: (p) => [
        "La imagen no carga",
        typeof p.reason === "number"
          ? `El servidor responde ${p.reason}.`
          : `No pudimos descargarla: ${reasons[p.reason ?? ""] ?? "falló la conexión"}.`,
      ],
      imageFormat: (p) => [
        "Formato de imagen no compatible",
        p.format === "?"
          ? "La dirección no devuelve una imagen. Usa JPG o PNG."
          : `La mayoría de apps no muestra ${p.format}. Usa JPG o PNG.`,
      ],
      imageTooHeavy: (p) => [
        "La imagen pesa demasiado",
        `Pesa ${p.mb} MB. X y LinkedIn aceptan hasta 5 MB y WhatsApp, 600 KB.`,
      ],
      imageHeavy: (p) => ["Muy pesada para WhatsApp", `Pesa ${p.kb} KB y WhatsApp pide menos de 600 KB.`],
      imageTiny: (p) => [
        "La imagen es demasiado pequeña",
        `Mide ${p.width} × ${p.height}. Facebook necesita al menos 200 × 200.`,
      ],
      imageSmall: (p) => [
        "La imagen se ve borrosa al ampliarla",
        `Mide ${p.width} × ${p.height}. Usa 1200 × 630.`,
      ],
      imageRatio: (p) => [
        "La imagen se recorta",
        `Su proporción es ${p.ratio}:1. Las redes recortan a cerca de 1.91:1.`,
      ],
      imageOk: (p) => ["Imagen", `${p.width} × ${p.height}, ${p.kb} KB`],
      imageSizeMissing: (p) => [
        "Tamaño de imagen sin declarar",
        `Con og:image:width ${p.width} y og:image:height ${p.height}, la imagen sale desde la primera vez que se comparte.`,
      ],
      imageSizeWrong: (p) => [
        "El tamaño declarado no coincide",
        `Las etiquetas dicen ${p.declared} y la imagen mide ${p.width} × ${p.height}.`,
      ],
      imageAltMissing: () => [
        "Imagen sin texto alternativo",
        "Agrega og:image:alt para quienes usan lector de pantalla.",
      ],
      cardMissing: () => [
        "Falta twitter:card",
        "X y Discord muestran una miniatura. Usa summary_large_image.",
      ],
      cardInvalid: (p) => [
        "twitter:card desconocida",
        `«${p.card}» no es un tipo de tarjeta. Usa summary_large_image.`,
      ],
      cardSmall: () => ["Tarjeta pequeña en X y Discord", "Tu imagen alcanza para summary_large_image."],
      cardOk: (p) => ["Tarjeta de X", `${p.card}`],
      canonicalMissing: () => [
        "Sin dirección canónica",
        "La misma página compartida puede contar como enlaces distintos.",
      ],
      canonicalRelative: (p) => [
        "La dirección canónica es relativa",
        `${p.url} necesita la dirección completa.`,
      ],
      canonicalOther: (p) => ["La canónica apunta a otra página", `${p.url}`],
      canonicalOk: () => ["Dirección canónica", "Coincide con la página"],
      iconMissing: () => ["Sin favicon", "Slack e iMessage lo muestran junto a tu nombre."],
      iconUnreachable: (p) => ["El favicon no carga", `${p.url}`],
      iconOk: () => ["Favicon", "Carga bien"],
      langMissing: () => ["Idioma sin declarar", "Agrega el atributo lang en <html>."],
      noindex: () => [
        "Oculta para los buscadores",
        "La página tiene una etiqueta noindex. Quítala antes de publicar.",
      ],
      duplicates: (p) => ["Etiquetas repetidas", `${p.tags}. Las apps leen la primera.`],
      tagsLate: (p) => ["Etiquetas muy abajo", `Terminan en ${p.kb} KB y WhatsApp lee los primeros 300 KB.`],
      redirects: (p) => ["La dirección redirige", `Termina en ${p.url}`],
    },
  },
  tags: {
    title: "Etiquetas corregidas",
    editTitle: "Título",
    editDescription: "Descripción",
    editImage: "Imagen",
    chooseImage: "Probar una imagen",
    removeImage: "Quitar imagen",
    badImage: "Ese archivo no es una imagen JPG, PNG, GIF o WebP.",
    copy: "Copiar",
    copied: "Copiado",
    format: "Formato",
    pending: "Sube tu imagen a esta dirección o cámbiala:",
    fallback: {
      title: "El título de tu página",
      description: "Una frase que diga qué van a encontrar aquí.",
    },
  },
  open: {
    title: "Úsalo, cámbialo y alójalo",
    text: "LinkPeek es código abierto con licencia MIT. Córrelo en tu servidor o llámalo antes de cada publicación.",
    repo: "Ver en GitHub",
  },
  contact: {
    title: "Software a la medida de tu negocio",
    text: "Ni.CO diseña y construye sitios web, apps y agentes de IA.",
    action: "Escríbenos",
    subject: "Proyecto desde LinkPeek",
  },
  footer: {
    built: "Hecho por",
    privacy:
      "Las páginas se leen cuando lo pides y no se guardan. Google Analytics y Pulso cuentan las visitas, no las direcciones que revisas.",
  },
  notFound: { title: "Esta página no existe", action: "Ir a LinkPeek" },
};
