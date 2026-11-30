/** Small stand-ins for WordPress dashicons. */
const paths: Record<string, string> = {
  dashboard: "M3 11h6V3H3v8zm0 6h6v-4H3v4zm8 0h6V9h-6v8zm0-14v4h6V3h-6z",
  posts: "M14 3l3 3-9 9H5v-3l9-9zM3 17h14v1H3v-1z",
  media: "M3 4h14v12H3V4zm2 2v7l3-3 2 2 3-4 2 3V6H5zm2 1a1 1 0 110 2 1 1 0 010-2z",
  pages: "M5 2h7l4 4v12H5V2zm6 1v4h4M7 9h7v1H7zm0 3h7v1H7zm0 3h5v1H7z",
  products: "M3 5h2l2 8h8l2-6H7M8 16a1 1 0 100 2 1 1 0 000-2zm7 0a1 1 0 100 2 1 1 0 000-2z",
  appearance: "M10 2a8 8 0 100 16c1 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1-.3-.3-.4-.6-.4-1 0-.8.7-1.5 1.5-1.5H14a4 4 0 004-4c0-3.9-3.6-7-8-7zM5.5 10a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm3-4a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm5 0a1.5 1.5 0 110-3 1.5 1.5 0 010 3z",
  users: "M10 9a3 3 0 100-6 3 3 0 000 6zm-6 8c0-3.3 2.7-6 6-6s6 2.7 6 6H4z",
  tools: "M16.7 4.7l-2.4 2.4-1.4-1.4 2.4-2.4a4 4 0 00-5.2 5.2L3 15.6 4.4 17l7.1-7.1a4 4 0 005.2-5.2z",
  settings: "M10 7a3 3 0 100 6 3 3 0 000-6zm7 4v-2l-2-.5-.6-1.5 1-1.8-1.4-1.4-1.8 1-1.5-.6L10.5 2h-2l-.5 2.2-1.5.6-1.8-1-1.4 1.4 1 1.8-.6 1.5L2 9v2l2.2.5.6 1.5-1 1.8 1.4 1.4 1.8-1 1.5.6.5 2.2h2l.5-2.2 1.5-.6 1.8 1 1.4-1.4-1-1.8.6-1.5L17 11z",
  rankmath: "M3 15h3V9H3v6zm5 0h3V5H8v10zm5 0h3v-4h-3v4zM2 17h16v1H2z",
  home: "M10 3l8 7h-2v7h-4v-5H8v5H4v-7H2l8-7z",
  plus: "M9 4h2v5h5v2h-5v5H9v-5H4V9h5V4z",
  menu: "M3 5h14v2H3zm0 4h14v2H3zm0 4h14v2H3z",
  calendar: "M5 3h1v2h8V3h1v2h2v12H3V5h2V3zm-1 5v8h12V8H4z",
  eye: "M10 5c-4 0-7 5-7 5s3 5 7 5 7-5 7-5-3-5-7-5zm0 8a3 3 0 110-6 3 3 0 010 6z",
  pin: "M12 2l6 6-2 1-3 3v4l-1 1-3-4-5 5H3v-1l5-5-4-3 1-1h4l3-3 1-2z",
  backup: "M10 3a7 7 0 107 7h-2a5 5 0 11-1.5-3.5L11 9h6V3l-2 2a7 7 0 00-5-2z",
};

export function Icon({ name, className }: { name: keyof typeof paths | string; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className={className}>
      <path d={paths[name] ?? paths.posts} />
    </svg>
  );
}
