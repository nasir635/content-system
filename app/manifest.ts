import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: 'Content OS', short_name: 'Content OS', description: 'Plan, shoot, post and learn — one profile at a time.',
    start_url: '/profiles', scope: '/', display: 'standalone', orientation: 'portrait',
    background_color: '#DCE6E8', theme_color: '#8FA9B3', categories: ['productivity', 'social'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Profiles', url: '/profiles' },
      { name: 'Research', url: '/research' },
      { name: 'Video lab', url: '/video-lab' },
    ],
  }
}
