import type { ReactElement, ReactNode } from 'react';

import '../globals.css';

export default function Layout({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
