import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Verso — Kotipuutarha & Kasvatusteltta",
    short_name: "Verso",
    description:
      "Itse hostattava kotipuutarhan kasvupäiväkirja, lajikekirjasto ja kasvatusteltan anturiseuranta.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f4ee",
    theme_color: "#1f4e3d",
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
