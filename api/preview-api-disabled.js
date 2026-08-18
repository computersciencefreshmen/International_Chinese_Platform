export default function previewApiDisabled(_request, response) {
  response.setHeader('Cache-Control', 'private, no-store')
  response.setHeader('Retry-After', '60')
  response.setHeader('Content-Type', 'application/json; charset=utf-8')

  return response.status(503).json({
    code: 'PREVIEW_API_DISABLED',
    message: 'Preview API is disabled until an isolated backend is configured.'
  })
}
