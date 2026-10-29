import type { MetadataRoute } from 'next'

// Web app manifest: makes the student app installable and is the source for the Android (TWA) Play Store build.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'MIS Spoken English',
    short_name: 'MIS English',
    description: 'Spoken English practice for students of Manas International School, Darbhanga.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#FFFFFF',
    theme_color: '#101A35',
    categories: ['education'],
    lang: 'en-IN',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
