import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Content OS', short_name: 'Content OS', description: 'Plan, shoot, post and learn — one profile at a time.',
    start_url: '/', scope: '/', display: 'standalone', orientation: 'portrait',
    background_color: '#F7F7F5', theme_color: '#F7F7F5',
    icons: [{ src: '/apple-icon.png', sizes: '180x180', type: 'image/png' }, { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  }
}
