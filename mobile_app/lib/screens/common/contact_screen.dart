import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../core/services/app_state.dart';

class ContactScreen extends StatefulWidget {
  const ContactScreen({super.key});

  @override
  State<ContactScreen> createState() => _ContactScreenState();
}

class _ContactScreenState extends State<ContactScreen> {
  final _api = ApiService();
  final _appState = AppState();
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _subjectCtrl = TextEditingController();
  final _msgCtrl = TextEditingController();
  bool _sending = false;

  @override
  void initState() {
    super.initState();
    final u = _appState.currentUser;
    if (u != null) {
      _nameCtrl.text = u.name;
      _emailCtrl.text = u.email;
    }
  }

  Future<void> _submit() async {
    if (_nameCtrl.text.trim().isEmpty || _emailCtrl.text.trim().isEmpty || _subjectCtrl.text.trim().isEmpty || _msgCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Vui lòng điền đầy đủ thông tin')));
      return;
    }
    setState(() => _sending = true);
    final res = await _api.submitContact({
      'fullName': _nameCtrl.text.trim(),
      'email': _emailCtrl.text.trim(),
      'subject': _subjectCtrl.text.trim(),
      'message': _msgCtrl.text.trim(),
      'category': _appState.isRecruiter ? 'recruiter_support' : 'candidate_support',
    });
    if (!mounted) return;
    setState(() => _sending = false);

    if (res['success'] == true) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Đã gửi liên hệ tới Quản trị viên thành công!'), backgroundColor: AppColors.success),
      );
      Navigator.pop(context);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(res['message']?.toString() ?? 'Gửi liên hệ thất bại'), backgroundColor: AppColors.error),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Liên hệ & Góp ý')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(controller: _nameCtrl, decoration: const InputDecoration(labelText: 'Họ và tên')),
            const SizedBox(height: 12),
            TextField(controller: _emailCtrl, decoration: const InputDecoration(labelText: 'Email')),
            const SizedBox(height: 12),
            TextField(controller: _subjectCtrl, decoration: const InputDecoration(labelText: 'Tiêu đề yêu cầu')),
            const SizedBox(height: 12),
            TextField(controller: _msgCtrl, maxLines: 5, decoration: const InputDecoration(labelText: 'Nội dung chi tiết')),
            const SizedBox(height: 20),
            ElevatedButton(
              onPressed: _sending ? null : _submit,
              child: Text(_sending ? 'Đang gửi...' : 'Gửi phản hồi tới QTV'),
            ),
          ],
        ),
      ),
    );
  }
}
