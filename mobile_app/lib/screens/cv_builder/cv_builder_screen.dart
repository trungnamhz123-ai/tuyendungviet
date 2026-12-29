import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../core/services/app_state.dart';
import '../../models/app_models.dart';

class CvBuilderScreen extends StatefulWidget {
  const CvBuilderScreen({super.key});

  @override
  State<CvBuilderScreen> createState() => _CvBuilderScreenState();
}

class _CvBuilderScreenState extends State<CvBuilderScreen> {
  final _api = ApiService();
  final _appState = AppState();

  final _nameCtrl = TextEditingController();
  final _titleCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _locationCtrl = TextEditingController();
  final _skillsCtrl = TextEditingController();
  final _expCtrl = TextEditingController();
  final _eduCtrl = TextEditingController();
  final _bioCtrl = TextEditingController();

  bool _saving = false;
  bool _previewMode = false;

  @override
  void initState() {
    super.initState();
    final u = _appState.currentUser;
    _nameCtrl.text = u?.name ?? 'Trần Trung Nam';
    _titleCtrl.text = u?.profession ?? 'Senior Fullstack & AI Engineer';
    _phoneCtrl.text = u?.phone ?? '0912 345 678';
    _locationCtrl.text = u?.location ?? 'Hà Nội';
    _skillsCtrl.text = (u != null && u.skills.isNotEmpty)
        ? u.skills.join(', ')
        : 'TypeScript, React, Next.js 14, Flutter, Python, MongoDB, Docker';
    _expCtrl.text = (u?.experience?.isNotEmpty == true)
        ? u!.experience!
        : '4 năm kinh nghiệm xây dựng hệ thống Web, Mobile & AI Matching';
    _eduCtrl.text = (u?.education?.isNotEmpty == true)
        ? u!.education!
        : 'Kỹ sư Công nghệ Thông tin';
    _bioCtrl.text = (u?.bio?.isNotEmpty == true)
        ? u!.bio!
        : 'Kỹ sư phần mềm định hướng phát triển sản phẩm ứng dụng AI và tối ưu trải nghiệm người dùng.';
  }

  Future<void> _saveCv() async {
    final user = _appState.currentUser;
    if (user == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Vui lòng đăng nhập để lưu CV lên hệ thống.')));
      return;
    }

    setState(() => _saving = true);
    final extractedText = [
      '${_nameCtrl.text} - ${_titleCtrl.text}',
      'Khu vực: ${_locationCtrl.text} | SĐT: ${_phoneCtrl.text}',
      'Kỹ năng: ${_skillsCtrl.text}',
      'Kinh nghiệm: ${_expCtrl.text}',
      'Học vấn: ${_eduCtrl.text}',
      'Mục tiêu: ${_bioCtrl.text}',
    ].join('\n');

    final cv = CvDataModel(
      name: 'CV_${_nameCtrl.text.trim().replaceAll(' ', '_')}_ATS.pdf',
      size: '0.35 MB',
      uploadedAt: DateTime.now().toIso8601String(),
      extractedText: extractedText,
      isUploaded: true,
    );

    _appState.setCv(cv);
    _appState.updateUser(user.copyWith(
      name: _nameCtrl.text.trim(),
      profession: _titleCtrl.text.trim(),
      phone: _phoneCtrl.text.trim(),
      location: _locationCtrl.text.trim(),
      skills: _skillsCtrl.text.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList(),
      experience: _expCtrl.text.trim(),
      education: _eduCtrl.text.trim(),
      bio: _bioCtrl.text.trim(),
    ));

    await _api.saveProfile(
      email: user.email,
      profile: {
        'fullName': _nameCtrl.text.trim(),
        'title': _titleCtrl.text.trim(),
        'phone': _phoneCtrl.text.trim(),
        'location': _locationCtrl.text.trim(),
        'skills': _skillsCtrl.text.trim(),
        'experience': _expCtrl.text.trim(),
        'education': _eduCtrl.text.trim(),
        'bio': _bioCtrl.text.trim(),
      },
      cv: cv,
    );

    if (!mounted) return;
    setState(() => _saving = false);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('✅ Đã lưu CV chuẩn ATS & đồng bộ MongoDB Atlas!'), backgroundColor: AppColors.success),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Tạo CV Online Chuẩn ATS'),
        actions: [
          TextButton.icon(
            onPressed: () => setState(() => _previewMode = !_previewMode),
            icon: Icon(_previewMode ? Icons.edit : Icons.picture_as_pdf),
            label: Text(_previewMode ? 'Chỉnh sửa' : 'Xem mẫu ATS'),
          ),
        ],
      ),
      body: _previewMode ? _buildAtsPreview() : _buildEditor(),
    );
  }

  Widget _buildEditor() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        TextField(controller: _nameCtrl, decoration: const InputDecoration(labelText: 'Họ và tên')),
        const SizedBox(height: 10),
        TextField(controller: _titleCtrl, decoration: const InputDecoration(labelText: 'Vị trí ứng tuyển')),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(child: TextField(controller: _phoneCtrl, decoration: const InputDecoration(labelText: 'Số điện thoại'))),
            const SizedBox(width: 10),
            Expanded(child: TextField(controller: _locationCtrl, decoration: const InputDecoration(labelText: 'Địa điểm'))),
          ],
        ),
        const SizedBox(height: 10),
        TextField(controller: _skillsCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Kỹ năng chuyên môn (phân tách dấu phẩy)')),
        const SizedBox(height: 10),
        TextField(controller: _expCtrl, maxLines: 3, decoration: const InputDecoration(labelText: 'Kinh nghiệm & Dự án nổi bật')),
        const SizedBox(height: 10),
        TextField(controller: _eduCtrl, decoration: const InputDecoration(labelText: 'Học vấn / Chứng chỉ')),
        const SizedBox(height: 10),
        TextField(controller: _bioCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Giới thiệu bản thân')),
        const SizedBox(height: 20),
        ElevatedButton.icon(
          onPressed: _saving ? null : _saveCv,
          icon: const Icon(Icons.cloud_upload),
          label: Text(_saving ? 'Đang đồng bộ...' : 'Lưu CV ATS & Đồng bộ AI Matching'),
        ),
      ],
    );
  }

  Widget _buildAtsPreview() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.primary.withValues(alpha: 0.35), width: 1.5),
          boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 12)],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                gradient: const LinearGradient(colors: [AppColors.primary, AppColors.aiPink]),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(_nameCtrl.text, style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900)),
                  Text(_titleCtrl.text, style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 4),
                  Text('${_phoneCtrl.text} • ${_locationCtrl.text}', style: const TextStyle(color: Colors.white70, fontSize: 12)),
                ],
              ),
            ),
            const SizedBox(height: 14),
            _section('TÓM TẮT MỤC TIÊU', _bioCtrl.text),
            _section('KỸ NĂNG CHUYÊN MÔN', _skillsCtrl.text),
            _section('KINH NGHIỆM LÀM VIỆC', _expCtrl.text),
            _section('HỌC VẤN', _eduCtrl.text),
            const SizedBox(height: 14),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: _saving ? null : _saveCv,
                icon: const Icon(Icons.picture_as_pdf),
                label: const Text('Xác nhận Lưu CV chuẩn ATS'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _section(String title, String body) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: const TextStyle(color: AppColors.primary, fontWeight: FontWeight.w800, fontSize: 12)),
          const Divider(height: 8),
          Text(body, style: const TextStyle(color: Colors.black87, fontSize: 13, height: 1.4)),
        ],
      ),
    );
  }
}
