import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

type GeneratePayload = {
  action: 'generate';
  candidateName?: string;
  jobTitle?: string;
  jobRequirements?: string;
  detectedSkills?: string[];
  cvText?: string;
};

type AnswerItem = {
  question: string;
  answer: string;
};

type EvaluatePayload = {
  action: 'evaluate';
  jobTitle?: string;
  detectedSkills?: string[];
  answers: AnswerItem[];
};

type MockInterviewPayload = GeneratePayload | EvaluatePayload;

type QuestionEval = {
  question: string;
  score: number | null;
  status: 'answered' | 'unanswered';
  strength: string;
  suggestion: string;
};

type EvaluationResult = {
  overallScore: number;
  answeredCount: number;
  totalQuestions: number;
  summary: string;
  items: QuestionEval[];
  source: 'gemini' | 'fallback';
};

async function callGeminiJson<T>(prompt: string): Promise<T | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== 'string' || !text.trim()) return null;

    const cleaned = text.replace(/^```json\s*|\s*```$/g, '').trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

function buildFallbackQuestions(payload: GeneratePayload): string[] {
  const skills = (payload.detectedSkills || []).filter(Boolean);
  const mainSkill = skills[0] || 'chuyên môn chính';
  const secondSkill = skills[1] || 'công nghệ trong CV';
  const targetRole = payload.jobTitle?.trim() || 'vị trí mục tiêu';

  return [
    `Hãy giới thiệu ngắn gọn một dự án thực tế nổi bật nhất phù hợp với vị trí ${targetRole} và vai trò kỹ thuật trực tiếp của bạn?`,
    `Với kỹ năng ${mainSkill}, bạn đã từng xử lý bài toán hiệu năng, tối ưu hoặc lỗi phức tạp nào? Hãy nêu rõ cách tiếp cận và kết quả.`,
    `Khi làm việc với ${secondSkill}, bạn đảm bảo chất lượng mã nguồn, khả năng mở rộng và xử lý edge-case như thế nào?`,
    `Nếu yêu cầu sản phẩm thay đổi gấp sát deadline, bạn phối hợp với PM/team ra sao để vừa giữ tiến độ vừa không phát sinh nợ kỹ thuật lớn?`,
    `Mục tiêu phát triển nghề nghiệp của bạn trong 1–2 năm tới đối với vị trí ${targetRole} là gì?`,
  ];
}

function buildFallbackEvaluation(answers: AnswerItem[], jobTitle?: string): EvaluationResult {
  const items: QuestionEval[] = answers.map((item) => {
    const text = (item.answer || '').trim();
    if (!text) {
      return {
        question: item.question,
        score: null,
        status: 'unanswered',
        strength: 'Chưa có nội dung trả lời cho câu hỏi này.',
        suggestion: 'Gợi ý: trả lời 2–3 câu theo cấu trúc STAR (Bối cảnh – Nhiệm vụ – Hành động – Kết quả) để AI chấm điểm.',
      };
    }

    const wordCount = text.split(/\s+/).length;
    const hasMetrics = /\d+|%|ms|giây|user|lượt|tăng|giảm/i.test(text);
    const hasAction = /thiết kế|xây dựng|tối ưu|triển khai|giải quyết|phối hợp|refactor|debug/i.test(text);

    let score = 35;
    if (wordCount >= 12) score += 20;
    if (wordCount >= 30) score += 15;
    if (hasAction) score += 15;
    if (hasMetrics) score += 15;
    score = Math.min(95, score);

    const strength = hasMetrics
      ? 'Câu trả lời có số liệu/kết quả cụ thể giúp tăng độ tin cậy.'
      : hasAction
        ? 'Thể hiện được hành động trực tiếp và tư duy giải quyết vấn đề.'
        : 'Đã nêu được ý chính phù hợp với câu hỏi.';

    const suggestion =
      wordCount < 20
        ? 'Nên mở rộng thêm bối cảnh dự án và kết quả đo lường được (%, thời gian, quy mô).'
        : hasMetrics
          ? 'Có thể bổ sung thêm bài học rút ra hoặc trade-off kỹ thuật để câu trả lời sắc nét hơn.'
          : 'Hãy bổ sung con số cụ thể (ví dụ: giảm 30% thời gian tải, phục vụ 10k request) để thuyết phục nhà tuyển dụng.';

    return {
      question: item.question,
      score,
      status: 'answered',
      strength,
      suggestion,
    };
  });

  const answeredItems = items.filter((item) => item.status === 'answered' && typeof item.score === 'number');
  const avg = answeredItems.length
    ? Math.round(answeredItems.reduce((sum, item) => sum + (item.score || 0), 0) / answeredItems.length)
    : 0;

  const summary =
    answeredItems.length === 0
      ? 'Bạn chưa nhập câu trả lời nào.'
      : avg >= 80
        ? `Phần trả lời của bạn rất tốt cho vị trí ${jobTitle || 'ứng tuyển'} (${answeredItems.length}/${items.length} câu đã trả lời), cấu trúc rõ ràng và có chiều sâu.`
        : avg >= 60
          ? `Câu trả lời ở mức khá cho vị trí ${jobTitle || 'ứng tuyển'} (${answeredItems.length}/${items.length} câu đã trả lời). Nên bổ sung thêm số liệu kết quả theo STAR.`
          : `Đã chấm ${answeredItems.length}/${items.length} câu. Bạn nên mở rộng bối cảnh, hành động kỹ thuật và kết quả đo lường cụ thể hơn.`;

  return {
    overallScore: avg,
    answeredCount: answeredItems.length,
    totalQuestions: items.length,
    summary,
    items,
    source: 'fallback',
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as MockInterviewPayload;

    if (!body || !('action' in body)) {
      return NextResponse.json({ error: 'Thiếu tham số action.' }, { status: 400 });
    }

    if (body.action === 'generate') {
      const skillsText = (body.detectedSkills || []).slice(0, 8).join(', ') || 'Không rõ';
      const cvSnippet = (body.cvText || '').slice(0, 1800);
      const reqSnippet = (body.jobRequirements || '').slice(0, 1000);

      const prompt = [
        'Bạn là chuyên gia tuyển dụng kỹ thuật tại Việt Nam.',
        `Hãy tạo đúng 5 câu hỏi phỏng vấn thực tế bằng tiếng Việt cho ứng viên "${body.candidateName || 'Ứng viên'}".`,
        `Vị trí mục tiêu: ${body.jobTitle || 'Kỹ sư phần mềm / IT'}.`,
        `Kỹ năng từ CV: ${skillsText}.`,
        reqSnippet ? `Yêu cầu công việc: ${reqSnippet}` : '',
        cvSnippet ? `Tóm tắt CV: ${cvSnippet}` : '',
        'Trả về JSON đúng định dạng: { "questions": ["câu 1", "câu 2", "câu 3", "câu 4", "câu 5"] }.',
      ]
        .filter(Boolean)
        .join('\n');

      const aiData = await callGeminiJson<{ questions?: string[] }>(prompt);
      const questions =
        Array.isArray(aiData?.questions) && aiData.questions.length >= 3
          ? aiData.questions.slice(0, 5).map((q) => String(q).trim()).filter(Boolean)
          : buildFallbackQuestions(body);

      return NextResponse.json({
        questions,
        source: aiData?.questions?.length ? 'gemini' : 'fallback',
      });
    }

    if (body.action === 'evaluate') {
      const answers = Array.isArray(body.answers) ? body.answers.slice(0, 5) : [];
      if (answers.length === 0) {
        return NextResponse.json({ error: 'Vui lòng gửi ít nhất 1 câu trả lời.' }, { status: 400 });
      }

      const qaText = answers
        .map((a, idx) => `Câu ${idx + 1}: ${a.question}\nTrả lời: ${a.answer?.trim() || '(Bỏ trống)'}`)
        .join('\n\n');

      const prompt = [
        'Bạn là hội đồng phỏng vấn chuyên môn tại Việt Nam.',
        `Hãy chấm điểm và nhận xét câu trả lời cho vị trí: ${body.jobTitle || 'Vị trí ứng tuyển'}.`,
        `Kỹ năng liên quan: ${(body.detectedSkills || []).slice(0, 8).join(', ') || 'Chung'}.`,
        'Dữ liệu hỏi đáp:',
        qaText,
        'Trả về JSON đúng định dạng:',
        '{ "overallScore": number (0-100), "summary": "nhận xét tổng quan ngắn gọn", "items": [{ "question": "...", "score": number (0-100), "strength": "điểm mạnh", "suggestion": "gợi ý cải thiện" }] }',
      ].join('\n');

      const aiData = await callGeminiJson<{
        overallScore?: number;
        summary?: string;
        items?: QuestionEval[];
      }>(prompt);

      if (
        aiData &&
        typeof aiData.overallScore === 'number' &&
        typeof aiData.summary === 'string' &&
        Array.isArray(aiData.items) &&
        aiData.items.length > 0
      ) {
        const normalizedItems: QuestionEval[] = answers.map((ans, idx) => {
          const hasAnswer = Boolean(ans.answer?.trim());
          const item = aiData.items?.[idx];
          if (!hasAnswer) {
            return {
              question: ans.question,
              score: null,
              status: 'unanswered',
              strength: 'Chưa có nội dung trả lời cho câu hỏi này.',
              suggestion: 'Gợi ý: trả lời 2–3 câu theo cấu trúc STAR (Bối cảnh – Nhiệm vụ – Hành động – Kết quả) để AI chấm điểm.',
            };
          }
          return {
            question: item?.question || ans.question,
            score: Math.max(0, Math.min(100, Math.round(Number(item?.score) || 0))),
            status: 'answered',
            strength: item?.strength || 'Đã trả lời đúng trọng tâm.',
            suggestion: item?.suggestion || 'Có thể bổ sung thêm ví dụ thực tế.',
          };
        });
        const answeredOnly = normalizedItems.filter((i) => i.status === 'answered' && typeof i.score === 'number');
        const computedOverall = answeredOnly.length
          ? Math.round(answeredOnly.reduce((s, i) => s + (i.score || 0), 0) / answeredOnly.length)
          : 0;

        return NextResponse.json({
          overallScore: computedOverall,
          answeredCount: answeredOnly.length,
          totalQuestions: normalizedItems.length,
          summary: aiData.summary,
          items: normalizedItems,
          source: 'gemini',
        } satisfies EvaluationResult);
      }

      return NextResponse.json(buildFallbackEvaluation(answers, body.jobTitle));
    }

    return NextResponse.json({ error: 'Hành động không hợp lệ.' }, { status: 400 });
  } catch (error) {
    console.error('Mock interview API error:', error);
    return NextResponse.json(
      { error: 'Không thể xử lý yêu cầu phỏng vấn AI lúc này.' },
      { status: 500 }
    );
  }
}
