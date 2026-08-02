import '../styles/globals.css'
import { Toaster } from 'react-hot-toast'

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'FirstLine Digital Academy — Digital Skills Academy',
  description: 'Master Data Analytics, AI Automation, Web Development, Graphic Design & Content Strategy with live expert-led training.',
  keywords: 'Data Analytics, AI Automation, Web Development, Graphic Design, Content Strategy, Nigeria, Online Training',
  authors: [{ name: 'FirstLine Digital Academy' }],
  openGraph: {
    title: 'FirstLine Digital Academy — Digital Skills Academy',
    description: 'Live online training in the most in-demand digital skills.',
    url: 'https://elementedge.com.ng',
    siteName: 'FirstLine Digital Academy',
    type: 'website',
    images: [
      {
        url: '/logo.png',
        width: 1200,
        height: 630,
        alt: 'FirstLine Digital Academy',
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FirstLine Digital Academy — Digital Skills Academy',
    description: 'Live online training in the most in-demand digital skills.',
    images: ['/logo.png'],
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/logo.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      </head>
      <body>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: '#1c1430', color: '#e8e4f0', border: '1px solid rgba(201,162,39,0.3)' },
            success: { iconTheme: { primary: '#c9a227', secondary: '#1c1430' } },
            error:   { iconTheme: { primary: '#ef4444', secondary: '#1c1430' } },
          }}
        />
        {children}
      </body>
    </html>
  )
}
