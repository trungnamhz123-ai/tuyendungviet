import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../core/services/app_state.dart';
import '../../models/job_model.dart';
import '../../models/app_models.dart';
import '../../models/user_model.dart';
import '../auth/login_screen.dart';
import '../cv_builder/cv_builder_screen.dart';
import '../job_detail/job_detail_screen.dart';
import '../../widgets/job_card.dart';

class AiMatchingScreen extends StatefulWidget {
  const AiMatchingScreen({super.key});

  @override
  State<AiMatchingScreen> createState() => _AiMatchingScreenState();
}

class _AiMatchingScreenState extends State<AiMatchingScreen> {
  final _api = ApiService();
  final _appState = AppState();
  bool _isAnalyzing = false;
  List<JobModel> _matchedJobs = [];
  bool _requireAiConsent = true;
  String _termsVersion = 'v3.4';
  String _termsTitle = 'Điều khoản Sử dụng AI (v3.4)';
  String _termsContent =
      '• Mục đích: Phân tích kỹ năng/kinh nghiệm trong CV để chấm điểm gợi ý việc làm.\n'
      '• Bảo mật: Lọc ẩn SĐT/CCCD khi gửi đối tác AI; không dùng CV của bạn để huấn luyện AI.\n'
      '• Tham khảo: Kết quả chỉ mang tính tham khảo và bạn có thể rút lại đồng ý bất kỳ lúc nào.';
  String _termsFullText = '';
  String _termsCheckboxLabel = 'Tôi đã đọc và đồng ý Điều khoản Sử dụng AI & Bảo vệ Dữ liệu (v3.4)';

  @override
  void initState() {
    super.initState();
    _appState.addListener(_onStateChanged);
    _syncConsent();
  }

  Future<void> _syncConsent() async {
    final gov = await _api.fetchGovernance();
    if (gov['success'] == true && gov['data']?['aiTermsConfig'] is Map) {
      final cfg = gov['data']['aiTermsConfig'] as Map;
      if (mounted) {
        setState(() {
          _requireAiConsent = cfg['requireAiConsent'] != false;
          _termsVersion = (cfg['policyVersion'] ?? 'v3.4').toString();
          _termsTitle = (cfg['title'] ?? _termsTitle).toString();
          _termsContent = (cfg['contentText'] ?? _termsContent).toString();
          _termsFullText = (cfg['fullDocumentText'] ?? '').toString();
          _termsCheckboxLabel = (cfg['checkboxLabel'] ?? _termsCheckboxLabel).toString();
        });
      }
    }
    final user = _appState.currentUser;
    if (user == null) return;
    final accepted = await _api.fetchAiConsent(user.email);
    if (mounted) {
      _appState.setAiConsent(accepted);
    }
  }

  @override
  void dispose() {
    _appState.removeListener(_onStateChanged);
    super.dispose();
  }

  void _onStateChanged() {
    if (mounted) setState(() {});
  }

  void _showCurrentTermsDialog() {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('$_termsTitle ($_termsVersion)', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
        content: SingleChildScrollView(
          child: Text(
            _termsFullText.isNotEmpty ? _termsFullText : _termsContent,
            style: const TextStyle(fontSize: 12.5, height: 1.5),
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Đóng')),
        ],
      ),
    );
  }

  Future<bool> _ensureAiConsent(UserModel user) async {
    if (!_requireAiConsent || _appState.aiConsentAccepted) return true;
    final remoteAccepted = await _api.fetchAiConsent(user.email);
    if (remoteAccepted) {
      _appState.setAiConsent(true);
      return true;
    }
    if (!mounted) return false;

    bool checked = false;
    final confirmed = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(
            _termsTitle,
            style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
          ),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Phiên bản $_termsVersion — Vui lòng xác nhận trước khi quét CV bằng AI:',
                  style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 8),
                Container(
                  constraints: const BoxConstraints(maxHeight: 240),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.grey.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: SingleChildScrollView(
                    child: Text(
                      _termsFullText.isNotEmpty ? _termsFullText : _termsContent,
                      style: const TextStyle(fontSize: 12, height: 1.45),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                  value: checked,
                  onChanged: (v) => setDialogState(() => checked = v ?? false),
                  title: Text(
                    _termsCheckboxLabel,
                    style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700),
                  ),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Để sau'),
            ),
            ElevatedButton(
              onPressed: checked ? () => Navigator.pop(ctx, true) : null,
              child: const Text('Đồng ý & Quét CV'),
            ),
          ],
        ),
      ),
    );

    if (confirmed != true) return false;
    final saved = await _api.updateAiConsent(email: user.email, accepted: true);
    if (saved) {
      _appState.setAiConsent(true);
      return true;
    }
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Không thể lưu xác nhận điều khoản AI lên máy chủ.')),
      );
    }
    return false;
  }

  Future<void> _runAiMatching() async {
    final user = _appState.currentUser;
    if (user == null) {
      await Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen()));
      return;
    }

    final consented = await _ensureAiConsent(user);
    if (!consented) return;

    var cv = _appState.currentCv;
    if (cv == null) {
      // Auto-build CV from user profile if available, or prompt CV Builder
      if (user.skills.isNotEmpty) {
        cv = CvDataModel(
          name: 'CV_${user.name.replaceAll(' ', '_')}.pdf',
          size: '0.32 MB',
          uploadedAt: DateTime.now().toIso8601String(),
          extractedText: '${user.name} - ${user.profession}. Skills: ${user.skills.join(', ')}. ${user.experience ?? ''}',
        );
        _appState.setCv(cv);
      } else {
        await Navigator.push(context, MaterialPageRoute(builder: (_) => const CvBuilderScreen()));
        cv = _appState.currentCv;
        if (cv == null) return;
      }
    }

    setState(() => _isAnalyzing = true);
    final jobs = await _api.fetchJobs();
    final res = await _api.recommendJobs(email: user.email, cv: cv, user: user, jobs: jobs);

    if (!mounted) return;
    if (res != null) {
      _appState.setAiResult(res);
      final sorted = jobs
          .where((j) => (res.jobScores[j.id] ?? 0) >= 40)
          .map((j) => JobModel(
                id: j.id,
                title: j.title,
                companyName: j.companyName,
                location: j.location,
                region: j.region,
                employmentType: j.employmentType,
                salary: j.salary,
                description: j.description,
                requirements: j.requirements,
                benefits: j.benefits,
                deadline: j.deadline,
                status: j.status,
                applicationsCount: j.applicationsCount,
                isUrgent: j.isUrgent,
                isImmediate: j.isImmediate,
                aiMatchScore: res.jobScores[j.id] ?? j.aiMatchScore,
              ))
          .toList()
        ..sort((a, b) => b.aiMatchScore.compareTo(a.aiMatchScore));

      setState(() {
        _matchedJobs = sorted.isNotEmpty ? sorted : jobs.take(6).toList();
        _isAnalyzing = false;
      });
    } else {
      setState(() {
        _matchedJobs = jobs.take(6).toList();
        _isAnalyzing = false;
      });
    }
  }

  Future<void> _openMockInterview() async {
    final user = _appState.currentUser;
    if (user == null) {
      await Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen()));
      return;
    }

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _MockInterviewSheet(
        candidateName: user.name,
        jobTitle: _matchedJobs.isNotEmpty ? _matchedJobs.first.title : (user.profession ?? 'Kỹ sư Phần mềm'),
        skills: _appState.aiResult?.detectedSkills ?? user.skills,
        cvText: _appState.currentCv?.extractedText ?? '',
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = _appState.currentUser;
    final ai = _appState.aiResult;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Gợi Ý Việc Làm AI'),
        actions: [
          IconButton(
            tooltip: 'Tạo / Sửa CV ATS',
            icon: const Icon(Icons.description_outlined),
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CvBuilderScreen())),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [AppColors.primary, AppColors.aiPink]),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  user == null ? 'Chưa đăng nhập' : 'Xin chào, ${user.name}',
                  style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 6),
                Text(
                  _appState.currentCv != null
                      ? 'CV đang dùng: ${_appState.currentCv!.name}'
                      : 'Hãy tạo hoặc đồng bộ CV để AI phân tích và chấm điểm mức độ phù hợp.',
                  style: const TextStyle(color: Colors.white70, fontSize: 12),
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: _isAnalyzing ? null : _runAiMatching,
                        style: ElevatedButton.styleFrom(backgroundColor: Colors.white, foregroundColor: AppColors.primary),
                        icon: _isAnalyzing
                            ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                            : const Icon(Icons.auto_awesome, size: 18),
                        label: Text(_isAnalyzing ? 'Đang quét CV...' : 'Quét việc làm AI'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    ElevatedButton.icon(
                      onPressed: _openMockInterview,
                      style: ElevatedButton.styleFrom(backgroundColor: Colors.black26, foregroundColor: Colors.white),
                      icon: const Icon(Icons.mic, size: 18),
                      label: const Text('Phỏng vấn AI'),
                    ),
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: _appState.aiConsentAccepted
                  ? AppColors.success.withValues(alpha: 0.1)
                  : AppColors.warning.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: _appState.aiConsentAccepted
                    ? AppColors.success.withValues(alpha: 0.35)
                    : AppColors.warning.withValues(alpha: 0.4),
              ),
            ),
            child: Row(
              children: [
                Icon(
                  _appState.aiConsentAccepted ? Icons.verified_user : Icons.gpp_maybe_outlined,
                  size: 18,
                  color: _appState.aiConsentAccepted ? AppColors.success : AppColors.warning,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    _appState.aiConsentAccepted
                        ? 'Đã đồng ý Điều khoản AI (v3.4)'
                        : 'Chưa đồng ý Điều khoản AI — cần xác nhận trước khi quét CV',
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                  ),
                ),
                if (user != null && _appState.aiConsentAccepted) ...[
                  TextButton(
                    onPressed: _showCurrentTermsDialog,
                    child: const Text('Xem', style: TextStyle(fontSize: 12)),
                  ),
                  TextButton(
                    onPressed: () async {
                      await _api.updateAiConsent(email: user.email, accepted: false);
                      _appState.setAiConsent(false);
                      if (mounted) setState(() => _matchedJobs = []);
                    },
                    child: const Text('Rút lại', style: TextStyle(fontSize: 12, color: AppColors.error)),
                  ),
                ] else
                  TextButton(
                    onPressed: _showCurrentTermsDialog,
                    child: const Text('Xem', style: TextStyle(fontSize: 12)),
                  ),
              ],
            ),
          ),

          if (ai != null) ...[
            const SizedBox(height: 14),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text('ATS Score: ${ai.cvScore}/100', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: AppColors.primary)),
                        const SizedBox(width: 8),
                        Chip(label: Text(ai.cvLevel, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold))),
                        const Spacer(),
                        Text(ai.usedProvider, style: const TextStyle(fontSize: 11, color: AppColors.textSecondaryLight)),
                      ],
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'Công thức: Kỹ năng 45% • Kinh nghiệm 25% • Địa điểm 15% • Lương 15%',
                      style: TextStyle(fontSize: 11, color: AppColors.textSecondaryLight),
                    ),
                    if (ai.cvSummary.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      Text(ai.cvSummary, style: const TextStyle(fontSize: 13)),
                    ],
                    if (ai.detectedSkills.isNotEmpty) ...[
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: ai.detectedSkills.map((s) => Chip(label: Text(s, style: const TextStyle(fontSize: 11)))).toList(),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ],

          const SizedBox(height: 16),
          Text(
            _matchedJobs.isEmpty ? 'Bấm "Quét việc làm AI" để xem đề xuất phù hợp' : 'Danh sách việc làm phù hợp (${_matchedJobs.length})',
            style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
          ),
          const SizedBox(height: 10),
          ..._matchedJobs.map(
            (job) => Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: JobCard(
                job: job,
                isSaved: _appState.isFavorite(job.id),
                onBookmarkToggle: (_) => _appState.toggleFavorite(job.id),
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => JobDetailScreen(job: job))),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _MockInterviewSheet extends StatefulWidget {
  final String candidateName;
  final String jobTitle;
  final List<String> skills;
  final String cvText;

  const _MockInterviewSheet({
    required this.candidateName,
    required this.jobTitle,
    required this.skills,
    required this.cvText,
  });

  @override
  State<_MockInterviewSheet> createState() => _MockInterviewSheetState();
}

class _MockInterviewSheetState extends State<_MockInterviewSheet> {
  final _api = ApiService();
  bool _loadingQ = true;
  bool _evaluating = false;
  List<String> _questions = [];
  final Map<int, TextEditingController> _ctrls = {};
  Map<String, dynamic>? _evalResult;

  @override
  void initState() {
    super.initState();
    _loadQuestions();
  }

  Future<void> _loadQuestions() async {
    setState(() => _loadingQ = true);
    final qs = await _api.generateMockInterviewQuestions(
      candidateName: widget.candidateName,
      jobTitle: widget.jobTitle,
      detectedSkills: widget.skills,
      cvText: widget.cvText,
    );
    if (!mounted) return;
    setState(() {
      _questions = qs;
      for (var i = 0; i < qs.length; i++) {
        _ctrls[i] = TextEditingController();
      }
      _loadingQ = false;
    });
  }

  Future<void> _evaluate() async {
    final answers = List.generate(
      _questions.length,
      (i) => {'question': _questions[i], 'answer': _ctrls[i]?.text ?? ''},
    );
    if (answers.every((a) => (a['answer'] ?? '').trim().isEmpty)) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Vui lòng nhập ít nhất 1 câu trả lời.')));
      return;
    }
    setState(() => _evaluating = true);
    final res = await _api.evaluateMockInterview(
      jobTitle: widget.jobTitle,
      detectedSkills: widget.skills,
      answers: answers,
    );
    if (!mounted) return;
    setState(() {
      _evaluating = false;
      _evalResult = res;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: MediaQuery.of(context).size.height * 0.85,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Theme.of(context).scaffoldBackgroundColor,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Column(
        children: [
          Row(
            children: [
              const Expanded(
                child: Text('🎙️ Phỏng Vấn Thử AI (STAR)', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
              ),
              IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.close)),
            ],
          ),
          const Divider(),
          Expanded(
            child: _loadingQ
                ? const Center(child: CircularProgressIndicator())
                : ListView(
                    children: [
                      ...List.generate(_questions.length, (i) {
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Câu ${i + 1}: ${_questions[i]}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                              const SizedBox(height: 6),
                              TextField(
                                controller: _ctrls[i],
                                maxLines: 2,
                                decoration: const InputDecoration(hintText: 'Nhập câu trả lời theo STAR...'),
                              ),
                            ],
                          ),
                        );
                      }),
                      if (_evalResult != null && _evalResult!['items'] is List) ...[
                        const Divider(),
                        Text(
                          'Điểm TB: ${_evalResult!['overallScore']}/100',
                          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: AppColors.success),
                        ),
                        Text(_evalResult!['summary']?.toString() ?? '', style: const TextStyle(fontSize: 12)),
                        const SizedBox(height: 8),
                        ...(_evalResult!['items'] as List).asMap().entries.map((entry) {
                          final idx = entry.key;
                          final item = entry.value as Map<String, dynamic>;
                          final isUnanswered = item['status'] == 'unanswered' || item['score'] == null;
                          return Card(
                            margin: const EdgeInsets.only(bottom: 8),
                            child: Padding(
                              padding: const EdgeInsets.all(10),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Text('Câu ${idx + 1}', style: const TextStyle(fontWeight: FontWeight.bold)),
                                      Text(
                                        isUnanswered ? 'Chưa trả lời' : '${item['score']}/100',
                                        style: TextStyle(
                                          fontWeight: FontWeight.bold,
                                          color: isUnanswered ? AppColors.textSecondaryLight : AppColors.primary,
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 4),
                                  Text('Điểm mạnh: ${item['strength']}', style: const TextStyle(fontSize: 12)),
                                  Text('Gợi ý: ${item['suggestion']}', style: const TextStyle(fontSize: 12, color: AppColors.warning)),
                                ],
                              ),
                            ),
                          );
                        }),
                      ],
                    ],
                  ),
          ),
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: _evaluating || _loadingQ ? null : _evaluate,
              child: Text(_evaluating ? 'AI đang chấm điểm...' : '✨ Chấm điểm bằng AI'),
            ),
          ),
        ],
      ),
    );
  }
}
