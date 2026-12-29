import { subscribe } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Gửi ping chào mừng đầu tiên để thiết lập kết nối SSE
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'CONNECTED' })}\n\n`));

      // Đăng ký nhận thông báo mới từ store
      const unsubscribe = subscribe((notif) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(notif)}\n\n`));
        } catch (e) {
          unsubscribe();
        }
      });

      // Keep-alive heartbeat mỗi 25s
      const keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          clearInterval(keepAlive);
          unsubscribe();
        }
      }, 25000);

      // Khi client đóng kết nối (ví dụ đổi trang hoặc tắt tab)
      request.signal.addEventListener('abort', () => {
        clearInterval(keepAlive);
        unsubscribe();
        try {
          controller.close();
        } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
    },
  });
}

