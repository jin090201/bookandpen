import { useEffect, useRef, useState } from 'react';
import { loadPhoto, usePhoto, useSettings } from '../lib/storage.js';
import {
  CARD_SIZES,
  CARD_COLORS,
  CARD_TONES,
  MAX_PHOTO_BYTES,
  canvasToBlob,
  drawCard,
  loadImage,
  resizePhoto,
  waitFont,
} from '../lib/cardImage.js';
import Chip from './Chip.jsx';

// 공유·저장이 막힐 때 보여 주는 안내입니다(사용 방법 3번과 같은 문장).
const KAKAO_NOTE =
  '카카오톡 링크로 열면 공유나 저장이 안 될 수 있어요. 크롬이나 삼성 인터넷으로 열어 주세요.';
// 카카오톡 내장 브라우저로 열었는지 확인합니다(접속 정보에 KAKAOTALK이 들어 있음).
// 맞으면 저장 버튼 위에 안내를 눈에 띄게 보여 주고, 버튼은 막지 않습니다.
const IN_KAKAO = typeof navigator !== 'undefined' && /KAKAOTALK/i.test(navigator.userAgent);

// 필사 하나를 사진 위에 얹어 PNG 카드로 만드는 화면입니다.
// 사진과 카드는 저장하지 않고, 이 화면을 닫으면 사라집니다.
export default function CardMaker({ item, onClose }) {
  const settings = useSettings();
  const canvasRef = useRef(null);
  const fileRef = useRef(null);
  const mine = usePhoto(); // 설정의 "카드 기본 사진"
  // 처음에는 설정의 카드 기본 사진이 있으면 그 사진으로 시작합니다. 고른 사진(줄인 JPEG 주소)이 없으면 바탕색입니다.
  const [photoSrc, setPhotoSrc] = useState(() => loadPhoto()?.src ?? null);
  const [tone, setTone] = useState('light');
  const [colorId, setColorId] = useState('cream'); // 사진이 없을 때의 바탕색
  const color = CARD_COLORS.find((c) => c.id === colorId) || CARD_COLORS[0];
  const useTone = photoSrc ? tone : color.tone; // 바탕색은 어울리는 글자색이 정해져 있습니다(파스텔은 모두 어두운 글자)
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
      drawCard(canvasRef.current, item, { photo, tone: useTone, bg: color.bg, size, fontId: settings.bodyFont });
    })();
    return () => {
      alive = false;
    };
  }, [item, photoSrc, useTone, color, size, settings.bodyFont]);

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
    let file;
    try {
      file = await makeFile();
    } catch {
      setMsg('카드를 만들지 못했어요.');
      return;
    }
    // 카카오톡 안에서는 원인(내장 브라우저)을 알리고, 그 밖에는 저장해서 보내도록 안내합니다.
    if (!canShareFile(file)) {
      setMsg(IN_KAKAO ? KAKAO_NOTE : '이 브라우저에서는 공유가 안 돼요. PNG로 저장한 뒤 보내 주세요.');
      return;
    }
    try {
      await navigator.share({ files: [file] });
    } catch (err) {
      if (err?.name === 'AbortError') return; // 공유 창을 닫음
      setMsg(IN_KAKAO ? KAKAO_NOTE : '공유하지 못했어요. PNG로 저장한 뒤 보내 주세요.');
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
          className="mt-3 w-full rounded-lg border border-stone-300 shadow-lg"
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
            {mine && photoSrc !== mine.src && (
              <button
                onClick={() => setPhotoSrc(mine.src)}
                className="rounded-md border border-stone-300 bg-white px-2 py-1 text-xs text-stone-700"
              >
                기본 사진 쓰기
              </button>
            )}
            {photoSrc && (
              <button
                onClick={() => setPhotoSrc(null)}
                className="rounded-md border border-stone-300 bg-white px-2 py-1 text-xs text-stone-700"
              >
                바탕색으로
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={pickPhoto} className="hidden" />
            <p className="basis-full pl-12 text-xs text-stone-400">10MB 이하 사진 · 여기서 고른 사진은 저장하지 않아요.</p>
          </div>
          {photoSrc ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-10 text-xs text-stone-500">글자색</span>
              {Object.entries(CARD_TONES).map(([id, t]) => (
                <Chip key={id} active={tone === id} onClick={() => setTone(id)}>
                  {t.label}
                </Chip>
              ))}
            </div>
          ) : (
            <div className="flex items-start gap-2">
              <span className="w-10 pt-1 text-xs text-stone-500">바탕색</span>
              <div className="grid grid-cols-3 gap-2">
              {CARD_COLORS.map((c) => (
                <Chip key={c.id} active={colorId === c.id} onClick={() => setColorId(c.id)}>
                  <span
                    className="mr-1 inline-block h-3 w-3 rounded-full border border-stone-300 align-middle"
                    style={{ backgroundColor: c.bg }}
                  />
                  {c.label}
                </Chip>
              ))}
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-10 text-xs text-stone-500">크기</span>
            {CARD_SIZES.map((s) => (
              <Chip key={s.id} active={size === s.id} onClick={() => setSize(s.id)}>
                {s.label}
              </Chip>
            ))}
          </div>
        </div>

        {IN_KAKAO && (
          <p className="mt-4 rounded-lg border-l-4 border-amber-400 bg-amber-400/10 px-3 py-2 text-sm font-semibold leading-relaxed text-stone-700">
            {KAKAO_NOTE}
          </p>
        )}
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
        {/* 설정의 앱 정보·사용 방법과 같은 "-" 목록 모양입니다. */}
        <div className="mt-4 space-y-1 text-sm leading-relaxed text-stone-600">
          {[
            '저장되는 카드는 PNG 이미지예요.',
            !IN_KAKAO && KAKAO_NOTE,
            '여기서 고른 사진과 카드는 이 기기에서만 만들고 앱에는 저장하지 않아요.',
            '책의 문장을 다른 사람에게 보여 줄 때는 저작권에 유의해 주세요.',
          ]
            .filter(Boolean)
            .map((line) => (
              <p key={line} className="flex gap-1.5">
                <span aria-hidden="true" className="text-stone-400">-</span>
                <span className="min-w-0 flex-1">{line}</span>
              </p>
            ))}
        </div>
      </div>
    </div>
  );
}
