import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../core/services/app_state.dart';
import '../../models/user_model.dart';

class AdminPortalScreen extends StatefulWidget {
  const AdminPortalScreen({super.key});

  @override
  State<AdminPortalScreen> createState() => _AdminPortalScreenState();
}

class _AdminPortalScreenState extends State<AdminPortalScreen> with SingleTickerProviderStateMixin {
  final _api = ApiService();
  final _appState = AppState();
  late TabController _tabCtrl;

  bool _loading = true;
  Map<String, dynamic> _stats = {};
  List<UserModel> _users = [];
  List<Map<String, dynamic>> _companies = [];
  List<Map<String, dynamic>> _recruiterPkgs = [];
  List<Map<String, dynamic>> _candidatePkgs = [];
  List<Map<String, dynamic>> _transactions = [];
  List<Map<String, dynamic>> _auditLogs = [];
  List<Map<String, dynamic>> _chatTickets = [];

  double _aiWeight = 0.7;
  double _pkgWeight = 0.3;
  int _sessionTimeoutMin = 30;
  bool _enableAutoLogout = true;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 6, vsync: this);
    _loadAll();
  }

  Future<void> _loadAll() async {
    setState(() => _loading = true);
    final adminEmail = _appState.currentUser?.email;
    final results = await Future.wait([
      _api.fetchAdminStats(),
      _api.fetchAdminUsers(adminEmail: adminEmail),
      _api.fetchAdminCompanies(),
      _api.fetchGovernance(),
      _api.fetchVipTransactions(),
      _api.fetchAdminChatTickets(),
    ]);

    if (!mounted) return;
    final statsRes = results[0] as Map<String, dynamic>;
    final govRes = results[3] as Map<String, dynamic>;
    final vipRes = results[4] as Map<String, dynamic>;

    setState(() {
      _stats = (statsRes['data'] as Map<String, dynamic>?) ?? {};
      _users = results[1] as List<UserModel>;
      _companies = results[2] as List<Map<String, dynamic>>;
      _chatTickets = results[5] as List<Map<String, dynamic>>;

      if (govRes['success'] == true && govRes['data'] != null) {
        final d = govRes['data'];
        _recruiterPkgs = ((d['packages'] as List?) ?? []).cast<Map<String, dynamic>>();
        _candidatePkgs = ((d['candidatePackages'] as List?) ?? []).cast<Map<String, dynamic>>();
        _auditLogs = ((d['auditLogs'] as List?) ?? []).cast<Map<String, dynamic>>();
        if (d['aiRankingConfig'] is Map) {
          _aiWeight = (d['aiRankingConfig']['aiScoreWeight'] as num?)?.toDouble() ?? 0.7;
          _pkgWeight = (d['aiRankingConfig']['priorityWeightFactor'] as num?)?.toDouble() ?? 0.3;
        }
        if (d['sessionSecurity'] is Map) {
          _sessionTimeoutMin = (d['sessionSecurity']['sessionTimeoutMinutes'] as num?)?.toInt() ?? 30;
          _enableAutoLogout = d['sessionSecurity']['enableAutoLogout'] != false;
        }
      }

      if (vipRes['success'] == true && vipRes['data'] != null) {
        _transactions = ((vipRes['data']['transactions'] as List?) ?? []).cast<Map<String, dynamic>>();
      }
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Cổng Quản Trị (Admin Portal)'),
        actions: [
          IconButton(icon: const Icon(Icons.refresh), onPressed: _loadAll),
        ],
        bottom: TabBar(
          controller: _tabCtrl,
          isScrollable: true,
          labelColor: AppColors.primary,
          tabs: const [
            Tab(text: 'Tổng quan'),
            Tab(text: 'Người dùng'),
            Tab(text: 'Doanh nghiệp'),
            Tab(text: 'Gói VIP'),
            Tab(text: 'AI & Re-timer'),
            Tab(text: 'Rủi ro & Audit'),
          ],
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : TabBarView(
              controller: _tabCtrl,
              children: [
                _buildOverviewTab(),
                _buildUsersTab(),
                _buildCompaniesTab(),
                _buildPackagesTab(),
                _buildAiAndRetimerTab(),
                _buildRiskAndAuditTab(),
              ],
            ),
    );
  }

  Widget _buildOverviewTab() {
    final overview = (_stats['overview'] as Map<String, dynamic>?) ?? {};
    final totalUsers = overview['totalUsers'] ?? _users.length;
    final totalJobs = overview['totalJobs'] ?? 0;
    final totalApps = overview['totalApplications'] ?? 0;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisSpacing: 10,
          mainAxisSpacing: 10,
          childAspectRatio: 1.5,
          children: [
            _statCard('Tổng Người dùng', '$totalUsers', Icons.people),
            _statCard('Doanh nghiệp', '${_companies.length}', Icons.business),
            _statCard('Bài tuyển dụng', '$totalJobs', Icons.work),
            _statCard('Lượt ứng tuyển', '$totalApps', Icons.assignment_turned_in),
          ],
        ),
        const SizedBox(height: 14),
        Card(
          child: ListTile(
            leading: const Icon(Icons.support_agent, color: AppColors.primary),
            title: Text('Phiên Chatbox chuyển tiếp QTV: ${_chatTickets.length}'),
            subtitle: const Text('Đồng bộ trực tiếp với /api/admin/chatbox'),
          ),
        ),
      ],
    );
  }

  Widget _statCard(String label, String value, IconData icon) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: AppColors.primary, size: 22),
            const SizedBox(height: 6),
            Text(value, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
            Text(label, style: const TextStyle(fontSize: 12, color: AppColors.textSecondaryLight)),
          ],
        ),
      ),
    );
  }

  Widget _buildUsersTab() {
    return ListView.builder(
      padding: const EdgeInsets.all(14),
      itemCount: _users.length,
      itemBuilder: (_, i) {
        final u = _users[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 8),
          child: ListTile(
            title: Text(u.email, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
            subtitle: Text('Vai trò: ${u.role} • Trạng thái: ${u.status}', style: const TextStyle(fontSize: 12)),
            trailing: u.role == 'Admin'
                ? const Chip(label: Text('Bảo vệ'))
                : TextButton(
                    onPressed: () async {
                      await _api.toggleAdminUserStatus(u.id, adminEmail: _appState.currentUser?.email);
                      _loadAll();
                    },
                    child: Text(u.status == 'Active' ? 'Khóa' : 'Mở khóa', style: TextStyle(color: u.status == 'Active' ? AppColors.error : AppColors.success)),
                  ),
          ),
        );
      },
    );
  }

  Widget _buildCompaniesTab() {
    return ListView.builder(
      padding: const EdgeInsets.all(14),
      itemCount: _companies.length,
      itemBuilder: (_, i) {
        final c = _companies[i];
        final verified = c['isVerified'] == true;
        return Card(
          margin: const EdgeInsets.only(bottom: 8),
          child: ListTile(
            title: Text(c['companyName']?.toString() ?? 'Doanh nghiệp', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
            subtitle: Text('MST: ${c['taxCode'] ?? '--'} • ${verified ? 'Đã duyệt eKYC' : 'Chờ duyệt'}', style: const TextStyle(fontSize: 12)),
            trailing: TextButton(
              onPressed: () async {
                await _api.toggleCompanyVerified(c['id']?.toString() ?? '', !verified, adminEmail: _appState.currentUser?.email);
                _loadAll();
              },
              child: Text(verified ? 'Thu hồi' : 'Duyệt eKYC'),
            ),
          ),
        );
      },
    );
  }

  Widget _buildPackagesTab() {
    final fmt = NumberFormat('#,###', 'vi_VN');
    return ListView(
      padding: const EdgeInsets.all(14),
      children: [
        const Text('Gói VIP Nhà Tuyển Dụng', style: TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 8),
        ..._recruiterPkgs.map((p) {
          final enabled = p['isPaymentEnabled'] != false;
          return Card(
            child: SwitchListTile(
              title: Text(p['name']?.toString() ?? '', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
              subtitle: Text('${fmt.format((p['priceVnd'] as num?) ?? 0)}đ'),
              value: enabled,
              onChanged: (v) async {
                await _api.postGovernance({
                  'action': 'update_package',
                  'packageId': p['id'],
                  'isPaymentEnabled': v,
                }, adminEmail: _appState.currentUser?.email);
                _loadAll();
              },
            ),
          );
        }),
        const SizedBox(height: 14),
        const Text('Gói VIP Ứng Viên', style: TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 8),
        ..._candidatePkgs.map((p) {
          final enabled = p['isPaymentEnabled'] != false;
          return Card(
            child: SwitchListTile(
              title: Text(p['name']?.toString() ?? '', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
              subtitle: Text('${fmt.format((p['monthlyPriceVnd'] as num?) ?? 0)}đ / tháng'),
              value: enabled,
              onChanged: (v) async {
                await _api.postGovernance({
                  'action': 'update_candidate_package',
                  'packageId': p['id'],
                  'isPaymentEnabled': v,
                }, adminEmail: _appState.currentUser?.email);
                _loadAll();
              },
            ),
          );
        }),
      ],
    );
  }

  Widget _buildAiAndRetimerTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text('Cấu hình công thức xếp hạng AI', style: TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 6),
        Text('Final_Score = AI * ${_aiWeight.toStringAsFixed(2)} + Priority_Weight * 10 * ${_pkgWeight.toStringAsFixed(2)}'),
        Slider(
          value: _aiWeight.clamp(0.55, 1.0),
          min: 0.55,
          max: 1.0,
          divisions: 9,
          label: _aiWeight.toStringAsFixed(2),
          onChanged: (v) => setState(() {
            _aiWeight = double.parse(v.toStringAsFixed(2));
            _pkgWeight = double.parse((1 - _aiWeight).toStringAsFixed(2));
          }),
        ),
        if (_pkgWeight > 0.35)
          const Padding(
            padding: EdgeInsets.only(bottom: 8),
            child: Text('⚠️ Cảnh báo: Trọng số VIP > 0.35 có thể đẩy lùi kết quả khớp kỹ năng.', style: TextStyle(color: AppColors.warning, fontSize: 12)),
          ),
        ElevatedButton(
          onPressed: () async {
            await _api.postGovernance({
              'action': 'update_ai_config',
              'aiScoreWeight': _aiWeight,
              'priorityWeightFactor': _pkgWeight,
            }, adminEmail: _appState.currentUser?.email);
            if (!mounted) return;
            ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Đã lưu cấu hình AI!'), backgroundColor: AppColors.success));
          },
          child: const Text('Lưu cấu hình AI'),
        ),
        const Divider(height: 32),
        const Text('Session Timeout & Re-timer', style: TextStyle(fontWeight: FontWeight.w800)),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Bật tự động đăng xuất khi rảnh'),
          value: _enableAutoLogout,
          onChanged: (v) => setState(() => _enableAutoLogout = v),
        ),
        Slider(
          value: _sessionTimeoutMin.toDouble().clamp(5, 120),
          min: 5,
          max: 120,
          divisions: 23,
          label: '$_sessionTimeoutMin phút',
          onChanged: (v) => setState(() => _sessionTimeoutMin = v.round()),
        ),
        ElevatedButton(
          onPressed: () async {
            await _api.postGovernance({
              'action': 'update_session_config',
              'enableAutoLogout': _enableAutoLogout,
              'enableRememberMe': true,
              'sessionTimeoutMinutes': _sessionTimeoutMin,
            }, adminEmail: _appState.currentUser?.email);
            if (!mounted) return;
            ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Đã lưu Session Re-timer!'), backgroundColor: AppColors.success));
          },
          child: Text('Lưu Session Timeout ($_sessionTimeoutMin phút)'),
        ),
      ],
    );
  }

  Widget _buildRiskAndAuditTab() {
    return ListView(
      padding: const EdgeInsets.all(14),
      children: [
        Text('Giao dịch VIP & Dự báo rủi ro (${_transactions.length})', style: const TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 8),
        ..._transactions.take(6).map((tx) => Card(
              child: ListTile(
                title: Text('${tx['transactionCode']} • ${tx['userEmail']}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                subtitle: Text('Risk: ${tx['riskLevel']} (${tx['riskScore']}/100) • Status: ${tx['status']}', style: const TextStyle(fontSize: 11)),
              ),
            )),
        const SizedBox(height: 14),
        Text('Nhật ký Audit Log tự động (${_auditLogs.length})', style: const TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 8),
        ..._auditLogs.take(8).map((log) => Card(
              child: ListTile(
                title: Text('${log['module']}: ${log['summary']}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                subtitle: Text('Actor: ${log['actor']} • ${log['reason']}', style: const TextStyle(fontSize: 11)),
              ),
            )),
      ],
    );
  }
}
