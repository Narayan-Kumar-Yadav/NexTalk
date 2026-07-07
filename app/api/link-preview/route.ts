import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const targetUrl = searchParams.get("url");

  if (!targetUrl) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  try {
    let urlString = targetUrl.trim();
    if (!/^https?:\/\//i.test(urlString)) {
      urlString = `https://${urlString}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000); // 4s timeout

    const res = await fetch(urlString, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
      },
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      return NextResponse.json(
        { title: null, description: null, image: null, domain: new URL(urlString).hostname },
        { status: 200 }
      );
    }

    const html = await res.text();

    const ogTitle = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["']/i)?.[1] ||
                    html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:title["']/i)?.[1] ||
                    html.match(/<title>([^<]*)<\/title>/i)?.[1];

    const ogDescription = html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["']/i)?.[1] ||
                          html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:description["']/i)?.[1] ||
                          html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1];

    const ogImage = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["']/i)?.[1] ||
                    html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*property=["']og:image["']/i)?.[1];

    const domain = new URL(urlString).hostname;

    return NextResponse.json(
      {
        title: ogTitle ? ogTitle.trim() : null,
        description: ogDescription ? ogDescription.trim() : null,
        image: ogImage ? ogImage.trim() : null,
        domain,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=7200, s-maxage=7200",
        },
      }
    );
  } catch (err) {
    // Graceful fallback: return just domain if network request fails or times out
    try {
      const domain = new URL(targetUrl.includes("://") ? targetUrl : `https://${targetUrl}`).hostname;
      return NextResponse.json(
        { title: null, description: null, image: null, domain },
        {
          status: 200,
          headers: {
            "Cache-Control": "public, max-age=3600",
          },
        }
      );
    } catch {
      return NextResponse.json({ error: "Invalid URL structure" }, { status: 400 });
    }
  }
}
