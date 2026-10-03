import Link from 'next/link';

export default function NotFound() {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui', padding: '3rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '2rem' }}>Page not found</h1>
        <p>We could not find the page you were looking for.</p>
        <p>
          <Link href="/">Go home</Link>
        </p>
      </body>
    </html>
  );
}
