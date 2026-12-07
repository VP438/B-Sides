/**
 * The Last.fm path is built and tested but off by default: Last.fm now requires a Pro subscription for API
 * keys. To turn it on, set VITE_LASTFM_ENABLED=true and LASTFM_API_KEY in the host's environment variables.
 */
export const LASTFM_ENABLED = import.meta.env.VITE_LASTFM_ENABLED === 'true'
