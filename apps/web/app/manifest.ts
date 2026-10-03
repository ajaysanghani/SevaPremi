import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SevaPremi — India’s hyperlocal problem-solving platform',
    short_name: 'SevaPremi',
    description:
      'Together, let us co-create India’s future. One locality at a time. Discover problems near you, join missions, and lead change in your area.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#176865',
    icons: [
      {
        src: '/icon',
        sizes: '32x32',
        type: 'image/png',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
