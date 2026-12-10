import { useEffect, useRef, useState } from 'react';
import { useSettings } from '../lib/storage.js';
import {
  CARD_SIZES,
  CARD_TONES,
  MAX_PHOTO_BYTES,
  canvasToBlob,
  drawCard,
  loadImage,
  resizePhoto,
  waitFont,
} from '../lib/cardImage.js';
import Chip from './Chip.jsx';

// 필사 하나를 사진 위에 얹어 PNG 카드로 만드는 화면입니다.
// 사진과 카드는 저장하지 않고, 이 화면을 닫으면 사라집니다.
export default function CardMaker({ item, onClose }) {
  const settings = useSettings();
  const canvasRef = useRef(null);
  const fileRef = useRef(null);
  const [photoSrc, setPhotoSrc] = useState(null); // 고른 사진(줄인 JPEG 주소), 없으면 색 바탕
  const [tone, setTone] = useState('light');
  const [size, setSize] = useState('md');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // 설정이 바뀌거나 선택이 바뀌면 다시 그립니다(글꼴을 기다린 뒤, 늦게 끝난 그리기는 버립니다).
  useEffect(() => {
    let alive = true;
    (async () => {
      await waitFont(settings.bodyFont, item.content);
      let photo = null;
      if (photoSrc) {
        try {
          photo = await loadImage(photoSrc);
        } catch {
          if (alive) setMsg('사진을 열지 못했어요.');
        }
      }
      if (!alive || !canvasRef.current) return;
      drawCard(canvasRef.current, item, { photo, tone, size, fontId: settings.bodyFont });
    })();
    return () => {
      alive = false;
    };
  }, [item, photoSrc, tone, size, settings.bodyFont]);

  const pickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMsg('사진 파일만 고를 수 있어요.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setMsg('사진이 너무 커요. 10MB 이하로 골라 주세요.');
      return;
    }
    setBusy(true);
    try {
      setPhotoSrc(await resizePhoto(file));
      setMsg('');
    } catch {
      setMsg('사진을 읽지 못했어요. 다른 사진으로 해 보세요.');
    } finally {
      setBusy(false);
    }
  };

  const makeFile = async () => {
    const blob = await canvasToBlob(canvasRef.current);
    return new File([blob], 'bookandpen-card.png', { type: 'image/png' });
  };

  const save = async () => {
    try {
      const file = await makeFile();
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setMsg('카드를 저장했어요.');
    } catch {
      setMsg('카드를 저장하지 못했어요.');
    }
  };

  const canShareFile = (file) =>
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] });

  const share = async () => {
    try {
      const file = await makeFile();
      if (!canShareFile(file)) {
        setMsg('이 기기에서는 공유가 안 돼요. 저장해서 보내 주세요.');
        return;
      }
      await navigator.share({ files: [file] });
    } catch (err) {
      if (err?.name === 'AbortError') return; // 공유 창을 닫음
      setMsg('공유하지 못했어요. 저장해서 보내 주세요.');
    }
  };

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-stone-50">
      <div className="mx-auto max-w-md px-4 pb-10 pt-4">
        <div className="flex items-center">
          <button onClick={onClose} className="text-sm text-stone-500">
            ← 닫기
          </button>
          <h1 className="ml-3 text-base font-bold">문장 카드 만들기</h1>
        </div>

        <canvas
          ref={canvasRef}
          className="mt-3 w-full rounded-lg border border-stone-200 shadow-sm"
          style={{ aspectRatio: '1080 / 1350' }}
          aria-label="카드 미리보기"
        />

        <div className="mt-4 space-y-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-10 text-xs text-stone-500">사진</span>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="rounded-md border border-stone-300 bg-white px-2 py-1 text-xs text-stone-700 disabled:opacity-40"
            >
              {photoSrc ? '다른 사진 고르기' : '사진 고르기'}
            </button>
            {photoSrc && (
              <button
                onClick={() => setPhotoSrc(null)}
                className="rounded-md border border-stone-300 bg-white px-2 py-1 text-xs text-stone-700"
              >
                색 바탕으로
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={pickPhoto} className="hidden" />
            <p className="basis-full pl-12 text-xs text-stone-400">10MB 이하 사진 · 사진은 저장하지 않아요.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-10 text-xs text-stone-500">글자색</span>
            {Object.entries(CARD_TONES).map(([id, t]) => (
              <Chip key={id} active={tone === id} onClick={() => setTone(id)}>
                {t.label}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-10 text-xs text-stone-500">크기</span>
            {CARD_SIZES.map((s) => (
              <Chip key={s.id} active={size === s.id} onClick={() => setSize(s.id)}>
                {s.label}
              </Chip>
            ))}
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button onClick={save} className="flex-1 rounded-lg bg-accent py-2.5 text-sm font-semibold text-on-accent">
            PNG로 저장
          </button>
          <button
            onClick={share}
            className="flex-1 rounded-lg border border-stone-300 bg-white py-2.5 text-sm font-semibold text-stone-700"
          >
            공유
          </button>
        </div>
        {msg && <p className="mt-2 text-xs text-stone-600">{msg}</p>}
        <div className="mt-3 space-y-1 text-xs leading-relaxed text-stone-400">
          <p>저장되는 카드는 PNG 이미지예요.</p>
          <p>사진과 카드는 이 기기에서만 만들고 앱에는 저장하지 않아요.</p>
          <p>책의 문장을 다른 사람에게 보여 줄 때는 저작권에 유의해 주세요.</p>
        </div>
      </div>
    </div>
  );
}
