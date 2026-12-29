'use client';

import React, { useState } from 'react';
import Link from 'next/link';

interface ArticleItem {
  id: string;
  title: string;
  excerpt: string;
  image: string;
  category: string;
  readTime: string;
  content: string[];
}

const ARTICLES: ArticleItem[] = [
  {
    id: 'handbook-1',
    title: 'Hơn 150 Khách mời cùng chuyên gia Nhân sự đi tìm lời giải cho bài toán nhân lực 2026',
    excerpt:
      'Sáng ngày 17/07 vừa qua, sự kiện HR Nexus 2026: Manufacturing Workforce Summit do Cổng Việc Làm tổ chức đã diễn ra bùng nổ, quy tụ hơn 150 chuyên gia hàng đầu trong ngành...',
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&auto=format&fit=crop&q=80',
    category: 'Sự kiện HR',
    readTime: '5 phút đọc',
    content: [
      'Sáng ngày 17/07 vừa qua, sự kiện HR Nexus 2026: Manufacturing Workforce Summit do Cổng Việc Làm tổ chức đã diễn ra bùng nổ, quy tụ hơn 150 chuyên gia hàng đầu trong ngành nhân sự và công nghệ.',
      'Các diễn giả đã cùng nhau thảo luận sâu sắc về bài toán chuyển đổi số nhân sự, ứng dụng công nghệ hiện đại trong tuyển dụng và chiến lược thu hút nhân tài thế hệ mới.',
      'Sự kiện khép lại với nhiều giải pháp thiết thực được đề xuất, mở ra định hướng phát triển bền vững cho cộng đồng doanh nghiệp Việt Nam.'
    ]
  },
  {
    id: 'handbook-2',
    title: 'Làm lại sổ bảo hiểm xã hội bị mất: Hướng dẫn thủ tục online và trực tiếp',
    excerpt:
      'Mất sổ BHXH phải làm gì? Bài viết hướng dẫn chi tiết hồ sơ, thủ tục làm lại sổ BHXH bị mất trực tiếp và online qua VssID, thời gian xử lý, chi phí và các lưu ý...',
    image: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=600&auto=format&fit=crop&q=80',
    category: 'Pháp luật lao động',
    readTime: '4 phút đọc',
    content: [
      'Mất sổ BHXH là rủi ro không ít người lao động gặp phải khi chuyển đổi nơi làm việc hoặc bảo quản hồ sơ.',
      'Theo quy định mới nhất, bạn có thể thực hiện thủ tục xin cấp lại sổ BHXH nhanh chóng thông qua ứng dụng VssID trên điện thoại hoặc nộp hồ sơ tại cơ quan BHXH gần nhất.',
      'Bài viết cung cấp từng bước hướng dẫn chi tiết kèm biểu mẫu mẫu giúp người lao động tiết kiệm thời gian tối đa.'
    ]
  },
  {
    id: 'handbook-3',
    title: 'Trợ cấp mất việc: Có phải ai nghỉ việc cũng được hưởng?',
    excerpt:
      'Trợ cấp mất việc là gì? Cách tính trợ cấp mất việc như thế nào? Hãy cùng Cổng Việc Làm tìm hiểu ngay trong bài viết bên dưới nhé!',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&auto=format&fit=crop&q=80',
    category: 'Quyền lợi người lao động',
    readTime: '6 phút đọc',
    content: [
      'Trợ cấp mất việc làm là khoản trợ cấp doanh nghiệp chi trả cho người lao động đã làm việc thường xuyên từ đủ 12 tháng trở lên bị mất việc làm do thay đổi cơ cấu, công nghệ.',
      'Mức hưởng được tính bằng 01 tháng tiền lương cho mỗi năm làm việc, nhưng thấp nhất bằng 02 tháng tiền lương.',
      'Hiểu rõ điều kiện và cách tính giúp người lao động đảm bảo trọn vẹn quyền lợi hợp pháp của mình khi chấm dứt hợp đồng lao động.'
    ]
  }
];

export const CareerHandbookSection: React.FC = () => {
  const [selectedArticle, setSelectedArticle] = useState<ArticleItem | null>(null);

  return (
    <section className="mt-16 pt-12 border-t border-gray-100 dark:border-slate-800">
      {/* Centered Heading */}
      <div className="text-center mb-10">
        <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight mb-2">
          Cẩm nang nghề nghiệp
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
          Kiến thức chuyên môn, thông tin pháp lý lao động và kinh nghiệm phát triển sự nghiệp
        </p>
      </div>

      {/* 3-Column Article Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {ARTICLES.map((article) => (
          <article
            key={article.id}
            onClick={() => setSelectedArticle(article)}
            className="group bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col justify-between"
          >
            <div>
              {/* Image Container */}
              <div className="relative h-48 w-full overflow-hidden bg-gray-100 dark:bg-slate-800">
                <img
                  src={article.image}
                  alt={article.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-3 py-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-full text-[11px] font-bold text-violet-700 dark:text-violet-300 shadow-sm">
                  {article.category}
                </span>
              </div>

              {/* Card Body */}
              <div className="p-6">
                <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base leading-snug mb-3 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors line-clamp-2">
                  {article.title}
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed line-clamp-3">
                  {article.excerpt}
                </p>
              </div>
            </div>

            {/* Read Time Footer */}
            <div className="px-6 pb-6 pt-0 flex items-center justify-between text-[11px] font-semibold text-gray-400 dark:text-slate-500">
              <span className="flex items-center gap-1">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {article.readTime}
              </span>
              <span className="text-violet-600 dark:text-violet-400 font-bold group-hover:translate-x-1 transition-transform">
                Đọc ngay →
              </span>
            </div>
          </article>
        ))}
      </div>

      {/* Centered Action Button */}
      <div className="text-center">
        <button
          onClick={() => setSelectedArticle(ARTICLES[0])}
          className="px-8 py-3 bg-violet-50 dark:bg-violet-950/60 hover:bg-violet-100 dark:hover:bg-violet-900/60 text-violet-700 dark:text-violet-300 font-extrabold text-xs rounded-2xl border border-violet-200 dark:border-violet-800 transition-all shadow-sm hover:shadow-md"
        >
          Xem thêm cẩm nang nghề nghiệp
        </button>
      </div>

      {/* Article Detail Modal */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 sm:p-8 border border-gray-100 dark:border-slate-800 shadow-2xl space-y-5 animate-scaleUp max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 text-xs font-bold rounded-full">
                {selectedArticle.category} • {selectedArticle.readTime}
              </span>
              <button
                onClick={() => setSelectedArticle(null)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 flex items-center justify-center text-gray-500 hover:text-gray-900 dark:hover:text-white dark:text-white"
              >
                ✕
              </button>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white leading-tight">
              {selectedArticle.title}
            </h2>

            <img
              src={selectedArticle.image}
              alt={selectedArticle.title}
              className="w-full h-56 object-cover rounded-2xl"
            />

            <div className="space-y-3 text-xs sm:text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
              {selectedArticle.content.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>

            <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedArticle(null)}
                className="px-6 py-2.5 bg-violet-600 text-white font-bold text-xs rounded-xl shadow-md"
              >
                Đóng bài viết
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
