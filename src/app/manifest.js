// Web app manifest (Next.js metadata file): served at /manifest.webmanifest,
// and Next.js adds <link rel="manifest"> to every page. It lets browsers
// install Dossier like an app, with its own icon and window.
export default function manifest() {
  return {
    name: "Dossier",
    short_name: "Dossier",
    description: "Get your files ready for any online form. Everything happens in your browser, even offline.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f7f6",
    theme_color: "#0b7a5b",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}