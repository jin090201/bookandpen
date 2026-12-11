// 문장 카드 이미지(PNG)를 캔버스로 그리는 함수 모음입니다.
// 사진과 필사는 이 기기의 브라우저 안에서만 쓰고, 어디에도 보내지 않으며 저장하지 않습니다.
import { FONT_OPTIONS } from './storage.js';

export const CARD_W = 1080;
export const CARD_H = 1350;

// 카드 글자 크기 선택: 시작 크기에 곱하는 값입니다(긴 글은 자동으로 더 줄입니다).
export const CARD_SIZES = [
  { id: 'sm', label: '작게', k: 0.8 },
  { id: 'md', label: '보통', k: 1 },
  { id: 'lg', label: '크게', k: 1.2 },
];

// 글자 색(밝게/어둡게)과 사진 위에 덮는 막, 사진이 없을 때의 바탕색
// 사진이 없을 때 쓰는 파스텔 바탕색. 모두 밝은 바탕이라 어두운 글자(tone: 'dark')와 짝입니다.
export const CARD_COLORS = [
  { id: 'cream', label: '크림', bg: '#fbf3e4', tone: 'dark' },
  { id: 'pink', label: '분홍', bg: '#f9dfe3', tone: 'dark' },
  { id: 'peach', label: '살구', bg: '#fbe3d0', tone: 'dark' },
  { id: 'mint', label: '민트', bg: '#dcf0e6', tone: 'dark' },
  { id: 'sky', label: '하늘', bg: '#dbe9f6', tone: 'dark' },
  { id: 'lavender', label: '라벤더', bg: '#e7e0f5', tone: 'dark' },
];

export const CARD_TONES = {
  light: { label: '밝은 글자', text: '#ffffff', sub: 'rgba(255,255,255,0.8)', veil: 'rgba(20,16,12,0.52)', plain: '#2b2622' },
  dark: { label: '어두운 글자', text: '#2b2622', sub: 'rgba(43,38,34,0.75)', veil: 'rgba(255,255,255,0.62)', plain: '#f5eee3' },
};

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024; // 사진 10MB

// 카카오톡 내장 브라우저에서 공유·저장이 막힐 때 보여 주는 안내입니다.
// 카드 화면(노란 상자·메시지·목록)과 사용 방법 3번이 이 문장을 함께 씁니다. 줄바꿈(\n)은 카드 화면에서만 살립니다.
export const KAKAO_NOTE =
  '카카오톡 안에서 열면 공유나 저장이 안 될 수 있어요.\n크롬이나 삼성 인터넷으로 열어 주세요.';

// 사진을 긴 변 maxSide 이하로 줄여 JPEG 주소(data URL)로 돌려줍니다.
export async function resizePhoto(file, maxSide = 1080, quality = 0.8) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    bitmap = await createImageBitmap(file);
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas.toDataURL('image/jpeg', quality);
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('사진을 열지 못했어요.'));
    img.src = src;
  });
}

// 글자를 maxWidth에 맞춰 줄로 나눕니다. 줄바꿈은 그대로 두고, 공백이 있으면 단어 단위로 나눕니다.
// 한 단어가 한 줄보다 길 때만 그 단어를 글자 단위로 나눕니다.
function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  for (const para of text.replace(/\r/g, '').split('\n')) {
    if (para === '') {
      lines.push('');
      continue;
    }
    let cur = '';
    for (const word of para.split(' ')) {
      const next = cur === '' ? word : `${cur} ${word}`;
      if (ctx.measureText(next).width <= maxWidth) {
        cur = next;
        continue;
      }
      if (cur !== '') lines.push(cur);
      cur = '';
      // 단어 하나가 한 줄보다 길면 글자 단위로 나눕니다.
      for (const ch of word) {
        if (ctx.measureText(cur + ch).width > maxWidth && cur !== '') {
          lines.push(cur);
          cur = ch;
        } else {
          cur += ch;
        }
      }
    }
    lines.push(cur);
  }
  return lines;
}

// 한 줄에 들어가도록 끝을 …로 줄입니다.
function fitOneLine(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxWidth) s = s.slice(0, -1);
  return `${s}…`;
}

// 사진을 카드 가득 채우도록(가장자리는 잘라서) 그립니다.
function drawCover(ctx, img) {
  const ratio = Math.max(CARD_W / img.width, CARD_H / img.height);
  const w = img.width * ratio;
  const h = img.height * ratio;
  ctx.drawImage(img, (CARD_W - w) / 2, (CARD_H - h) / 2, w, h);
}

// 글꼴이 불러와진 뒤에 그리도록 기다립니다(못 불러와도 그냥 진행합니다).
export async function waitFont(fontId, text) {
  try {
    const f = FONT_OPTIONS[fontId] || FONT_OPTIONS.serif;
    await document.fonts.load(`40px "${f.name}"`, text.slice(0, 200));
    await document.fonts.ready;
  } catch {
    /* 무시 */
  }
}

/**
 * 카드를 canvas에 그립니다.
 * @param {HTMLCanvasElement} canvas
 * @param {{content:string, title:string, author:string, page:string}} item
 * @param {{photo:(HTMLImageElement|null), tone:'light'|'dark', bg?:string, size:string, fontId:string}} opt
 */
export function drawCard(canvas, item, opt) {
  const tone = CARD_TONES[opt.tone] || CARD_TONES.light;
  const font = FONT_OPTIONS[opt.fontId] || FONT_OPTIONS.serif;
  const sizeK = (CARD_SIZES.find((s) => s.id === opt.size) || CARD_SIZES[1]).k;
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');

  // 바탕: 사진 + 막, 사진이 없으면 한 가지 색
  if (opt.photo) {
    drawCover(ctx, opt.photo);
    ctx.fillStyle = tone.veil;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
  } else {
    ctx.fillStyle = opt.bg || tone.plain;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
  }

  const padX = 90;
  const boxW = CARD_W - padX * 2;
  const footerH = 170;
  const boxTop = 150;
  const boxH = CARD_H - boxTop - footerH - 80;
  const content = (item.content || '').trim();

  // 본문: 상자에 들어가는 가장 큰 글자 크기를 찾습니다(최소 28px).
  const maxPx = Math.round(66 * sizeK * font.scale);
  const minPx = Math.round(28 * font.scale);
  let px = maxPx;
  let lines = [];
  for (; px >= minPx; px -= 2) {
    ctx.font = `${px}px ${font.css}`;
    lines = wrapLines(ctx, content, boxW);
    if (lines.length * px * 1.6 <= boxH) break;
  }
  px = Math.max(px, minPx);
  ctx.font = `${px}px ${font.css}`;
  const lineH = px * 1.6;
  const maxLines = Math.max(1, Math.floor(boxH / lineH));
  if (lines.length > maxLines) {
    // 너무 길면 마지막 줄을 …로 끝냅니다(원문은 그대로 있습니다).
    lines = lines.slice(0, maxLines);
    lines[maxLines - 1] = fitOneLine(ctx, `${lines[maxLines - 1]}…`, boxW);
  }

  // 본문은 상자 안에서 세로 가운데에 놓습니다.
  const textH = lines.length * lineH;
  let y = boxTop + Math.max(0, (boxH - textH) / 2);
  ctx.fillStyle = tone.text;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  for (const line of lines) {
    ctx.fillText(line, padX, y + (lineH - px) / 2);
    y += lineH;
  }

  // 아래: 구분선, 책 제목, 저자·페이지
  const footY = CARD_H - footerH - 40;
  ctx.fillStyle = tone.sub;
  ctx.fillRect(padX, footY, 90, 3);
  ctx.font = `600 38px ${FONT_OPTIONS.sans.css}`;
  ctx.fillStyle = tone.text;
  ctx.fillText(fitOneLine(ctx, item.title || '', boxW), padX, footY + 28);
  const sub = [item.author, item.page].filter(Boolean).join(' · ');
  if (sub) {
    ctx.font = `30px ${FONT_OPTIONS.sans.css}`;
    ctx.fillStyle = tone.sub;
    ctx.fillText(fitOneLine(ctx, sub, boxW), padX, footY + 84);
  }
}

export function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('이미지 변환 실패'))),
      'image/png'
    );
  });
}
