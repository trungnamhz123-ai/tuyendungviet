import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../core/services/app_state.dart';

class ChatboxSheet extends StatefulWidget {
  const ChatboxSheet({super.key});

  @override
  State<ChatboxSheet> createState() => _ChatboxSheetState();
}

class _ChatboxSheetState extends State<ChatboxSheet> {
  final _api = ApiService();
  final _appState = AppState();
  final _msgCtrl = TextEditingController();
  final List<Map<String, String>> _messages = [
    {
      'sender': 'ai',
      'text': 'Xin chào! Tôi là Trợ lý AI Tuyển Dụng Việt. Tôi có thể giúp bạn tìm việc, tối ưu CV chuẩn ATS, giải đáp gói VIP hoặc chuyển tiếp cho Quản trị viên.',
    }
  ];
  bool _sending = false;

  Future<void> _send({bool requestAdmin = false, String? preset}) async {
    final user = _appState.currentUser;
    if (user == null) {
      setState(() {
        _messages.add({'sender': 'ai', 'text': '🔒 Vui lòng đăng nhập tài khoản trước khi sử dụng Trợ lý AI.'});
      });
      return;
    }

    final text = (preset ?? _msgCtrl.text).trim();
    if (text.isEmpty) return;
    _msgCtrl.clear();

    setState(() {
      _messages.add({'sender': 'user', 'text': text});
      _sending = true;
    });

    final res = await _api.sendChatMessage(
      message: text,
      userEmail: user.email,
      userRole: user.role,
      requestAdmin: requestAdmin,
    );

    if (!mounted) return;
    setState(() {
      _sending = false;
      final reply = res['reply']?.toString() ?? res['message']?.toString() ?? 'Đã tiếp nhận yêu cầu của bạn.';
      _messages.add({'sender': 'ai', 'text': reply});
    });
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: MediaQuery.of(context).size.height * 0.78,
      decoration: BoxDecoration(
        color: Theme.of(context).scaffoldBackgroundColor,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            decoration: const BoxDecoration(
              gradient: LinearGradient(colors: [AppColors.primary, AppColors.aiPink]),
              borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
            ),
            child: Row(
              children: [
                const Icon(Icons.smart_toy, color: Colors.white),
                const SizedBox(width: 10),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Trợ Lý Tuyển Dụng AI', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 15)),
                      Text('Hỗ trợ 24/7 • Chuyển tiếp QTV', style: TextStyle(color: Colors.white70, fontSize: 11)),
                    ],
                  ),
                ),
                TextButton(
                  onPressed: _sending ? null : () => _send(requestAdmin: true, preset: 'Tôi muốn gặp Quản trị viên hỗ trợ'),
                  style: TextButton.styleFrom(backgroundColor: Colors.white24, foregroundColor: Colors.white),
                  child: const Text('Gặp QTV', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                ),
                IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.close, color: Colors.white)),
              ],
            ),
          ),
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.all(14),
              itemCount: _messages.length,
              itemBuilder: (_, i) {
                final m = _messages[i];
                final isUser = m['sender'] == 'user';
                return Align(
                  alignment: isUser ? Alignment.centerRight : Alignment.centerLeft,
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.78),
                    decoration: BoxDecoration(
                      color: isUser ? AppColors.primary : Theme.of(context).cardColor,
                      borderRadius: BorderRadius.circular(16),
                      border: isUser ? null : Border.all(color: AppColors.borderLight),
                    ),
                    child: Text(
                      m['text'] ?? '',
                      style: TextStyle(color: isUser ? Colors.white : null, fontSize: 13),
                    ),
                  ),
                );
              },
            ),
          ),
          if (_sending) const LinearProgressIndicator(minHeight: 2),
          Padding(
            padding: EdgeInsets.only(left: 12, right: 12, top: 8, bottom: MediaQuery.of(context).viewInsets.bottom + 12),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _msgCtrl,
                    decoration: const InputDecoration(hintText: 'Nhập câu hỏi cho AI...'),
                    onSubmitted: (_) => _send(),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton.filled(
                  onPressed: _sending ? null : () => _send(),
                  style: IconButton.styleFrom(backgroundColor: AppColors.primary),
                  icon: const Icon(Icons.send, color: Colors.white),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
