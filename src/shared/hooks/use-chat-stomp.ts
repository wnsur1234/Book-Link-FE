import { Client, type IMessage } from '@stomp/stompjs';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getAccessToken } from '@/shared/utils/auth';

export type ChatWireMessage = {
  key: string;
  text: string;
  senderEmail: string | null;
  sentAt: string | null;
  isMine: boolean;
};

function parseJwtEmail(token: string): string | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { sub?: string; email?: string };
    if (typeof payload.sub === 'string') return payload.sub;
    if (typeof payload.email === 'string') return payload.email;
    return null;
  } catch {
    return null;
  }
}

export function useChatStomp(chatId: string | undefined) {
  const [messages, setMessages] = useState<ChatWireMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clientRef = useRef<Client | null>(null);

  useEffect(() => {
    setMessages([]);
    setError(null);
    setConnected(false);

    if (!chatId) return;

    const token = getAccessToken();
    if (!token) {
      setError('로그인 후 이용해 주세요.');
      return;
    }

    const myEmail = parseJwtEmail(token);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const brokerURL = `${protocol}//${window.location.host}/ws/chat?token=${encodeURIComponent(token)}`;

    const client = new Client({
      brokerURL,
      reconnectDelay: 4000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    });

    client.onConnect = () => {
      setConnected(true);
      setError(null);
      client.subscribe(`/sub/chat/${chatId}`, (message: IMessage) => {
        try {
          const body = JSON.parse(message.body) as {
            senderEmail?: string;
            text?: string;
            sentAt?: string;
          };
          const senderEmail = body.senderEmail ?? null;
          const isMine = !!(myEmail && senderEmail && senderEmail === myEmail);
          const sentAt = body.sentAt ?? null;
          const text = body.text ?? '';
          const key = `${senderEmail ?? 'unknown'}-${sentAt ?? crypto.randomUUID()}-${text.slice(0, 48)}`;
          setMessages((prev) => [...prev, { key, text, senderEmail, sentAt, isMine }]);
        } catch {
          setError('수신 메시지 형식을 해석하지 못했습니다.');
        }
      });
    };

    client.onStompError = (frame) => {
      setError(frame.headers.message ?? frame.body ?? 'STOMP 연결 오류');
      setConnected(false);
    };

    client.onWebSocketClose = () => {
      setConnected(false);
    };

    clientRef.current = client;
    client.activate();

    return () => {
      void client.deactivate();
      clientRef.current = null;
    };
  }, [chatId]);

  const sendText = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !chatId) return;
      const client = clientRef.current;
      if (!client?.connected) return;
      client.publish({
        destination: '/pub/chat/send',
        body: JSON.stringify({ chatId, text: trimmed }),
      });
    },
    [chatId],
  );

  return { messages, connected, error, sendText };
}
