import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../core/services/app_state.dart';
import '../../models/app_models.dart';

class VipManagementScreen extends StatefulWidget {
  const VipManagementScreen({super.key});

  @override
  State<VipManagementScreen> createState() => _VipManagementScreenState();
}

class _VipManagementScreenState extends State<VipManagementScreen> {
  final _api = ApiService();
  final _appState = AppState();
  bool _loading = true;
  List<VipTransactionModel> _activePackages = [];
  List<VipTransactionModel> _history = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final email = _appState.currentUser?.email;
    if (email == null || email.isEmpty) {
      setState(() => _loading = false);
      return;
    }
    setState(() => _loading = true);
    final res = await _api.fetchVipTransactions(email: email);
    if (!mounted) return;
    if (res['success'] == true && res['data'] != null) {
      final d = res['data'];
      setState(() {
        _activePackages = ((d['activePackages'] as List?) ?? []).map((e) => VipTransactionModel.fromJson(e)).toList();
        _history = ((d['userTransactions'] as List?) ?? []).map((e) => VipTransactionModel.fromJson(e)).toList();
        _loading = false;
      });
    } else {
      setState(() => _loading = false);
    }
  }

  Future<void> _cancelPackage(String code) async {
    final email = _appState.currentUser?.email;
    if (email == null) return;
    final res = await _api.cancelVipTransaction(transactionCode: code, userEmail: email);
    if (!mounted) return;
    if (res['success'] == true) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Đã hủy gói VIP thành công.'), backgroundColor: AppColors.success),
      );
      _load();
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(res['message']?.toString() ?? 'Không thể hủy gói'), backgroundColor: AppColors.error),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final fmt = NumberFormat('#,###', 'vi_VN');

    return Scaffold(
      appBar: AppBar(title: const Text('Quản Lý Gói VIP & Giao Dịch')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  const Text('Gói VIP đang còn hạn', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 8),
                  if (_activePackages.isEmpty)
                    const Card(
                      child: Padding(
                        padding: EdgeInsets.all(16),
                        child: Text('Tài khoản hiện chưa có gói VIP nào đang hoạt động.'),
                      ),
                    )
                  else
                    ..._activePackages.map(
                      (p) => Card(
                        margin: const EdgeInsets.only(bottom: 10),
                        child: ListTile(
                          leading: const CircleAvatar(backgroundColor: AppColors.primary, child: Icon(Icons.workspace_premium, color: Colors.white)),
                          title: Text(p.packageName, style: const TextStyle(fontWeight: FontWeight.w800)),
                          subtitle: Text('Mã: ${p.transactionCode} • Còn ${p.daysRemaining ?? 30} ngày'),
                          trailing: TextButton(
                            onPressed: () => _cancelPackage(p.transactionCode),
                            child: const Text('✕ Hủy gói', style: TextStyle(color: AppColors.error, fontWeight: FontWeight.bold)),
                          ),
                        ),
                      ),
                    ),
                  const SizedBox(height: 18),
                  const Text('Lịch sử giao dịch', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 8),
                  if (_history.isEmpty)
                    const Text('Chưa có giao dịch thanh toán nào.', style: TextStyle(color: AppColors.textSecondaryLight))
                  else
                    ..._history.map(
                      (tx) => Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: ListTile(
                          title: Text('${tx.packageName} (${fmt.format(tx.finalPrice)}đ)', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                          subtitle: Text('${tx.transactionCode} • ${tx.paymentMethod.toUpperCase()}', style: const TextStyle(fontSize: 12)),
                          trailing: Chip(
                            label: Text(tx.status, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
    );
  }
}
