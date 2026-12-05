import './globals.css';

export const metadata = {
  title: 'Kova Lounge — Product Catalog & WhatsApp Ordering',
  description:
    'Architectural bean bags and soft lounge seating catalog with direct WhatsApp ordering and a private Firebase admin dashboard.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500&family=Fraunces:opsz,wght@9..144,600&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#FAF9F7] text-[#141619] antialiased selection:bg-[#14532D] selection:text-white">
        {children}
      </body>
    </html>
  );
}
