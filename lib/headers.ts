export type Header = { key: string; value: string };

export function bangunCsp(nonce: string | null, isDev: boolean): string {
  const skrip = [
    "'self'",
    nonce ? `'nonce-${nonce}'` : "",
    "'strict-dynamic'",
    isDev ? "'unsafe-eval'" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return [
    "default-src 'self'",
    `script-src ${skrip}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export function headerKeamanan(isProd: boolean): Header[] {
  const headers: Header[] = [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];

  if (isProd) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains",
    });
  }

  return headers;
}

export function cacheAsetGambar(): Header {
  return {
    key: "Cache-Control",
    value: "public, max-age=86400, stale-while-revalidate=604800",
  };
}

function hostLokal(host: string | null | undefined): boolean {
  if (!host) return false;
  const nama = host.startsWith("[")
    ? host.slice(1, host.indexOf("]"))
    : host.split(":")[0];
  return nama === "localhost" || nama === "127.0.0.1" || nama === "::1";
}

export function perluRedirectHttps(input: {
  isProd: boolean;
  protokol: string | null;
  host?: string | null;
}): boolean {
  if (!input.isProd || input.protokol !== "http") return false;
  return !hostLokal(input.host);
}

/** Bangun URL https dari host publik yang sudah lolos validasi sederhana. */
export function buatUrlHttps(
  pathDanQuery: string,
  host: string | null | undefined,
): URL | null {
  if (!host || !/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return null;
  try {
    return new URL(pathDanQuery, `https://${host}`);
  } catch {
    return null;
  }
}
