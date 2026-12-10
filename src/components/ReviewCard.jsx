import { useState } from 'react';
import { pageText } from '../lib/storage.js';
import { dotDate } from '../lib/date.js';

// 즐겨찾기 탭 위쪽의 "다시 읽어 보기" 카드입니다.
// 모든 필사 중 하나를 무작위로 보여 주고, 저장하는 값은 없습니다.
function pickRandom(list, excludeId) {
  const pool = list.length > 1 ? list.filter((t) => t.transcription_id !== excludeId) : list;
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)].transcription_id;
}

export default function ReviewCard({ books, transcriptions, onOpen, onMakeCard }) {
  const [pickedId, setPickedId] = useState(() => pickRandom(transcriptions, null));
  const [expanded, setExpanded] = useState(false);

  if (transcriptions.length === 0) return null;

  // 고른 필사가 사라졌으면(다른 탭에서 삭제 등) 첫 번째 필사로 대신 보여 줍니다.
  const t = transcriptions.find((x) => x.transcription_id === pickedId) || transcriptions[0];
  const book = books.find((b) => b.book_id === t.book_id);
  const long = t.content.length > 100 || t.content.split('\n').length > 5;

  const another = () => {
    setPickedId(pickRandom(transcriptions, t.transcription_id));
    setExpanded(false);
  };

  return (
    <section className="mt-4 rounded-xl border border-stone-200 bg-white p-4">
      <h2 className="text-sm font-semibold text-stone-600">🎲 다시 읽어 보기 <span className="font-normal text-stone-400">(모든 필사)</span></h2>
      <p
        className={`mt-2 whitespace-pre-wrap font-body text-base leading-relaxed ${
          expanded ? '' : 'line-clamp-5'
        }`}
      >
        {t.content}
      </p>
      {long && (
        <button onClick={() => setExpanded((v) => !v)} className="mt-1 text-sm text-stone-500">
          {expanded ? '접기' : '더 보기'}
        </button>
      )}
      <p className="mt-3 truncate text-xs text-stone-500">
        {book ? book.title : '삭제된 책'}
        {t.page ? ` · ${pageText(t)}` : ''}
        {t.created_at ? ` · ${dotDate(t.created_at)}` : ''}
      </p>
      <div className="mt-3 flex items-center justify-end gap-2 text-xs">
        {transcriptions.length > 1 && (
          <button
            onClick={another}
            className="rounded-md border border-stone-300 bg-white px-2 py-1 text-stone-700"
          >
            다른 글 보기
          </button>
        )}
        {book && (
          <button
            onClick={() => onOpen(book.book_id)}
            className="rounded-md border border-stone-300 bg-white px-2 py-1 text-stone-700"
          >
            책 열기
          </button>
        )}
        {onMakeCard && (
          <button
            onClick={() =>
              onMakeCard({
                content: t.content,
                title: book ? book.title : '',
                author: book ? book.author : '',
                page: t.page ? pageText(t) : '',
              })
            }
            className="rounded-md border border-stone-300 bg-white px-2 py-1 text-stone-700"
          >
            카드로 만들기
          </button>
        )}
      </div>
    </section>
  );
}
