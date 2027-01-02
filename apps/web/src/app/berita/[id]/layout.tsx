import type { Metadata } from "next";

const SITE_URL = "https://asnawiyyah.or.id";
const DEFAULT_BANNER = `${SITE_URL}/assets/img/og-banner.jpg`;

interface BeritaMetaRow {
  id?: string | number;
  judul?: string;
  title?: string;
  ringkasan?: string;
  isi?: string;
  konten?: string;
  gambar_url?: string;
  foto_url?: string;
  gambar?: string;
  image?: string;
  thumbnail?: string;
}

function stripHtml(html?: string): string {
  if (!html) return "";
  return String(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function resolveImageUrl(item: BeritaMetaRow | null): string {
  if (!item) return DEFAULT_BANNER;

  let raw = (
    item.gambar_url ||
    item.foto_url ||
    item.gambar ||
    item.image ||
    item.thumbnail ||
    ""
  ).trim();

  if (raw.startsWith("data:")) {
    raw = "";
  }

  if (
    (!raw || raw.includes("photo-1584286595398-a59f21d313f5")) &&
    item.isi
  ) {
    const match = String(item.isi).match(/<img[^>]+src=["']([^"']+)["']/i);
    if (match?.[1]) {
      const foundSrc = match[1].trim();
      if (
        !foundSrc.startsWith("data:") &&
        !foundSrc.includes("photo-1584286595398-a59f21d313f5")
      ) {
        raw = foundSrc;
      }
    }
  }

  if (
    !raw ||
    raw.startsWith("data:") ||
    raw.includes("photo-1584286595398-a59f21d313f5")
  ) {
    return DEFAULT_BANNER;
  }

  const isGoogleDomain =
    raw.includes("googleusercontent.com") ||
    raw.includes("drive.google.com") ||
    raw.includes("docs.google.com");
  if (isGoogleDomain) {
    const driveMatch = raw.match(/(?:id=|d\/|open\?id=)([a-zA-Z0-9_-]{25,})/);
    if (driveMatch?.[1]) {
      return `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
    }
  }

  if (raw.startsWith("/")) {
    return `${SITE_URL}${raw}`;
  }
  if (!raw.startsWith("http://") && !raw.startsWith("https://")) {
    return `${SITE_URL}/${raw}`;
  }

  return raw;
}

async function fetchBeritaMeta(slugOrId: string): Promise<BeritaMetaRow | null> {
  const sbUrl =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const sbKey =
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!sbUrl || !sbKey || !slugOrId) return null;

  const encoded = encodeURIComponent(slugOrId.trim());
  const headers = { apikey: sbKey, Authorization: `Bearer ${sbKey}` };

  try {
    let res = await fetch(`${sbUrl}/rest/v1/berita?slug=eq.${encoded}&limit=1`, {
      headers,
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 300 },
    });
    let rows = res.ok ? ((await res.json()) as unknown) : [];

    if (!Array.isArray(rows) || rows.length === 0) {
      res = await fetch(`${sbUrl}/rest/v1/berita?id=eq.${encoded}&limit=1`, {
        headers,
        signal: AbortSignal.timeout(2500),
        next: { revalidate: 300 },
      });
      rows = res.ok ? ((await res.json()) as unknown) : [];
    }

    if (Array.isArray(rows) && rows.length > 0) {
      return rows[0] as BeritaMetaRow;
    }
  } catch (err) {
    console.warn(
      "Failed to fetch berita metadata:",
      err instanceof Error ? err.message : err
    );
  }

  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const item = await fetchBeritaMeta(id);

  if (!item) {
    return {
      title: "Berita Pesantren | PPTQ Asnawiyyah",
      description:
        "Informasi dan liputan kegiatan terbaru dari PPTQ Asnawiyyah Pilangwetan, Demak.",
      openGraph: {
        title: "Berita Pesantren | PPTQ Asnawiyyah",
        description:
          "Informasi dan liputan kegiatan terbaru dari PPTQ Asnawiyyah Pilangwetan, Demak.",
        images: [{ url: DEFAULT_BANNER }],
        type: "article",
      },
    };
  }

  const title = item.judul || item.title || "Berita Pesantren";
  const rawDesc =
    item.ringkasan || stripHtml(item.isi || item.konten) || "";
  const description =
    rawDesc.length > 160 ? `${rawDesc.slice(0, 157)}...` : rawDesc;
  const imageUrl = resolveImageUrl(item);
  const url = `${SITE_URL}/berita/${encodeURIComponent(id)}`;

  return {
    title: `${title} | PPTQ Asnawiyyah`,
    description,
    openGraph: {
      title,
      description,
      url,
      siteName: "PPTQ Asnawiyyah",
      images: [{ url: imageUrl }],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default function BeritaDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
