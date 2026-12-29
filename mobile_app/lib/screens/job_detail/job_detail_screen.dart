import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../models/job_model.dart';
import '../../core/services/api_service.dart';
import '../../core/services/app_state.dart';
import '../../widgets/ai_match_badge.dart';
import '../auth/login_screen.dart';

class JobDetailScreen extends StatefulWidget {
  final JobModel job;

  const JobDetailScreen({super.key, required this.job});

  @override
  State<JobDetailScreen> createState() => _JobDetailScreenState();
}

class _JobDetailScreenState extends State<JobDetailScreen> {
  final _appState = AppState();

  void _showApplyModal() async {
    if (!_appState.isLoggedIn) {
      await Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen()));
      if (!_appState.isLoggedIn) return;
    }
    if (!mounted) return;
    final candidate = _appState.currentUser!;
    final nameController = TextEditingController(text: candidate.name);
    final emailController = TextEditingController(text: candidate.email);
    final phoneController = TextEditingController(text: candidate.phone ?? '');
    final letterController = TextEditingController(
      text: 'Tôi rất quan tâm đến vị trí ${widget.job.title} tại ${widget.job.companyName} và tin rằng kỹ năng của mình hoàn toàn phù hợp.',
    );
    bool isSubmitting = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            final isDark = Theme.of(context).brightness == Brightness.dark;

            return Container(
              padding: EdgeInsets.only(
                bottom: MediaQuery.of(context).viewInsets.bottom + 20,
                top: 20,
                left: 20,
                right: 20,
              ),
              decoration: BoxDecoration(
                color: isDark ? AppColors.surfaceDark : Colors.white,
                borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 40,
                        height: 4,
                        decoration: BoxDecoration(
                          color: AppColors.borderLight,
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'Nộp Hồ Sơ Ứng Tuyển',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      widget.job.title,
                      style: const TextStyle(
                        fontSize: 14,
                        color: AppColors.primary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 16),
                    // Quick CV attachment card
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AppColors.primary.withOpacity(0.06),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppColors.primary.withOpacity(0.2)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.picture_as_pdf, color: AppColors.error, size: 30),
                          const SizedBox(width: 12),
                          const Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'CV_TranTrungNam_AI_Engineer.pdf',
                                  style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                                ),
                                SizedBox(height: 2),
                                Text(
                                  'Hồ sơ đã được AI phân tích tối ưu (95%)',
                                  style: TextStyle(fontSize: 11, color: AppColors.success, fontWeight: FontWeight.w600),
                                ),
                              ],
                            ),
                          ),
                          TextButton(
                            onPressed: () {},
                            child: const Text('Đổi CV', style: TextStyle(fontSize: 12)),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    TextField(
                      controller: nameController,
                      decoration: const InputDecoration(labelText: 'Họ và tên'),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: emailController,
                      decoration: const InputDecoration(labelText: 'Địa chỉ Email'),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: phoneController,
                      decoration: const InputDecoration(labelText: 'Số điện thoại'),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: letterController,
                      maxLines: 3,
                      decoration: const InputDecoration(labelText: 'Thư giới thiệu (Cover Letter)'),
                    ),
                    const SizedBox(height: 20),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: isSubmitting
                            ? null
                            : () async {
                                setModalState(() => isSubmitting = true);
                                final success = await ApiService().applyJob(
                                  jobId: widget.job.id,
                                  jobTitle: widget.job.title,
                                  fullName: nameController.text,
                                  email: emailController.text,
                                  phone: phoneController.text,
                                  coverLetter: letterController.text,
                                  cvUrl: _appState.currentCv?.name,
                                );
                                if (success) _appState.markApplied(widget.job.id);
                                if (mounted) {
                                  Navigator.pop(ctx);
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(
                                      backgroundColor: success ? AppColors.success : AppColors.error,
                                      content: Text(
                                        success
                                            ? 'Ứng tuyển thành công! Nhà tuyển dụng sẽ sớm liên hệ.'
                                            : 'Gửi hồ sơ thất bại, vui lòng thử lại.',
                                      ),
                                    ),
                                  );
                                }
                              },
                        child: isSubmitting
                            ? const SizedBox(
                                height: 20,
                                width: 20,
                                child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                              )
                            : const Text('Xác Nhận Nộp Hồ Sơ Ngay'),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Chi Tiết Việc Làm'),
        actions: [
          IconButton(
            icon: Icon(
              _appState.isFavorite(widget.job.id) ? Icons.favorite : Icons.favorite_border,
              color: _appState.isFavorite(widget.job.id) ? AppColors.primary : null,
            ),
            onPressed: () {
              setState(() => _appState.toggleFavorite(widget.job.id));
              final saved = _appState.isFavorite(widget.job.id);
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  duration: const Duration(seconds: 1),
                  content: Text(saved ? 'Đã thêm vào Yêu thích' : 'Đã bỏ Yêu thích'),
                ),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.share_outlined),
            onPressed: () {},
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Company Banner Card
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: isDark ? AppColors.cardDark : Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: isDark ? AppColors.borderDark : AppColors.borderLight,
                ),
              ),
              child: Row(
                children: [
                  Container(
                    width: 56,
                    height: 56,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [AppColors.primary, AppColors.aiPurple],
                      ),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Center(
                      child: Text(
                        widget.job.companyName.isNotEmpty ? widget.job.companyName[0] : 'V',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 24,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          widget.job.title,
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          widget.job.companyName,
                          style: TextStyle(
                            fontSize: 14,
                            color: isDark ? AppColors.textSecondaryDark : AppColors.textSecondaryLight,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 16),

            // AI Match Assessment Card
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    AppColors.aiPurple.withOpacity(0.12),
                    AppColors.primary.withOpacity(0.08),
                  ],
                ),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppColors.aiPurple.withOpacity(0.35)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Row(
                        children: [
                          Icon(Icons.auto_awesome, color: AppColors.aiPurple, size: 18),
                          SizedBox(width: 8),
                          Text(
                            'Phân Tích Khớp Lệnh AI',
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w800,
                              color: AppColors.aiPurple,
                            ),
                          ),
                        ],
                      ),
                      if (AppState().isLoggedIn)
                        AiMatchBadge(matchScore: widget.job.aiMatchScore),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    AppState().isLoggedIn
                        ? 'Dựa trên hồ sơ của bạn, hệ thống AI xác định bạn đáp ứng ${widget.job.aiMatchScore}% yêu cầu vị trí này (kỹ năng lập trình, kinh nghiệm dự án và vị trí địa lý thuận lợi).'
                        : 'Vui lòng đăng nhập và cập nhật CV để hệ thống AI phân tích mức độ phù hợp của bạn với vị trí này.',
                    style: TextStyle(
                      fontSize: 13,
                      height: 1.4,
                      color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 16),

            // Quick Info Grid
            Row(
              children: [
                Expanded(
                  child: _buildInfoTile(
                    icon: Icons.monetization_on_outlined,
                    iconColor: AppColors.success,
                    title: 'Mức lương',
                    value: widget.job.formattedSalary,
                    isDark: isDark,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _buildInfoTile(
                    icon: Icons.work_outline,
                    iconColor: AppColors.primary,
                    title: 'Hình thức',
                    value: widget.job.employmentType,
                    isDark: isDark,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: _buildInfoTile(
                    icon: Icons.place_outlined,
                    iconColor: AppColors.brandAmber,
                    title: 'Khu vực',
                    value: widget.job.region.isNotEmpty ? widget.job.region : 'Toàn quốc',
                    isDark: isDark,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _buildInfoTile(
                    icon: Icons.people_outline,
                    iconColor: AppColors.aiPurple,
                    title: 'Đã ứng tuyển',
                    value: '${widget.job.applicationsCount} ứng viên',
                    isDark: isDark,
                  ),
                ),
              ],
            ),

            const SizedBox(height: 20),

            // Section: Mô tả công việc
            _buildSectionCard(
              title: 'Mô tả công việc',
              icon: Icons.description_outlined,
              content: widget.job.description,
              isDark: isDark,
            ),

            const SizedBox(height: 16),

            // Section: Yêu cầu ứng viên
            _buildSectionCard(
              title: 'Yêu cầu ứng viên',
              icon: Icons.checklist,
              content: widget.job.requirements,
              isDark: isDark,
            ),

            const SizedBox(height: 16),

            // Section: Quyền lợi
            if (widget.job.benefits.isNotEmpty)
              _buildSectionCard(
                title: 'Quyền lợi được hưởng',
                icon: Icons.card_giftcard,
                content: widget.job.benefits,
                isDark: isDark,
              ),

            const SizedBox(height: 16),

            // Section: Địa chỉ chi tiết
            _buildSectionCard(
              title: 'Địa điểm làm việc',
              icon: Icons.location_on_outlined,
              content: widget.job.location,
              isDark: isDark,
            ),

            const SizedBox(height: 90), // Bottom space for floating bar
          ],
        ),
      ),
      bottomSheet: Container(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
        decoration: BoxDecoration(
          color: isDark ? AppColors.surfaceDark : Colors.white,
          border: Border(top: BorderSide(color: isDark ? AppColors.borderDark : AppColors.borderLight)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.08),
              blurRadius: 10,
              offset: const Offset(0, -3),
            ),
          ],
        ),
        child: SafeArea(
          child: Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: _showApplyModal,
                  icon: const Icon(Icons.send_rounded, size: 18),
                  label: const Text('Ứng Tuyển Ngay'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildInfoTile({
    required IconData icon,
    required Color iconColor,
    required String title,
    required String value,
    required bool isDark,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: isDark ? AppColors.borderDark : AppColors.borderLight),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: iconColor.withOpacity(0.12),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, color: iconColor, size: 18),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    fontSize: 11,
                    color: isDark ? AppColors.textMutedDark : AppColors.textSecondaryLight,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  value,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSectionCard({
    required String title,
    required IconData icon,
    required String content,
    required bool isDark,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: isDark ? AppColors.borderDark : AppColors.borderLight),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 18, color: AppColors.primary),
              const SizedBox(width: 8),
              Text(
                title,
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            content.isNotEmpty ? content : 'Chưa có thông tin chi tiết.',
            style: TextStyle(
              fontSize: 14,
              height: 1.5,
              color: isDark ? AppColors.textSecondaryDark : AppColors.textSecondaryLight,
            ),
          ),
        ],
      ),
    );
  }
}

