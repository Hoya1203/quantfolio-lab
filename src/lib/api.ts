// 개발 서버(npm run dev)에서는 FastAPI 백엔드(/api)에 설정을 저장하고,
// 정적 빌드(GitHub Pages 등)에서는 같은 요청을 브라우저 localStorage로 처리합니다.
const PREFIX = 'settings:'

function localApi(path: string, init?: RequestInit): Response {
  const key = PREFIX + path
  const method = (init?.method ?? 'GET').toUpperCase()
  if (method === 'PUT') {
    try {
      localStorage.setItem(key, String(init?.body ?? 'null'))
      return new Response('{"ok":true}', { status: 200 })
    } catch {
      return new Response('{"ok":false}', { status: 500 })
    }
  }
  const saved = localStorage.getItem(key)
  const empty = path.startsWith('preferences/') ? '{"value":null}' : 'null'
  return new Response(saved ?? empty, { status: 200, headers: { 'Content-Type': 'application/json' } })
}

export const api = async (path: string, init?: RequestInit): Promise<Response> => {
  const clean = path.replace(/^\/+/, '')
  if (import.meta.env.DEV) return fetch('/api/' + clean, init)
  return localApi(clean, init)
}
