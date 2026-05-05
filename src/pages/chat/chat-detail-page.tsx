import Icon from '@components/icon';
import { cn } from '@libs/cn';
import { useChatStomp } from '@hooks/use-chat-stomp';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';

import { TopLabel } from './components/chat-top-label';

function formatSentAt(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit', hour12: true });
}

const ChatDetailPage = () => {
  const { id: chatId } = useParams<{ id: string }>();
  const { messages, connected, error, sendText } = useChatStomp(chatId);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const onSend = () => {
    sendText(draft);
    setDraft('');
  };

  return (
    <div className='flex-col-between min-h-dvh bg-gray-50 text-gray-900'>
      <TopLabel />
      <div className='flex shrink-0 flex-col gap-[0.4rem] px-[2rem] pt-[0.8rem]'>
        <div className='caption5 flex flex-wrap items-center gap-[0.8rem] text-gray-600'>
          <span
            className={cn(
              'rounded-full px-[1rem] py-[0.4rem]',
              connected ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700'
            )}
          >
            {connected ? '채팅 서버 연결됨' : '연결 대기·끊김'}
          </span>
          {error ? <span className='text-red-600'>{error}</span> : null}
        </div>
      </div>

      <div
        ref={scrollRef}
        id='content'
        className='scrollbar-hide mx-auto w-full flex-1 flex-col gap-[1.2rem] overflow-y-auto px-[2rem] py-[1.6rem] pb-[8rem]'
      >
        {messages.length === 0 ? (
          <div className='flex w-full justify-center pt-[2rem]'>
            <span className='caption5 text-gray-500'>메시지가 없습니다. 아래에서 입력해 연동을 확인해 보세요.</span>
          </div>
        ) : null}

        {messages.map((m) => {
          if (m.isMine) {
            return (
              <div key={m.key} className='flex w-full justify-end'>
                <div className='flex max-w-[85%] items-end gap-[0.6rem]'>
                  <span className='caption5 shrink-0 text-gray-400'>{formatSentAt(m.sentAt)}</span>
                  <div className='bg-primary-700 text-gray-white body5 rounded-[18px] rounded-tr-[0px] px-[1.4rem] py-[1.0rem] whitespace-pre-wrap'>
                    {m.text}
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div key={m.key} className='flex items-end gap-[0.8rem]'>
              <div className='flex h-full items-start gap-[0.8rem]'>
                <Icon name='cat-profile' className='text-gray-300' size={3.6} ariaHidden />
                <div className='flex max-w-[85%] flex-col gap-[0.4rem]'>
                  {m.senderEmail ? (
                    <span className='caption5 text-gray-500'>{m.senderEmail}</span>
                  ) : null}
                  <div className='flex items-end gap-[0.6rem]'>
                    <div className='bg-gray-white body5 rounded-[18px] rounded-tl-[0px] px-[1.4rem] py-[1.0rem] whitespace-pre-wrap'>
                      {m.text}
                    </div>
                    <span className='caption5 shrink-0 text-gray-400'>{formatSentAt(m.sentAt)}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className='fixed bottom-0 mx-auto w-full max-w-[43rem] px-[2rem] py-[1.2rem]'>
        <div className='bg-gray-white flex items-center gap-[0.8rem] rounded-full px-[1.2rem] py-[0.8rem]'>
          <button type='button' aria-label='첨부' className='p-[0.4rem] text-gray-700 active:opacity-70'>
            <Icon name='plus' size={2.0} ariaHidden />
          </button>
          <input
            className='body5 h-[3.2rem] flex-1 bg-transparent outline-none placeholder:text-gray-500'
            placeholder='메세지를 입력해주세요.'
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                onSend();
              }
            }}
          />
          <button
            type='button'
            aria-label='전송'
            disabled={!connected}
            onClick={onSend}
            className={cn(
              'flex-row-center h-[3.2rem] w-[3.2rem] cursor-pointer rounded-full active:opacity-90',
              'bg-secondary-900',
              !connected && 'cursor-not-allowed opacity-40'
            )}
          >
            <Icon name='send' size={2} className='text-gray-white' ariaHidden />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatDetailPage;
