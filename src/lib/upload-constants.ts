/** Uploads are sent in pieces small enough for any host request limit, so large files work. */
export const CHUNK_BYTES = 3 * 1024 * 1024;
