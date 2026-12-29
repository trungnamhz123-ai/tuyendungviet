import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../core/services/app_state.dart';
import '../../models/user_model.dart';

class LoginScreen extends StatefulWidget {
  final String initialPortal; // 'USER_PORTAL' | 'ADMIN_PORTAL'
  const LoginScreen({super.key, this.initialPortal = 'USER_PORTAL'});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _api = ApiService();
  final _appState = AppState();

  late String _portal;
  bool _isRegisterMode = false;
  bool _rememberMe = true;
  bool _obscurePassword = true;
  bool _isLoading = false;
  bool _awaitingOtp = false;

  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController(text: 'candidate@gmail.com');
  final _phoneCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController(text: '123456');
  final _otpCtrl = TextEditingController();
  String _verifyMethod = 'email';
  String? _errorMsg;
  String? _infoMsg;

  @override
  void initState() {
    super.initState();
    _portal = widget.initialPortal;
    if (_portal == 'ADMIN_PORTAL') {
      _emailCtrl.text = 'admin@tuyendung.vn';
    }
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _phoneCtrl.dispose();
    _passwordCtrl.dispose();
    _otpCtrl.dispose();
    super.dispose();
  }

  Future<void> _handleLogin() async {
    setState(() {
      _errorMsg = null;
      _infoMsg = null;
      _isLoading = true;
    });

    final email = _emailCtrl.text.trim();
    final password = _passwordCtrl.text;
    final res = await _api.login(email: email, password: password, targetPortal: _portal);

    if (!mounted) return;
    setState(() => _isLoading = false);

    if (res['success'] == true && res['data'] != null) {
      final user = UserModel.fromJson(res['data'] as Map<String, dynamic>);
      _appState.login(user, rememberMe: _rememberMe);

      // Sync profile & CV from MongoDB
      final profRes = await _api.fetchProfile(user.email);
      if (profRes['success'] == true && profRes['data'] != null) {
        final p = profRes['data']['profile'];
        if (p is Map<String, dynamic>) {
          _appState.updateUser(UserModel.fromJson({...user.toJson(), ...p}));
        }
      }

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Đăng nhập thành công (${user.role})'),
          backgroundColor: AppColors.success,
          behavior: SnackBarBehavior.floating,
        ),
      );
      Navigator.pop(context, true);
    } else {
      setState(() {
        _errorMsg = res['message']?.toString() ?? 'Đăng nhập thất bại.';
      });
    }
  }

  Future<void> _handleRegister() async {
    setState(() {
      _errorMsg = null;
      _infoMsg = null;
      _isLoading = true;
    });

    if (!_awaitingOtp) {
      final res = await _api.registerCandidate(
        fullName: _nameCtrl.text.trim(),
        email: _emailCtrl.text.trim(),
        phone: _phoneCtrl.text.trim(),
        password: _passwordCtrl.text,
        verifyMethod: _verifyMethod,
      );
      if (!mounted) return;
      setState(() => _isLoading = false);

      if (res['success'] == true) {
        setState(() {
          _awaitingOtp = true;
          _infoMsg = res['message']?.toString() ?? 'Đã gửi mã OTP xác thực. Vui lòng kiểm tra!';
        });
      } else {
        setState(() => _errorMsg = res['message']?.toString() ?? 'Đăng ký thất bại.');
      }
    } else {
      final res = await _api.verifyOtp(email: _emailCtrl.text.trim(), otpCode: _otpCtrl.text.trim());
      if (!mounted) return;
      setState(() => _isLoading = false);
      if (res['success'] == true) {
        final user = UserModel(
          id: 'usr-${DateTime.now().millisecondsSinceEpoch}',
          name: _nameCtrl.text.trim().isEmpty ? _emailCtrl.text.split('@').first : _nameCtrl.text.trim(),
          email: _emailCtrl.text.trim(),
          role: 'Candidate',
          phone: _phoneCtrl.text.trim(),
        );
        _appState.login(user, rememberMe: _rememberMe);
        if (!mounted) return;
        Navigator.pop(context, true);
      } else {
        setState(() => _errorMsg = res['message']?.toString() ?? 'Mã OTP không đúng.');
      }
    }
  }

  Future<void> _handleOAuth(String provider) async {
    final emailCtrl = TextEditingController(
      text: provider == 'google' ? 'candidate@gmail.com' : 'fb.ungvien@facebook.com',
    );
    final nameCtrl = TextEditingController(text: 'Nguyễn Văn A');
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Đăng nhập nhanh bằng ${provider == 'google' ? 'Google' : 'Facebook'}'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: emailCtrl,
              decoration: const InputDecoration(labelText: 'Email tài khoản'),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: nameCtrl,
              decoration: const InputDecoration(labelText: 'Họ tên hiển thị'),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Huỷ')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Tiếp tục')),
        ],
      ),
    );
    if (ok != true) return;

    setState(() => _isLoading = true);
    final res = await _api.oauthLogin(
      provider: provider,
      email: emailCtrl.text.trim(),
      name: nameCtrl.text.trim(),
    );
    if (!mounted) return;
    setState(() => _isLoading = false);

    if (res['success'] == true && res['data'] != null) {
      final user = UserModel.fromJson(res['data'] as Map<String, dynamic>);
      _appState.login(user, rememberMe: true);
      Navigator.pop(context, true);
    } else {
      setState(() => _errorMsg = res['message']?.toString() ?? 'Đăng nhập OAuth thất bại.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(title: const Text('Đăng nhập / Đăng ký')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Portal switcher (RBAC)
            Container(
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: isDark ? AppColors.cardDark : Colors.white,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: isDark ? AppColors.borderDark : AppColors.borderLight),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: _PortalTab(
                      label: 'Cổng Người Dùng',
                      selected: _portal == 'USER_PORTAL',
                      onTap: () => setState(() {
                        _portal = 'USER_PORTAL';
                        _errorMsg = null;
                        if (_emailCtrl.text.contains('admin')) _emailCtrl.text = 'candidate@gmail.com';
                      }),
                    ),
                  ),
                  Expanded(
                    child: _PortalTab(
                      label: 'Cổng Quản Trị (Admin)',
                      selected: _portal == 'ADMIN_PORTAL',
                      onTap: () => setState(() {
                        _portal = 'ADMIN_PORTAL';
                        _isRegisterMode = false;
                        _errorMsg = null;
                        _emailCtrl.text = 'admin@tuyendung.vn';
                      }),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),

            if (_portal == 'USER_PORTAL')
              Row(
                children: [
                  Expanded(
                    child: ChoiceChip(
                      label: const Center(child: Text('Đăng nhập')),
                      selected: !_isRegisterMode,
                      onSelected: (_) => setState(() {
                        _isRegisterMode = false;
                        _awaitingOtp = false;
                        _errorMsg = null;
                      }),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: ChoiceChip(
                      label: const Center(child: Text('Đăng ký (OTP)')),
                      selected: _isRegisterMode,
                      onSelected: (_) => setState(() {
                        _isRegisterMode = true;
                        _errorMsg = null;
                      }),
                    ),
                  ),
                ],
              ),
            const SizedBox(height: 16),

            if (_errorMsg != null)
              Container(
                padding: const EdgeInsets.all(12),
                margin: const EdgeInsets.only(bottom: 12),
                decoration: BoxDecoration(
                  color: AppColors.error.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppColors.error.withValues(alpha: 0.4)),
                ),
                child: Text(_errorMsg!, style: const TextStyle(color: AppColors.error, fontSize: 13)),
              ),
            if (_infoMsg != null)
              Container(
                padding: const EdgeInsets.all(12),
                margin: const EdgeInsets.only(bottom: 12),
                decoration: BoxDecoration(
                  color: AppColors.success.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(_infoMsg!, style: const TextStyle(color: AppColors.success, fontSize: 13)),
              ),

            if (_isRegisterMode) ...[
              TextField(
                controller: _nameCtrl,
                decoration: const InputDecoration(labelText: 'Họ và tên', prefixIcon: Icon(Icons.person_outline)),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _phoneCtrl,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(labelText: 'Số điện thoại', prefixIcon: Icon(Icons.phone_outlined)),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: _verifyMethod,
                decoration: const InputDecoration(labelText: 'Phương thức nhận OTP'),
                items: const [
                  DropdownMenuItem(value: 'email', child: Text('Xác thực qua Gmail')),
                  DropdownMenuItem(value: 'phone', child: Text('Xác thực qua Số điện thoại')),
                ],
                onChanged: (v) => setState(() => _verifyMethod = v ?? 'email'),
              ),
              const SizedBox(height: 12),
            ],

            TextField(
              controller: _emailCtrl,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(labelText: 'Địa chỉ Email', prefixIcon: Icon(Icons.email_outlined)),
            ),
            const SizedBox(height: 12),

            TextField(
              controller: _passwordCtrl,
              obscureText: _obscurePassword,
              decoration: InputDecoration(
                labelText: 'Mật khẩu',
                prefixIcon: const Icon(Icons.lock_outline),
                suffixIcon: IconButton(
                  icon: Icon(_obscurePassword ? Icons.visibility_outlined : Icons.visibility_off_outlined),
                  onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                ),
              ),
            ),

            if (_isRegisterMode && _awaitingOtp) ...[
              const SizedBox(height: 12),
              TextField(
                controller: _otpCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Nhập mã OTP (6 số)', prefixIcon: Icon(Icons.verified_user_outlined)),
              ),
            ],

            if (!_isRegisterMode)
              CheckboxListTile(
                contentPadding: EdgeInsets.zero,
                value: _rememberMe,
                onChanged: (v) => setState(() => _rememberMe = v ?? true),
                title: const Text('Ghi nhớ đăng nhập (Tự đăng xuất sau 30p rảnh)', style: TextStyle(fontSize: 13)),
              ),

            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: _isLoading ? null : (_isRegisterMode ? _handleRegister : _handleLogin),
              child: _isLoading
                  ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : Text(_isRegisterMode ? (_awaitingOtp ? 'Xác nhận OTP & Hoàn tất' : 'Nhận mã OTP & Đăng ký') : 'Đăng nhập'),
            ),

            if (!_isRegisterMode && _portal == 'USER_PORTAL') ...[
              const SizedBox(height: 16),
              const Center(child: Text('HOẶC ĐĂNG NHẬP NHANH', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700))),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: _isLoading ? null : () => _handleOAuth('google'),
                      icon: const Icon(Icons.g_mobiledata, size: 24),
                      label: const Text('Google'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: _isLoading ? null : () => _handleOAuth('facebook'),
                      icon: const Icon(Icons.facebook, color: Color(0xFF1877F2)),
                      label: const Text('Facebook'),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _PortalTab extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _PortalTab({required this.label, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          color: selected ? AppColors.primary : Colors.transparent,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Text(
          label,
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: selected ? Colors.white : AppColors.textSecondaryLight,
          ),
        ),
      ),
    );
  }
}
