import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KenoraTech",
    short_name: "KenoraTech",
    start_url: "/",
    display: "browser",
    icons: [192, 512].map(size => ({
      src: `/icon-${size}x${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png"
    }))
  };
}
