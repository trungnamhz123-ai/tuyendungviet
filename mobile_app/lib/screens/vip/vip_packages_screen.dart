import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../core/services/app_state.dart';
import '../../models/app_models.dart';
import '../auth/login_screen.dart';
import 'checkout_screen.dart';
import 'vip_management_screen.dart';

class VipPackagesScreen extends StatefulWidget {
  const VipPackagesScreen({super.key});

  @override
  State<VipPackagesScreen> createState() => _VipPackagesScreenState();
}

class _VipPackagesScreenState extends State<VipPackagesScreen> {
  final _api = ApiService();
  final _appState = AppState();
  bool _loading = true;
  bool _annualCycle = false;
  List<VipPackageModel> _packages = [];
  String _lastRole = '';

  @override
  void initState() {
    super.initState();
    _lastRole = _appState.role;
    _appState.addListener(_onAppStateChanged);
    _loadPackages();
  }

  @override
  void dispose() {
    _appState.removeListener(_onAppStateChanged);
    super.dispose();
  }

  void _onAppStateChanged() {
    if (_appState.role != _lastRole) {
      _lastRole = _appState.role;
      _loadPackages();
    } else if (mounted) {
      setState(() {});
    }
  }

  Future<void> _loadPackages() async {
    setState(() => _loading = true);
    final gov = await _api.fetchGovernance();
    final isRecruiter = _appState.isRecruiter;

    final List<VipPackageModel> loaded = [];
    if (gov['success'] == true && gov['data'] != null) {
      final d = gov['data'];
      if (isRecruiter && d['packages'] is List) {
        for (final p in (d['packages'] as List)) {
          loaded.add(VipPackageModel.fromJson(p as Map<String, dynamic>, targetRole: 'Recruiter'));
        }
      } else if (!isRecruiter && d['candidatePackages'] is List) {
        for (final p in (d['candidatePackages'] as List)) {
          loaded.add(VipPackageModel.fromJson(p as Map<String, dynamic>, targetRole: 'Candidate'));
        }
      }
    }

    if (loaded.isEmpty) {
      if (isRecruiter) {
        loaded.addAll([
          VipPackageModel(
            id: 'STD_TRIAL_7D',
            name: 'Cơ bản - Dùng thử 7 ngày',
            badgeLabel: 'Mới đăng',
            priceVnd: 300000,
            durationLabel: '7 ngày',
            targetRole: 'Recruiter',
            highlights: ['Tối đa 1 tin tiêu chuẩn', 'AI tối đa 1 JD & 5 CV'],
          ),
          VipPackageModel(
            id: 'VIP_TRIAL_7D',
            name: 'VIP - Dùng thử 7 ngày',
            badgeLabel: 'VIP Trial',
            priceVnd: 900000,
            durationLabel: '7 ngày',
            isFeatured: true,
            requiresVerifiedBusiness: true,
            targetRole: 'Recruiter',
            highlights: ['Tối đa 2 tin VIP (1.8x)', 'AI Priority Matching top 100 ứng viên'],
          ),
          VipPackageModel(
            id: 'VIP_MONTHLY_30D',
            name: 'VIP - Gói tháng 30 ngày',
            badgeLabel: 'VIP Xác thực',
            priceVnd: 5000000,
            durationLabel: '30 ngày',
            requiresVerifiedBusiness: true,
            targetRole: 'Recruiter',
            highlights: ['Không giới hạn tin (2.5x)', 'Đẩy top 3 lần/ngày + Mở 100 CV'],
          ),
        ]);
      } else {
        loaded.addAll([
          VipPackageModel(
            id: 'CAND_FREE',
            name: 'Standard Free',
            badgeLabel: 'Cơ bản',
            priceVnd: 0,
            durationLabel: 'Miễn phí',
            highlights: ['Tạo 01 CV Online tiêu chuẩn', 'Gợi ý việc làm AI cơ bản'],
          ),
          VipPackageModel(
            id: 'CAND_PRO_AI',
            name: 'VIP PRO AI',
            badgeLabel: 'Phổ biến nhất',
            priceVnd: 199000,
            durationLabel: '1 tháng',
            isFeatured: true,
            highlights: ['Chấm điểm & Tối ưu CV AI không giới hạn', 'Xuất PDF ATS & Đẩy TOP hồ sơ'],
          ),
          VipPackageModel(
            id: 'CAND_ULTIMATE',
            name: 'VIP Ultimate',
            badgeLabel: 'Chuyên gia',
            priceVnd: 499000,
            durationLabel: '1 tháng',
            highlights: ['Toàn bộ quyền lợi VIP PRO AI', 'Phỏng vấn thử AI không giới hạn & Talent Pool VIP'],
          ),
        ]);
      }
    }

    if (mounted) {
      setState(() {
        _packages = loaded;
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final isRecruiter = _appState.isRecruiter;
    final fmt = NumberFormat('#,###', 'vi_VN');

    return Scaffold(
      appBar: AppBar(
        title: Text(isRecruiter ? 'Gói VIP Doanh Nghiệp' : 'Gói VIP Ứng Viên'),
        actions: [
          TextButton.icon(
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const VipManagementScreen())),
            icon: const Icon(Icons.workspace_premium, size: 18),
            label: const Text('Quản lý VIP'),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(colors: [AppColors.primary, AppColors.aiPink]),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Text(
                    isRecruiter
                        ? 'Đặc quyền Nhà tuyển dụng: Tách biệt hoàn toàn với gói Ứng viên. Hỗ trợ khấu trừ 100% phí gói dùng thử 7 ngày.'
                        : 'Đặc quyền Ứng viên AI: Chấm điểm CV không giới hạn, xuất PDF chuẩn ATS và ưu tiên hiển thị trước Nhà tuyển dụng.',
                    style: const TextStyle(color: Colors.white, fontSize: 13),
                  ),
                ),
                if (!isRecruiter) ...[
                  const SizedBox(height: 12),
                  SwitchListTile(
                    title: const Text('Thanh toán theo năm (Tiết kiệm 25%)', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                    value: _annualCycle,
                    onChanged: (v) => setState(() => _annualCycle = v),
                  ),
                ],
                const SizedBox(height: 12),
                ..._packages.map((pkg) {
                  final rawPrice = !isRecruiter && _annualCycle && pkg.priceVnd > 0
                      ? (pkg.priceVnd * 12 * (100 - pkg.annualDiscountPct) / 100).round()
                      : pkg.priceVnd;
                  final cycleText = !isRecruiter && _annualCycle ? '12 tháng' : pkg.durationLabel;

                  return Card(
                    margin: const EdgeInsets.only(bottom: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(18),
                      side: BorderSide(
                        color: pkg.isFeatured ? AppColors.primary : AppColors.borderLight,
                        width: pkg.isFeatured ? 2 : 1,
                      ),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                decoration: BoxDecoration(
                                  color: AppColors.primary.withValues(alpha: 0.12),
                                  borderRadius: BorderRadius.circular(99),
                                ),
                                child: Text(pkg.badgeLabel, style: const TextStyle(color: AppColors.primary, fontWeight: FontWeight.bold, fontSize: 11)),
                              ),
                              const Spacer(),
                              if (!pkg.isPaymentEnabled)
                                const Text('Tạm đóng', style: TextStyle(color: AppColors.error, fontWeight: FontWeight.bold, fontSize: 12)),
                            ],
                          ),
                          const SizedBox(height: 10),
                          Text(pkg.name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                          const SizedBox(height: 6),
                          Text(
                            rawPrice == 0 ? 'Miễn phí' : '${fmt.format(rawPrice)}đ / $cycleText',
                            style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: AppColors.primary),
                          ),
                          const SizedBox(height: 10),
                          ...pkg.highlights.map(
                            (h) => Padding(
                              padding: const EdgeInsets.only(bottom: 4),
                              child: Row(
                                children: [
                                  const Icon(Icons.check_circle, size: 16, color: AppColors.success),
                                  const SizedBox(width: 6),
                                  Expanded(child: Text(h, style: const TextStyle(fontSize: 12))),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(height: 12),
                          if (rawPrice > 0)
                            SizedBox(
                              width: double.infinity,
                              child: ElevatedButton(
                                onPressed: !pkg.isPaymentEnabled
                                    ? null
                                    : () async {
                                        if (!_appState.isLoggedIn) {
                                          await Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen()));
                                          if (!_appState.isLoggedIn) return;
                                        }
                                        if (!context.mounted) return;
                                        Navigator.push(
                                          context,
                                          MaterialPageRoute(
                                            builder: (_) => CheckoutScreen(
                                              packageId: pkg.id,
                                              packageName: pkg.name,
                                              priceVnd: rawPrice,
                                              cycleLabel: cycleText,
                                            ),
                                          ),
                                        );
                                      },
                                child: Text(pkg.isPaymentEnabled ? 'Đăng ký gói này →' : 'Tạm ngưng thanh toán'),
                              ),
                            ),
                        ],
                      ),
                    ),
                  );
                }),
              ],
            ),
    );
  }
}
