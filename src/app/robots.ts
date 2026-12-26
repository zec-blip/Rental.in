import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/denah", "/game", "/makanan"],
      disallow: ["/api/", "/akun", "/booking/", "/_internal_admin"],
    },
  };
}
