/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { PWAInstallButton } from './components/PWAInstallButton';

const ORIGINAL_HTML_URL = '/assets/aistudio/Thai_Son_Group_Business_Plan_2027_25302a3e.html';

export default function App() {
  const [loaded, setLoaded] = useState(false);

  return (
    <main className="safe-area-shell fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#04301f]">
      <iframe
        src={ORIGINAL_HTML_URL}
        title="Thái Sơn Group – PSM+ Business Plan 2027"
        onLoad={() => setLoaded(true)}
        className="block h-full w-full border-0 bg-[#04301f]"
        allow="clipboard-read; clipboard-write; fullscreen"
      />

      {!loaded && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04301f] px-6 text-center transition-opacity duration-300"
        >
          <div className="h-12 w-12 animate-spin rounded-full border-3 border-[#e0b255]/25 border-t-[#e0b255]" />
          <p className="mt-4 text-sm font-medium tracking-wide text-[#f0d69a]">
            Đang tải Vùng Thái Sơn · Kế hoạch kinh doanh 2027...
          </p>
        </div>
      )}

      <PWAInstallButton />
    </main>
  );
}
