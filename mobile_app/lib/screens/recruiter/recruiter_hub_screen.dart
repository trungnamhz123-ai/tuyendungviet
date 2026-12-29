import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../core/services/app_state.dart';
import '../../models/app_models.dart';
import '../../models/job_model.dart';
import '../vip/vip_packages_screen.dart';

class RecruiterHubScreen extends StatefulWidget {
  const RecruiterHubScreen({super.key});

  @override
  State<RecruiterHubScreen> createState() => _RecruiterHubScreenState();
}

class _RecruiterHubScreenState extends State<RecruiterHubScreen> with SingleTickerProviderStateMixin {
  final _api = ApiService();
  final _appState = AppState();
  late TabController _tabCtrl;

  bool _loading = true;
  List<JobModel> _jobs = [];
  List<ApplicationModel> _apps = [];

  // Create job form
  final _jobTitleCtrl = TextEditingController();
  final _jobSalaryCtrl = TextEditingController(text: '35000000');
  final _jobLocationCtrl = TextEditingController(text: 'Hà Nội');
  final _jobReqCtrl = TextEditingController(text: 'Flutter, Next.js, TypeScript, REST API');
  final _jobDescCtrl = TextEditingController(text: 'Phát triển sản phẩm tuyển dụng đa nền tảng ứng dụng AI.');

  // Company eKYC form
  final _compNameCtrl = TextEditingController();
  final _taxCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 4, vsync: this);
    final u = _appState.currentUser;
    _compNameCtrl.text = u?.companyName ?? 'Công ty Cổ phần Công nghệ TechCorp';
    _taxCtrl.text = u?.taxCode ?? '0108923412';
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() => _loading = true);
    final jobs = await _api.fetchJobs(includeClosed: true);
    final apps = await _api.fetchApplications();
    if (!mounted) return;
    setState(() {
      _jobs = jobs;
      _apps = apps;
      _loading = false;
    });
  }

  Future<void> _createJob() async {
    if (_jobTitleCtrl.text.trim().isEmpty) return;
    final res = await _api.createJob({
      'title': _jobTitleCtrl.text.trim(),
      'companyName': _compNameCtrl.text.trim(),
      'location': _jobLocationCtrl.text.trim(),
      'region': _jobLocationCtrl.text.contains('Hồ Chí Minh') ? 'Miền Nam' : 'Miền Bắc',
      'employmentType': 'Full-time',
      'salary': int.tryParse(_jobSalaryCtrl.text.trim()) ?? 30000000,
      'requirements': _jobReqCtrl.text.trim(),
      'description': _jobDescCtrl.text.trim(),
      'status': 'Open',
    });
    if (!mounted) return;
    if (res['success'] == true) {
      _jobTitleCtrl.clear();
      _appState.notifyJobsChanged();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('✅ Đã đăng tin tuyển dụng mới!'), backgroundColor: AppColors.success),
      );
      _loadData();
      _tabCtrl.animateTo(0);
    }
  }

  Future<void> _inviteInterview(ApplicationModel app) async {
    final dateCtrl = TextEditingController(text: '2026-12-30');
    final timeCtrl = TextEditingController(text: '09:30');
    String mode = 'online';
    final locCtrl = TextEditingController(text: 'https://meet.google.com/tdv-interview');
    final noteCtrl = TextEditingController();

    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setS) => AlertDialog(
          title: const Text('📅 Đặt lịch phỏng vấn & Gửi Email'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text('Ứng viên: ${app.candidateName} (${app.candidateEmail})', style: const TextStyle(fontSize: 12)),
                const SizedBox(height: 10),
                TextField(controller: dateCtrl, decoration: const InputDecoration(labelText: 'Ngày (YYYY-MM-DD)')),
                const SizedBox(height: 8),
                TextField(controller: timeCtrl, decoration: const InputDecoration(labelText: 'Giờ (HH:mm)')),
                const SizedBox(height: 8),
                DropdownButtonFormField<String>(
                  initialValue: mode,
                  items: const [
                    DropdownMenuItem(value: 'online', child: Text('Phỏng vấn Online')),
                    DropdownMenuItem(value: 'offline', child: Text('Phỏng vấn Trực tiếp')),
                  ],
                  onChanged: (v) => setS(() => mode = v ?? 'online'),
                ),
                const SizedBox(height: 8),
                TextField(controller: locCtrl, decoration: const InputDecoration(labelText: 'Link Meet / Địa chỉ')),
                const SizedBox(height: 8),
                TextField(controller: noteCtrl, decoration: const InputDecoration(labelText: 'Ghi chú (tuỳ chọn)')),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Huỷ')),
            ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Gửi thư mời')),
          ],
        ),
      ),
    );
    if (ok != true) return;

    final res = await _api.updateApplicationStatus(
      id: app.id,
      status: 'Approved',
      interviewSchedule: {
        'date': dateCtrl.text.trim(),
        'time': timeCtrl.text.trim(),
        'mode': mode,
        'locationOrLink': locCtrl.text.trim(),
        'note': noteCtrl.text.trim(),
      },
    );
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(res['message']?.toString() ?? 'Đã gửi lịch phỏng vấn!'),
        backgroundColor: AppColors.success,
      ),
    );
    _loadData();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Bàn Làm Việc Nhà Tuyển Dụng'),
        actions: [
          IconButton(
            tooltip: 'Gói VIP Doanh Nghiệp',
            icon: const Icon(Icons.workspace_premium, color: AppColors.brandAmber),
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const VipPackagesScreen())),
          ),
        ],
        bottom: TabBar(
          controller: _tabCtrl,
          isScrollable: true,
          labelColor: AppColors.primary,
          tabs: [
            Tab(text: 'Tin đăng (${_jobs.length})'),
            const Tab(text: 'Đăng tin mới'),
            Tab(text: 'Ứng viên (${_apps.length})'),
            const Tab(text: 'Doanh nghiệp & eKYC'),
          ],
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : TabBarView(
              controller: _tabCtrl,
              children: [
                ListView.builder(
                  padding: const EdgeInsets.all(14),
                  itemCount: _jobs.length,
                  itemBuilder: (_, i) {
                    final j = _jobs[i];
                    return Card(
                      margin: const EdgeInsets.only(bottom: 10),
                      child: ListTile(
                        title: Text(j.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                        subtitle: Text('${j.location} • ${j.status}', style: const TextStyle(fontSize: 12)),
                        trailing: TextButton(
                          onPressed: () async {
                            await _api.updateJobStatus(j.id, j.status == 'Open' ? 'Closed' : 'Open');
                            _appState.notifyJobsChanged();
                            _loadData();
                          },
                          child: Text(j.status == 'Open' ? 'Đóng tin' : 'Mở lại'),
                        ),
                      ),
                    );
                  },
                ),
                ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    TextField(controller: _jobTitleCtrl, decoration: const InputDecoration(labelText: 'Tiêu đề vị trí tuyển dụng *')),
                    const SizedBox(height: 10),
                    TextField(controller: _jobSalaryCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Mức lương (VNĐ)')),
                    const SizedBox(height: 10),
                    TextField(controller: _jobLocationCtrl, decoration: const InputDecoration(labelText: 'Địa điểm')),
                    const SizedBox(height: 10),
                    TextField(controller: _jobReqCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Yêu cầu kỹ năng')),
                    const SizedBox(height: 10),
                    TextField(controller: _jobDescCtrl, maxLines: 3, decoration: const InputDecoration(labelText: 'Mô tả công việc')),
                    const SizedBox(height: 16),
                    ElevatedButton(onPressed: _createJob, child: const Text('+ Đăng tin tuyển dụng mới')),
                  ],
                ),
                ListView.builder(
                  padding: const EdgeInsets.all(14),
                  itemCount: _apps.length,
                  itemBuilder: (_, i) {
                    final a = _apps[i];
                    return Card(
                      margin: const EdgeInsets.only(bottom: 10),
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(a.candidateName, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14)),
                                ),
                                Chip(label: Text(a.status, style: const TextStyle(fontSize: 11))),
                              ],
                            ),
                            Text('${a.candidateEmail} • ${a.jobTitle}', style: const TextStyle(fontSize: 12)),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                ElevatedButton.icon(
                                  onPressed: () => _inviteInterview(a),
                                  icon: const Icon(Icons.calendar_month, size: 16),
                                  label: const Text('📅 Mời PV Email', style: TextStyle(fontSize: 12)),
                                ),
                                const SizedBox(width: 8),
                                OutlinedButton(
                                  onPressed: () async {
                                    await _api.updateApplicationStatus(id: a.id, status: 'Reviewed');
                                    _loadData();
                                  },
                                  child: const Text('Đánh dấu Đã xem', style: TextStyle(fontSize: 12)),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
                ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    TextField(controller: _compNameCtrl, decoration: const InputDecoration(labelText: 'Tên doanh nghiệp')),
                    const SizedBox(height: 10),
                    TextField(controller: _taxCtrl, decoration: const InputDecoration(labelText: 'Mã số thuế / CCCD')),
                    const SizedBox(height: 14),
                    ElevatedButton(
                      onPressed: () async {
                        final u = _appState.currentUser;
                        if (u == null) return;
                        await _api.saveProfile(email: u.email, profile: {
                          'companyName': _compNameCtrl.text.trim(),
                          'taxCode': _taxCtrl.text.trim(),
                        });
                        if (!context.mounted) return;
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Đã gửi hồ sơ eKYC doanh nghiệp!'), backgroundColor: AppColors.success),
                        );
                      },
                      child: const Text('Lưu hồ sơ Doanh nghiệp & eKYC'),
                    ),
                  ],
                ),
              ],
            ),
    );
  }
}
