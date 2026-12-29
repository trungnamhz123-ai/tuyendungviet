import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/app_state.dart';
import '../auth/login_screen.dart';
import '../cv_builder/cv_builder_screen.dart';
import '../vip/vip_packages_screen.dart';
import '../vip/vip_management_screen.dart';
import '../common/contact_screen.dart';
import '../recruiter/recruiter_hub_screen.dart';
import '../admin/admin_portal_screen.dart';

class ProfileScreen extends StatefulWidget {
  final ValueChanged<bool>? onThemeToggle;
  final bool isDarkMode;

  const ProfileScreen({
    super.key,
    this.onThemeToggle,
    this.isDarkMode = false,
  });

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final _appState = AppState();

  @override
  void initState() {
    super.initState();
    _appState.addListener(_refresh);
  }

  @override
  void dispose() {
    _appState.removeListener(_refresh);
    super.dispose();
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final user = _appState.currentUser;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Tài khoản & Cổng vai trò'),
        actions: [
          Switch(
            value: widget.isDarkMode,
            onChanged: widget.onThemeToggle,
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
            child: Row(
              children: [
                CircleAvatar(
                  radius: 28,
                  backgroundColor: Colors.white24,
                  child: Text(
                    (user?.name.isNotEmpty == true ? user!.name[0] : 'G').toUpperCase(),
                    style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w900),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        user?.name ?? 'Khách vãng lai',
                        style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w800),
                      ),
                      Text(
                        user != null ? '${user.email} • ${user.role}' : 'Chưa đăng nhập tài khoản',
                        style: const TextStyle(color: Colors.white70, fontSize: 12),
                      ),
                    ],
                  ),
                ),
                if (user == null)
                  ElevatedButton(
                    onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen())),
                    style: ElevatedButton.styleFrom(backgroundColor: Colors.white, foregroundColor: AppColors.primary),
                    child: const Text('Đăng nhập'),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          _menuTile(
            icon: Icons.description_outlined,
            title: 'Quản lý CV & Tạo CV chuẩn ATS',
            subtitle: _appState.currentCv?.name ?? 'Chỉnh sửa thông tin & lưu hồ sơ MongoDB',
            onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CvBuilderScreen())),
          ),
          _menuTile(
            icon: Icons.workspace_premium_outlined,
            title: _appState.isRecruiter ? 'Gói VIP Doanh Nghiệp' : 'Gói VIP Ứng Viên',
            subtitle: 'Mua gói & thanh toán VietQR, MoMo, ZaloPay, VNPAY',
            onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const VipPackagesScreen())),
          ),
          _menuTile(
            icon: Icons.receipt_long_outlined,
            title: 'Quản lý gói VIP đã mua & Hủy gói',
            subtitle: 'Xem gói còn hạn, lịch sử giao dịch & hủy gói',
            onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const VipManagementScreen())),
          ),
          if (_appState.isRecruiter || _appState.isAdmin)
            _menuTile(
              icon: Icons.business_center_outlined,
              title: 'Bàn làm việc Nhà Tuyển Dụng',
              subtitle: 'Đăng tin mới, duyệt CV, Đặt lịch phỏng vấn Email, eKYC',
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const RecruiterHubScreen())),
            ),
          if (_appState.isAdmin)
            _menuTile(
              icon: Icons.admin_panel_settings_outlined,
              title: 'Cổng Quản Trị Hệ Thống (Admin)',
              subtitle: 'Thống kê, RBAC Users, eKYC, Gói VIP, AI Config, Audit Log',
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminPortalScreen())),
            ),
          _menuTile(
            icon: Icons.support_agent_outlined,
            title: 'Liên hệ & Góp ý hỗ trợ',
            subtitle: 'Gửi yêu cầu hỗ trợ trực tiếp tới Quản trị viên',
            onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ContactScreen())),
          ),

          if (user == null)
            _menuTile(
              icon: Icons.admin_panel_settings_outlined,
              title: 'Đăng nhập Cổng Quản Trị (Admin)',
              subtitle: 'Chỉ dành cho tài khoản Quản trị viên',
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen(initialPortal: 'ADMIN_PORTAL'))),
            ),

          if (user != null) ...[
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: () {
                _appState.logout();
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Đã đăng xuất tài khoản.')));
              },
              icon: const Icon(Icons.logout, color: AppColors.error),
              label: const Text('Đăng xuất', style: TextStyle(color: AppColors.error)),
            ),
          ],
        ],
      ),
    );
  }

  Widget _menuTile({required IconData icon, required String title, required String subtitle, required VoidCallback onTap}) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: ListTile(
        leading: Icon(icon, color: AppColors.primary),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
        subtitle: Text(subtitle, style: const TextStyle(fontSize: 12)),
        trailing: const Icon(Icons.chevron_right),
        onTap: onTap,
      ),
    );
  }
}
