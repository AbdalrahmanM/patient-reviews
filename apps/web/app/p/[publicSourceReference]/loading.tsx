import type { ReactElement } from 'react';

export default function Loading(): ReactElement {
  return (
    <main aria-busy="true" className="room-landing room-unavailable" lang="tr">
      <p role="status">Yükleniyor…</p>
    </main>
  );
}
