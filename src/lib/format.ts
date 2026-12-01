export const formatDate = (iso: string, month: "long" | "short" = "long") =>
  new Date(iso).toLocaleDateString("en-US", { year: "numeric", month, day: "numeric", timeZone: "UTC" });
