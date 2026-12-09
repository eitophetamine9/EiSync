import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'EiSync',
    short_name: 'EiSync',
    description:
      'Cross-platform mood, energy, and BPM queue workstation with mixtapes, cue points, and synced lyrics',
    start_url: '/deck',
    display: 'standalone',
    background_color: '#0C0D10',
    theme_color: '#0C0D10',
    shortcuts: [
      {
        name: 'Launch Studio Deck',
        short_name: 'Deck',
        url: '/deck',
      },
      {
        name: 'Operator Manual',
        short_name: 'Guide',
        url: '/guide',
      },
    ],
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/logo.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
