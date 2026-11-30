const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
export async function api(path, options) {
  const response = await fetch(base + '/api' + path, options)
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(typeof payload.detail === 'string' ? payload.detail : 'Request failed (' + response.status + '). Check the API connection.')
  }
  return response
}

export const jsonRequest = (method, data) => ({
  method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
})

export async function streamRun(input, onEvent, signal) {
  const response = await api('/simulations/stream', { ...jsonRequest('POST', input), signal })
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) throw new Error('The stream ended before the simulation was saved.')
      buffer += value
      let end
      while ((end = buffer.indexOf('\n\n')) !== -1) {
        const frame = buffer.slice(0, end)
        buffer = buffer.slice(end + 2)
        const [event, data] = frame.split('\n')
        if (!event.startsWith('event: ') || !data?.startsWith('data: ')) continue
        const type = event.slice(7)
        const payload = JSON.parse(data.slice(6))
        if (type === 'failure') throw new Error(payload.message)
        if (type === 'result') return payload
        onEvent(payload)
      }
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
