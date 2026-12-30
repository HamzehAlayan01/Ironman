/** Google Books thumbnails: https, without the curled-page corner. */
export const googleCover = (u: string) => u.replace(/^http:/, "https:").replace(/&edge=curl/g, "");
