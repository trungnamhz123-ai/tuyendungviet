import { NextResponse } from 'next/server';
import { listVipTransactions, getUserVipSummary } from '@/lib/vip/transactionsStore';

export const dynamic = 'force-dynamic';

interface CandidateInput {
  id: string;
  name: string;
  email?: string;
  jobTitle?: string;
  aiScore?: number;
  cvName?: string;
  skills?: string[];
  experience?: string;
  coverLetter?: string;
}

interface ComparisonRow {
  id: string;
  name: string;
  jobTitle: string;
  fitScore: number;
  coreSkills: string[];
  practicalExperience: string;
  weaknessesToNote: string;
  deepInterviewQuestions: string[];
}

interface ComparisonResponse {
  summary: string;
  recommendedCandidateName: string;
  rows: ComparisonRow[];
  source: 'gemini' | 'fallback';
}

function buildFallbackComparison(candidates: CandidateInput[]): ComparisonResponse {
  const rows: ComparisonRow[] = candidates.map((c, idx) => {
    const score = typeof c.aiScore === 'number' && c.aiScore > 0 ? Math.min(98, Math.round(c.aiScore)) : Math.max(68, 88 - idx * 5);
    const skills =
      c.skills && c.skills.length > 0
        ? c.skills.slice(0, 4)
        : ['Chuyên môn đúng vị trí', 'Giải quyết vấn đề', 'Làm việc nhóm'];
    const exp =
      c.experience?.trim() ||
      (c.cvName ? `Đã nộp hồ sơ ${c.cvName} cho vị trí ${c.jobTitle || 'ứng tuyển'}` : 'Có nền tảng chuyên môn phù hợp mô tả công việc.');
    const weakness =
      score >= 85
        ? 'Cần kiểm tra sâu khả năng xử lý áp lực deadline thực tế và mức độ phù hợp văn hóa đội ngũ.'
        : 'Cần xác minh kinh nghiệm triển khai dự án thực tế ở quy mô lớn và kỹ năng chuyên sâu còn thiếu trong CV.';

    return {
      id: c.id,
      name: c.name,
      jobTitle: c.jobTitle || 'Vị trí ứng tuyển',
      fitScore: score,
      coreSkills: skills,
      practicalExperience: exp,
      weaknessesToNote: weakness,
      deepInterviewQuestions: [
        `Dựa trên hồ sơ của ${c.name}, hãy mô tả chi tiết một dự án phức tạp nhất bạn từng phụ trách liên quan đến ${skills[0] || 'chuyên môn chính'} và vai trò cụ thể của bạn?`,
        `Trong quá trình làm việc thực tế, bạn đã từng xử lý sự cố kỹ thuật hoặc bất đồng quan điểm với team như thế nào? Kết quả đo lường ra sao?`,
        `Nếu được nhận vào vị trí ${c.jobTitle || 'này'}, 30 ngày đầu tiên bạn sẽ ưu tiên cải thiện hoặc đóng góp hạng mục gì trước tiên?`,
      ],
    };
  });

  const sorted = [...rows].sort((a, b) => b.fitScore - a.fitScore);
  const top = sorted[0];

  return {
    summary: `Trong ${rows.length} ứng viên được đối chiếu, ${top.name} đang có mức độ phù hợp cao nhất (${top.fitScore}/100) nhờ nền tảng kỹ năng sát với yêu cầu vị trí ${top.jobTitle}. Khuyến nghị phỏng vấn sâu ${top.name} và đối chiếu thêm các điểm lưu ý của những ứng viên còn lại trước khi ra quyết định.`,
    recommendedCandidateName: top.name,
    rows,
    source: 'fallback',
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userEmail = String(body?.userEmail || '').trim().toLowerCase();

    if (!userEmail) {
      return NextResponse.json(
        {
          success: false,
          code: 'VIP_REQUIRED',
          message: 'Tính năng Ma trận so sánh AI chỉ dành cho Nhà tuyển dụng đã đăng nhập và có gói VIP đang hiệu lực.',
        },
        { status: 403 }
      );
    }

    const { transactions } = await listVipTransactions();
    const vipSummary = getUserVipSummary(userEmail, transactions);
    if (!vipSummary.hasActiveVip) {
      return NextResponse.json(
        {
          success: false,
          code: 'VIP_REQUIRED',
          message: 'Tính năng Ma trận so sánh AI chỉ dành cho Nhà tuyển dụng đã mua gói VIP đang còn hiệu lực. Vui lòng nâng cấp gói VIP Doanh nghiệp.',
        },
        { status: 403 }
      );
    }

    const candidates: CandidateInput[] = Array.isArray(body?.candidates) ? body.candidates : [];

    if (candidates.length < 2 || candidates.length > 5) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng chọn từ 2 đến 5 ứng viên (khuyến nghị 3–5 ứng viên) để AI so sánh.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (apiKey) {
      try {
        const prompt = `Bạn là Chuyên gia Tuyển dụng & Đánh giá Nhân sự cấp cao.
Hãy phân tích và so sánh ${candidates.length} ứng viên sau đây để giúp Nhà tuyển dụng ra quyết định.

Danh sách ứng viên:
${candidates
  .map(
    (c, i) => `${i + 1}. ID: ${c.id} | Tên: ${c.name} | Vị trí: ${c.jobTitle || 'N/A'} | Điểm AI hiện có: ${c.aiScore ?? 'N/A'} | CV: ${c.cvName || 'N/A'} | Kỹ năng: ${(c.skills || []).join(', ') || 'Chưa liệt kê'} | Kinh nghiệm/Thư giới thiệu: ${c.experience || c.coverLetter || 'Không có'}`
  )
  .join('\n')}

Trả về JSON thuần theo đúng schema sau (không kèm markdown):
{
  "summary": "Nhận xét tổng quan so sánh và đề xuất ứng viên sáng giá nhất (2-3 câu tiếng Việt).",
  "recommendedCandidateName": "Tên ứng viên phù hợp nhất",
  "rows": [
    {
      "id": "ID ứng viên đúng như input",
      "name": "Tên ứng viên",
      "jobTitle": "Vị trí ứng tuyển",
      "fitScore": 85,
      "coreSkills": ["Kỹ năng 1", "Kỹ năng 2", "Kỹ năng 3"],
      "practicalExperience": "Tóm tắt kinh nghiệm thực tế nổi bật (1-2 câu)",
      "weaknessesToNote": "Điểm yếu hoặc rủi ro cần kiểm chứng khi phỏng vấn (1-2 câu)",
      "deepInterviewQuestions": [
        "Câu hỏi chuyên sâu 1 dành riêng cho ứng viên này",
        "Câu hỏi chuyên sâu 2 về tình huống thực tế",
        "Câu hỏi chuyên sâu 3 kiểm chứng điểm yếu/khoảng trống"
      ]
    }
  ]
}`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.35,
                responseMimeType: 'application/json',
              },
            }),
          }
        );

        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (typeof text === 'string' && text.trim()) {
            const parsed = JSON.parse(text.replace(/^```json\s*|\s*```$/g, '').trim()) as Omit<
              ComparisonResponse,
              'source'
            >;
            if (Array.isArray(parsed?.rows) && parsed.rows.length > 0) {
              return NextResponse.json({
                success: true,
                data: {
                  ...parsed,
                  source: 'gemini',
                },
              });
            }
          }
        }
      } catch {
        // Fallback below
      }
    }

    return NextResponse.json({
      success: true,
      data: buildFallbackComparison(candidates),
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Không thể tạo ma trận so sánh ứng viên lúc này.' },
      { status: 500 }
    );
  }
}
