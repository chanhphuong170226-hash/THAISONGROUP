import { Download, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('ts.pwa.dismissed') === '1';
    } catch {
      return false;
    }
  });

  if (isInstalled || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem('ts.pwa.dismissed', '1');
    } catch {
      // Ignore storage errors in restricted contexts
    }
  };

  if (!isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      <div className="fixed right-3 bottom-[max(12px,env(safe-area-inset-bottom,12px))] z-40 flex items-center gap-1 rounded-full border border-[#e0b255]/70 bg-[#063b27]/95 p-1 shadow-[0_10px_30px_rgba(0,0,0,0.45)] backdrop-blur-sm">
        <button
          type="button"
          onClick={() => (isInstallable ? void install() : setShowIOSGuide(true))}
          className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#e0b255] px-3 py-1.5 text-xs font-bold text-[#08301f] transition hover:bg-[#f0d69a] active:scale-95"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Cài ứng dụng</span>
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Đóng gợi ý cài ứng dụng"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#f0d69a] transition hover:bg-white/10"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#e0b255] bg-[#063b27] p-5 text-[#f4f1e6] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-[#f0d69a]">
                Cài đặt trên iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Đóng"
                className="cursor-pointer rounded-full p-1 text-[#f0d69a] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#e9dfc0]">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e0b255] text-xs font-bold text-[#08301f]">
                  1
                </span>
                <span>
                  Nhấn nút <strong className="text-[#fff1c4]">Chia sẻ</strong>{' '}
                  <Share className="inline h-3.5 w-3.5 align-text-bottom text-[#fff1c4]" />{' '}
                  trên thanh công cụ Safari.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e0b255] text-xs font-bold text-[#08301f]">
                  2
                </span>
                <span>
                  Kéo xuống và chọn{' '}
                  <strong className="text-[#fff1c4]">Thêm vào MH chính</strong> (Add to Home
                  Screen).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e0b255] text-xs font-bold text-[#08301f]">
                  3
                </span>
                <span>
                  Nhấn <strong className="text-[#fff1c4]">Thêm</strong> để mở như ứng dụng
                  toàn màn hình.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full cursor-pointer rounded-lg bg-[#e0b255] py-2 text-sm font-bold text-[#08301f] transition hover:bg-[#f0d69a]"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
}
