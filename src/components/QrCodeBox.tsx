import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

export function QrCodeBox({ url, size = 148 }: { url: string; size?: number }) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      width: size * 2,
      margin: 1,
      color: {
        dark: '#0c0820',
        light: '#ffffff',
      },
    })
      .then((out) => {
        if (active) setDataUrl(out);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [url, size]);

  if (!dataUrl) {
    return <div className="qr-placeholder" style={{ width: size, height: size }} />;
  }

  return (
    <div className="qr-frame" style={{ width: size + 16, height: size + 16 }}>
      <img src={dataUrl} alt="Scan to join party room" width={size} height={size} />
    </div>
  );
}
