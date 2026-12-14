import { ImageResponse } from 'next/og';
import Wordmark from './wordmark';

export const dynamic = 'force-static';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Athrav Seruwam — Software and Robotics';

export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          background: '#101011',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Wordmark width={900} color="#f1f1ed" accent="#536dff" />
      </div>
    ),
    size,
  );
}
