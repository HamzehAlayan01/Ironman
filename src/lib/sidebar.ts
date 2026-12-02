/** Desktop sidebar state, kept in localStorage and mirrored on <html data-side="min">. */
export const SIDE_KEY = "r42k.side";

/** Runs in <head> before paint so a minimized sidebar never flashes open. */
export const SIDE_SCRIPT = `try{if(localStorage.getItem("${SIDE_KEY}")==="min")document.documentElement.dataset.side="min"}catch(e){}`;
