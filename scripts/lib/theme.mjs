export const THEMES = {
  light: { card: '#f6f8fa', border: '#d0d7de', text: '#1f2328', muted: '#59636e', accent: '#33689b', rubber: '#1c2128', trim: '#262c34', smoke: '#8c959f', blues: ['#2f5f8f', '#5b93c9', '#86b4e0', '#b3d1ee', '#d3e5f6', '#d8dee4'] },
  dark: { card: '#151b23', border: '#30363d', text: '#e6edf3', muted: '#9198a1', accent: '#8fbde8', rubber: '#2b323b', trim: '#39424d', smoke: '#9198a1', blues: ['#a9d0f5', '#6fa8dc', '#4a80b5', '#335d87', '#25435f', '#3d444d'] },
}

export const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif"
export const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace"

export const escapeXml = text =>
  text.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

export const svg = ({ width, height, title, style = '', body }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">` +
  `<style>text{font-family:${SANS}}.mono{font-family:${MONO}}${style}</style>${body}</svg>\n`
