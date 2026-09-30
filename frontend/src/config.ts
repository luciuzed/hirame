export { CANVAS_SIZE, INITIAL_SCALE, MAX_SCALE, MIN_SCALE } from '../../packages/shared/canvas.ts'
export const GRID_SPACING = 16
export const SAVE_DELAY = 800
export const DEFAULT_COLOR = '#263548'
export const PRIMARY_COLOR = '#406289'
export const ACCENT_COLOR = '#2c4567'
export const DEFAULT_FONT_SIZE = 24

const apiUrl = import.meta.env?.VITE_API_URL || '/api'
export const API_BASE_URL = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl
