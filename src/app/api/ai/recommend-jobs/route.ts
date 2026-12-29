import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { JobModel } from '@/lib/db/models/Job';
import { calculateJobRankingScore, getLiveAiTermsConfig, RecruiterPackageId } from '@/lib/recruiter/packages';

type RequestedProvider = 'auto' | 'gemini' | 'openai';
type UsedProvider = 'gemini' | 'openai' | 'smart-fallback';

interface JobInput {
  id: string;
  title: string;
  companyName?: string;
  location?: string;
  salary?: number;
  employmentType?: string;
  requirements?: string;
  description?: string;
}

interface RecommendationItem {
  jobId: string;
  score: number;
  finalScore?: number;
  reason: string;
}

interface AiAnalysisResult {
  state: 'AI_ACTIVE_REAL_DATA' | 'LOCKED_LOGIN' | 'LOCKED_NO_CV';
  usedProvider: UsedProvider;
  requestedProvider: RequestedProvider;
  modelName: string;
  cvScore: number;
  cvLevel: string;
  cvSummary: string;
  cvStrengths: string[];
  cvImprovements: string[];
  detectedSkills: string[];
  recommendations: RecommendationItem[];
  note?: string;
}

interface ParsedAiResponse {
  cvScore: number;
  cvLevel: string;
  cvSummary: string;
  cvStrengths: string[];
  cvImprovements: string[];
  detectedSkills: string[];
  recommendations: RecommendationItem[];
}

const KNOWN_SKILLS = [
  'React', 'ReactJS', 'Next.js', 'NextJS', 'TypeScript', 'JavaScript', 'Vue', 'Angular',
  'Node.js', 'NodeJS', 'Express', 'NestJS', 'Python', 'FastAPI', 'Django', 'Java', 'Spring Boot',
  'Go', 'Golang', 'C#', '.NET', 'PHP', 'Laravel', 'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis',
  'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'CI/CD', 'DevOps', 'Linux',
  'AI', 'Machine Learning', 'Deep Learning', 'LLM', 'NLP', 'Computer Vision', 'PyTorch', 'TensorFlow',
  'Data', 'Spark', 'Kafka', 'Airflow', 'Power BI', 'Tableau', 'QA', 'Automation', 'Selenium', 'Playwright',
  'UI/UX', 'Figma', 'Flutter', 'React Native', 'Swift', 'Kotlin', 'Scrum', 'Agile',
];

const SYSTEM_PROMPT = `Bạn là Chuyên gia Tuyển dụng & Cố vấn Nghề nghiệp AI cấp cao (AI Job Recommendation Engine).
NGUYÊN TẮC BẮT BUỘC (STRICT GROUNDING):
- Tuyệt đối CHỈ trích xuất và đánh giá dựa trên dữ liệu thực tế có trong CV gốc (tệp PDF/ảnh hoặc văn bản trích xuất) và hồ sơ ứng viên.
- KHÔNG tự suy diễn, bịa đặt kỹ năng, số năm kinh nghiệm, bằng cấp hoặc chứng chỉ không xuất hiện trong CV.
Nhiệm vụ gồm 2 phần bắt buộc:
1. ĐỌC VÀ ĐÁNH GIÁ CV:
   - Đọc kỹ toàn bộ nội dung CV.
   - Chấm điểm chất lượng CV (cvScore: 0-100) theo rubric: Cấu trúc rõ ràng (20đ) + Kỹ năng chuyên môn (30đ) + Kinh nghiệm/Dự án có kết quả cụ thể (35đ) + Học vấn/Chứng chỉ (15đ).
   - Xác định cấp độ thực tế (cvLevel): "Intern", "Fresher", "Junior", "Middle", "Senior", hoặc "Lead".
   - Chỉ ra 2-4 điểm mạnh thực tế từ nội dung CV (cvStrengths) và 2-4 góp ý cụ thể để ứng viên nâng cấp CV (cvImprovements).
2. GỢI Ý VIỆC LÀM CHÍNH XÁC THEO CV:
   - Đối chiếu từng công việc trong danh sách với kỹ năng, kinh nghiệm và định hướng trong CV của ứng viên.
   - Chấm điểm phân hóa rõ ràng (10-99):
     * 90-99: Khớp mạnh kỹ năng cốt lõi, đúng chuyên môn & cấp độ.
     * 75-89: Khớp khá tốt, cùng nhóm ngành, đáp ứng phần lớn yêu cầu.
     * 40-74: Khớp một phần kỹ năng, cần bổ sung thêm kinh nghiệm.
     * < 40: Trái ngành hoặc thiếu hầu hết kỹ năng yêu cầu (sẽ bị hệ thống lọc bỏ).
   - Nêu lý do ngắn gọn, cụ thể bằng tiếng Việt (tối đa 16 từ), chỉ rõ kỹ năng khớp từ CV.
Luôn trả về JSON thuần túy hợp lệ, không markdown.`;

function normalizeParsedResponse(parsed: Record<string, unknown>, defaultSummary: string): ParsedAiResponse {
  const rawScore = Number(parsed.cvScore);
  const cvScore = Number.isFinite(rawScore) ? Math.min(100, Math.max(30, Math.round(rawScore))) : 78;
  const cvLevel = String(parsed.cvLevel || 'Junior');
  const cvSummary = String(parsed.cvSummary || defaultSummary);
  const cvStrengths = Array.isArray(parsed.cvStrengths)
    ? parsed.cvStrengths.slice(0, 4).map(String).filter(Boolean)
    : [];
  const cvImprovements = Array.isArray(parsed.cvImprovements)
    ? parsed.cvImprovements.slice(0, 4).map(String).filter(Boolean)
    : [];
  const detectedSkills = Array.isArray(parsed.detectedSkills)
    ? parsed.detectedSkills.slice(0, 12).map(String).filter(Boolean)
    : [];
  const recommendations: RecommendationItem[] = Array.isArray(parsed.recommendations)
    ? parsed.recommendations
        .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && 'jobId' in r))
        .map((r) => ({
          jobId: String(r.jobId),
          score: Math.min(99, Math.max(30, Math.round(Number(r.score) || 65))),
          reason: String(r.reason || 'Đối chiếu theo kỹ năng và kinh nghiệm trong CV'),
        }))
    : [];

  return {
    cvScore,
    cvLevel,
    cvSummary,
    cvStrengths,
    cvImprovements,
    detectedSkills,
    recommendations,
  };
}

function buildPromptText(
  cvFileName: string,
  cvText: string,
  profile: Record<string, string | undefined>,
  jobs: JobInput[]
): string {
  const compactJobs = jobs.slice(0, 40).map((j) => ({
    id: j.id,
    title: j.title,
    company: j.companyName || '',
    location: j.location || '',
    type: j.employmentType || '',
    salaryMillion: j.salary ? Math.round(j.salary / 1_000_000) : 0,
    requirements: (j.requirements || '').slice(0, 220),
    description: (j.description || '').slice(0, 180),
  }));

  return `Hãy đọc kỹ CV và hồ sơ ứng viên dưới đây, đánh giá chất lượng CV và chấm điểm mức độ phù hợp cho TẤT CẢ công việc trong danh sách.

THÔNG TIN CV & ỨNG VIÊN:
- Tên file CV: ${cvFileName || 'Chưa đặt tên'}
- Chức danh mong muốn: ${profile.title || 'Chưa cập nhật'}
- Khu vực: ${profile.location || 'Chưa cập nhật'}
- Kỹ năng khai báo thêm: ${profile.skills || 'Chưa cập nhật'}
- Kinh nghiệm: ${profile.experience || 'Chưa cập nhật'}
- Học vấn: ${profile.education || 'Chưa cập nhật'}
- Giới thiệu: ${profile.bio || ''}
- Nội dung văn bản trích xuất từ CV:
${(cvText || '(Không có văn bản thuần — hãy đọc trực tiếp từ file PDF đính kèm nếu có)').slice(0, 6000)}

DANH SÁCH CÔNG VIỆC (${compactJobs.length} việc):
${JSON.stringify(compactJobs)}

YÊU CẦU TRẢ VỀ JSON HỢP LỆ THEO ĐÚNG CẤU TRÚC SAU (không markdown, không giải thích thêm):
{
  "cvScore": 82,
  "cvLevel": "Middle",
  "cvSummary": "Tóm tắt 1-2 câu về năng lực cốt lõi, kinh nghiệm nổi bật và định hướng từ CV",
  "cvStrengths": [
    "Điểm mạnh cụ thể 1 rút ra từ CV",
    "Điểm mạnh cụ thể 2 rút ra từ CV"
  ],
  "cvImprovements": [
    "Gợi ý cải thiện CV cụ thể 1",
    "Gợi ý cải thiện CV cụ thể 2"
  ],
  "detectedSkills": ["Kỹ năng 1", "Kỹ năng 2", "Kỹ năng 3"],
  "recommendations": [
    {
      "jobId": "id công việc",
      "score": 95,
      "reason": "Khớp React, TypeScript và 3 năm kinh nghiệm Frontend trong CV"
    }
  ]
}`;
}

const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];

async function callGemini(
  apiKey: string,
  prompt: string,
  cvBase64?: string,
  cvMimeType?: string
): Promise<ParsedAiResponse & { modelUsed: string }> {
  const parts: Array<Record<string, unknown>> = [{ text: prompt }];

  if (cvBase64 && cvMimeType === 'application/pdf') {
    parts.unshift({
      inlineData: {
        mimeType: 'application/pdf',
        data: cvBase64,
      },
    });
  }

  let lastError = 'Gemini API unavailable';

  for (const model of GEMINI_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: SYSTEM_PROMPT }],
            },
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!res.ok) {
        const errBody = await res.text();
        lastError = `Gemini API (${model}) error (${res.status}): ${errBody.slice(0, 200)}`;
        continue;
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        lastError = `Gemini API (${model}) returned empty response`;
        continue;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      return {
        modelUsed: model,
        ...normalizeParsedResponse(parsed, 'Đã đọc và đánh giá CV bằng Google Gemini.'),
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error(lastError);
}

async function callOpenAI(
  apiKey: string,
  prompt: string
): Promise<ParsedAiResponse> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: SYSTEM_PROMPT,
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${errBody.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawText = data?.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new Error('OpenAI API returned empty response');
  }

  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  return normalizeParsedResponse(parsed, 'Đã đọc và đánh giá CV bằng ChatGPT (OpenAI).');
}

function runSmartFallback(
  cvFileName: string,
  cvText: string,
  profile: Record<string, string | undefined>,
  jobs: JobInput[]
): ParsedAiResponse {
  const combinedSource = [
    cvFileName,
    profile.title,
    profile.skills,
    profile.experience,
    profile.education,
    profile.bio,
    cvText,
  ]
    .filter(Boolean)
    .join(' ');

  const lowerSource = combinedSource.toLowerCase();

  const detectedSkills = KNOWN_SKILLS.filter((skill) => {
    const token = skill.toLowerCase();
    return lowerSource.includes(token);
  }).slice(0, 10);

  const userLocation = (profile.location || '').toLowerCase();

  const recommendations: RecommendationItem[] = jobs.map((job) => {
    const jobText = `${job.title} ${job.requirements || ''} ${job.description || ''}`.toLowerCase();
    const jobRequiredSkills = KNOWN_SKILLS.filter((s) => jobText.includes(s.toLowerCase()));
    const matchedSkills = detectedSkills.filter((s) => jobText.includes(s.toLowerCase()));

    const denom = Math.max(2, Math.min(6, jobRequiredSkills.length || 3));
    const skillRatio = Math.min(1, matchedSkills.length / denom);

    const stopWords = new Set(['senior', 'junior', 'middle', 'lead', 'engineer', 'developer', 'kỹ', 'sư', 'lập', 'trình', 'viên', 'chuyên', 'nhân', 'and', 'the', 'for']);
    const titleWords = (profile.title || '')
      .toLowerCase()
      .split(/[\s,/()-]+/)
      .filter((w) => w.length >= 2 && !stopWords.has(w));
    const titleMatches = titleWords.filter((w) => job.title.toLowerCase().includes(w));
    const domainRatio = titleWords.length > 0 ? Math.min(1, titleMatches.length / Math.min(3, titleWords.length)) : 0;

    const locMatch = userLocation && job.location && job.location.toLowerCase().includes(userLocation.split(' ')[0]) ? 1 : 0.45;
    const expPts = matchedSkills.length >= 2 || domainRatio >= 0.5 ? 21 : matchedSkills.length === 1 ? 13 : 7;

    let score = Math.round(skillRatio * 45 + expPts + locMatch * 15 + (matchedSkills.length >= 1 ? 12 : 7) + domainRatio * 10);
    if (matchedSkills.length === 0 && titleMatches.length === 0) {
      score = Math.min(44, score);
    }
    score = Math.min(97, Math.max(28, score));

    let reason = 'Ít trùng khớp kỹ năng cốt lõi trong CV';
    if (matchedSkills.length > 0) {
      reason = `Khớp kỹ năng ${matchedSkills.slice(0, 3).join(', ')} từ CV`;
    } else if (titleMatches.length > 0) {
      reason = `Phù hợp định hướng vị trí ${job.title}`;
    }

    return {
      jobId: job.id,
      score,
      reason,
    };
  });

  const cvScore = Math.min(92, 62 + detectedSkills.length * 4 + (cvText.length > 300 ? 8 : 0));
  const cvLevel = lowerSource.includes('senior') || lowerSource.includes('lead') || lowerSource.includes('5 năm')
    ? 'Senior'
    : lowerSource.includes('3 năm') || lowerSource.includes('4 năm')
      ? 'Middle'
      : 'Junior';

  const cvSummary =
    detectedSkills.length > 0
      ? `Phân tích từ CV "${cvFileName || 'Hồ sơ'}": nổi bật các kỹ năng ${detectedSkills.slice(0, 5).join(', ')}.`
      : `Đã đối chiếu hồ sơ "${cvFileName || 'CV cá nhân'}" với ${jobs.length} vị trí đang mở tuyển.`;

  const cvStrengths = [
    detectedSkills.length > 0
      ? `Thể hiện được ${detectedSkills.length} kỹ năng chuyên môn (${detectedSkills.slice(0, 4).join(', ')})`
      : 'Hồ sơ đã sẵn sàng để đối chiếu với các vị trí đang tuyển',
    cvText.length > 300
      ? 'Nội dung CV có đầy đủ thông tin để trích xuất từ khóa kỹ năng'
      : 'Định dạng file CV gọn nhẹ, dễ tiếp nhận',
  ];

  const cvImprovements = [
    'Bổ sung số liệu cụ thể về kết quả dự án (ví dụ: tăng hiệu suất, số người dùng)',
    'Nêu rõ thời gian và vai trò tại từng dự án hoặc công ty trước đây',
  ];

  return {
    cvScore,
    cvLevel,
    cvSummary,
    cvStrengths,
    cvImprovements,
    detectedSkills,
    recommendations,
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const requestedProvider: RequestedProvider =
      body.provider === 'gemini' || body.provider === 'openai' ? body.provider : 'auto';
    const userEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

    // ── ACCESS GUARDRAIL 1: Yêu cầu đăng nhập ──
    if (!userEmail) {
      return NextResponse.json(
        {
          success: false,
          state: 'LOCKED_LOGIN',
          message: 'LOCKED_LOGIN: Vui lòng đăng nhập tài khoản Ứng viên trước khi phân tích CV bằng AI.',
        },
        { status: 401 }
      );
    }

    let cvFileName: string = String(body.cvFileName || '');
    let cvText: string = String(body.cvText || '');
    let cvBase64: string | undefined = typeof body.cvBase64 === 'string' ? body.cvBase64 : undefined;
    let cvMimeType: string | undefined = typeof body.cvMimeType === 'string' ? body.cvMimeType : undefined;
    let profile: Record<string, string | undefined> = body.profile || {};
    let jobs: JobInput[] = Array.isArray(body.jobs) ? body.jobs : [];
    const jobUrgentMap = new Map<string, boolean>();
    let hasAiConsent = false;

    // ── ĐỌC DỮ LIỆU THẬT TỪ MONGODB (USER CV + AI CONSENT + ACTIVE JOBS) ──
    try {
      await dbConnect();
      const dbUser = await UserModel.findOne({ email: userEmail }).lean();

      if (dbUser) {
        hasAiConsent = Boolean(dbUser.aiConsent?.accepted);
        if (!cvFileName && dbUser.cv?.name) cvFileName = dbUser.cv.name;
        if (!cvText && dbUser.cv?.extractedText) cvText = dbUser.cv.extractedText;
        if (!cvBase64 && dbUser.cv?.base64) cvBase64 = dbUser.cv.base64;
        if (!cvMimeType && dbUser.cv?.mimeType) cvMimeType = dbUser.cv.mimeType;

        profile = {
          title: profile.title || dbUser.title,
          location: profile.location || dbUser.location,
          skills: profile.skills || dbUser.skills,
          experience: profile.experience || dbUser.experience,
          education: profile.education || dbUser.education,
          bio: profile.bio || dbUser.bio,
        };
      }

      // Truy vấn kho JD thật đang mở trong MongoDB
      const dbOpenJobs = await JobModel.find({ status: 'Open' }).limit(40).lean();
      if (dbOpenJobs.length > 0) {
        jobs = dbOpenJobs.map((j: Record<string, unknown>) => {
          const id = String(j._id);
          jobUrgentMap.set(id, Boolean(j.isUrgent));
          return {
            id,
            title: String(j.title || ''),
            companyName: j.companyName ? String(j.companyName) : undefined,
            location: j.location ? String(j.location) : undefined,
            salary: typeof j.salary === 'number' ? j.salary : undefined,
            employmentType: j.employmentType ? String(j.employmentType) : undefined,
            requirements: j.requirements ? String(j.requirements) : undefined,
            description: j.description ? String(j.description) : undefined,
          };
        });
      }
    } catch (dbReadErr) {
      console.warn('[AI Recommend] MongoDB read fallback:', dbReadErr);
    }

    // ── ACCESS GUARDRAIL 1B: Yêu cầu ứng viên đồng ý điều khoản AI (nếu Admin đang bật) ──
    const aiTermsCfg = getLiveAiTermsConfig();
    if (aiTermsCfg.requireAiConsent && !hasAiConsent) {
      return NextResponse.json(
        {
          success: false,
          state: 'LOCKED_NO_AI_CONSENT',
          message:
            `LOCKED_NO_AI_CONSENT: Bạn chưa đồng ý ${aiTermsCfg.title}. Vui lòng xác nhận đồng ý trước khi dùng AI gợi ý việc làm.`,
        },
        { status: 403 }
      );
    }

    // ── ACCESS GUARDRAIL 2: Yêu cầu có CV ──
    if (!cvFileName && !cvText && !cvBase64) {
      return NextResponse.json(
        {
          success: false,
          state: 'LOCKED_NO_CV',
          message: 'LOCKED_NO_CV: Bạn chưa tải CV lên hệ thống. Vui lòng tải CV lên để AI phân tích.',
        },
        { status: 400 }
      );
    }

    if (jobs.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Không có danh sách việc làm để phân tích.' },
        { status: 400 }
      );
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const openaiKey = process.env.OPENAI_API_KEY?.trim();
    const prompt = buildPromptText(cvFileName, cvText, profile, jobs);

    let result: ParsedAiResponse | null = null;
    let usedProvider: UsedProvider = 'smart-fallback';
    let modelName = 'AI Smart Match (Local)';
    let note: string | undefined;

    const tryGemini = async () => {
      if (!geminiKey) return false;
      try {
        const geminiRes = await callGemini(geminiKey, prompt, cvBase64, cvMimeType);
        result = geminiRes;
        usedProvider = 'gemini';
        modelName = `Google Gemini (${geminiRes.modelUsed})`;
        return true;
      } catch (err) {
        console.error('[AI Recommend] Gemini failed:', err);
        note = 'Không thể kết nối Gemini API, hệ thống tự động chuyển phương án dự phòng.';
        return false;
      }
    };

    const tryOpenAI = async () => {
      if (!openaiKey) return false;
      try {
        result = await callOpenAI(openaiKey, prompt);
        usedProvider = 'openai';
        modelName = 'OpenAI ChatGPT (gpt-4o-mini)';
        return true;
      } catch (err) {
        console.error('[AI Recommend] OpenAI failed:', err);
        note = 'Không thể kết nối ChatGPT API, hệ thống tự động chuyển phương án dự phòng.';
        return false;
      }
    };

    if (requestedProvider === 'gemini') {
      const ok = await tryGemini();
      if (!ok && !geminiKey) {
        note = 'Chưa cấu hình GEMINI_API_KEY trong .env.local — đang dùng chế độ phân tích CV cục bộ.';
      }
    } else if (requestedProvider === 'openai') {
      const ok = await tryOpenAI();
      if (!ok && !openaiKey) {
        note = 'Chưa cấu hình OPENAI_API_KEY trong .env.local — đang dùng chế độ phân tích CV cục bộ.';
      }
    } else {
      // Auto mode: prefer Gemini (supports PDF directly), then OpenAI, then Smart Fallback
      const okGemini = await tryGemini();
      if (!okGemini) {
        const okOpenAI = await tryOpenAI();
        if (!okOpenAI && !geminiKey && !openaiKey) {
          note = 'Chưa cấu hình GEMINI_API_KEY / OPENAI_API_KEY trong .env.local — đang dùng phân tích CV thông minh cục bộ.';
        }
      }
    }

    if (!result) {
      result = runSmartFallback(cvFileName, cvText, profile, jobs);
      usedProvider = 'smart-fallback';
      modelName = 'AI Smart Match (Phân tích CV cục bộ)';
    }

    // Lọc bỏ hoàn toàn các JD có AI_Matching_Score < 40% & tính Final_Score theo trọng số gói
    const rankedRecommendations: RecommendationItem[] = result.recommendations
      .filter((rec) => rec.score >= 40)
      .map((rec) => {
        const pkgId: RecruiterPackageId = jobUrgentMap.get(rec.jobId) ? 'VIP_TRIAL_7D' : 'STD_MONTHLY_30D';
        const { finalScore } = calculateJobRankingScore(rec.score, pkgId);
        return {
          ...rec,
          finalScore,
        };
      })
      .sort((a, b) => (b.finalScore ?? b.score) - (a.finalScore ?? a.score));

    const finalNote =
      rankedRecommendations.length === 0
        ? 'Kho việc làm hiện tại chưa có vị trí nào đạt ngưỡng phù hợp (>= 40%) với CV của bạn. Hãy cân nhắc bổ sung thêm kỹ năng liên quan hoặc mở rộng tiêu chí tìm kiếm.'
        : note;

    const payload: AiAnalysisResult = {
      state: 'AI_ACTIVE_REAL_DATA',
      usedProvider,
      requestedProvider,
      modelName,
      cvScore: result.cvScore,
      cvLevel: result.cvLevel,
      cvSummary: result.cvSummary,
      cvStrengths: result.cvStrengths,
      cvImprovements: result.cvImprovements,
      detectedSkills: result.detectedSkills,
      recommendations: rankedRecommendations,
      note: finalNote,
    };

    if (userEmail) {
      try {
        await dbConnect();
        await UserModel.findOneAndUpdate(
          { email: userEmail },
          {
            $set: {
              aiEvaluation: {
                usedProvider,
                modelName,
                cvScore: result.cvScore,
                cvLevel: result.cvLevel,
                cvSummary: result.cvSummary,
                cvStrengths: result.cvStrengths,
                cvImprovements: result.cvImprovements,
                detectedSkills: result.detectedSkills,
                recommendations: rankedRecommendations,
                updatedAt: new Date(),
              },
            },
          }
        );
      } catch (dbErr) {
        console.warn('[AI Recommend] Could not persist aiEvaluation to MongoDB:', dbErr);
      }
    }

    return NextResponse.json({ success: true, data: payload });
  } catch (error) {
    console.error('[AI Recommend] Unexpected error:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi xử lý gợi ý việc làm bằng AI.' },
      { status: 500 }
    );
  }
}
