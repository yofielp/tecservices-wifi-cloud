export const metadata = {
  title: 'Tecservices Wi-Fi Cloud',
  description: 'Plataforma SaaS de Portales Cautivos, Marketing Wi-Fi y Gestión MikroTik',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body style={{ margin: 0, fontFamily: 'system-ui, -apple-system, sans-serif', background: '#f8fafc', color: '#0f172a' }}>
        {children}
      </body>
    </html>
  );
}
