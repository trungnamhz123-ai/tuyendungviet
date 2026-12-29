import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../core/services/app_state.dart';
import '../../models/app_models.dart';
import '../../models/job_model.dart';
import '../job_detail/job_detail_screen.dart';

class ApplicationsScreen extends StatefulWidget {
  const ApplicationsScreen({super.key});

  @override
  State<ApplicationsScreen> createState() => _ApplicationsScreenState();
}

class _ApplicationsScreenState extends State<ApplicationsScreen> with SingleTickerProviderStateMixin {
  final _api = ApiService();
  final _appState = AppState();
  late TabController _tabController;
  bool _loading = true;
  List<ApplicationModel> _myApps = [];
  List<JobModel> _allJobs = [];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _appState.addListener(_onStateChanged);
    _load();
  }

  @override
  void dispose() {
    _appState.removeListener(_onStateChanged);
    _tabController.dispose();
    super.dispose();
  }

  void _onStateChanged() {
    if (mounted) _load();
  }

  Future<void> _load() async {
    final email = _appState.currentUser?.email.toLowerCase();
    final apps = await _api.fetchApplications();
    final jobs = await _api.fetchJobs();
    if (!mounted) return;
    setState(() {
      _allJobs = jobs;
      _myApps = email == null
          ? []
          : apps.where((a) => a.candidateEmail.toLowerCase() == email || _appState.appliedJobIds.contains(a.jobId)).toList();
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final favJobs = _allJobs.where((j) => _appState.isFavorite(j.id)).toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Hoạt động Ứng viên'),
        bottom: TabBar(
          controller: _tabController,
          labelColor: AppColors.primary,
          tabs: [
            Tab(text: 'Đã ứng tuyển (${_myApps.length})'),
            Tab(text: 'Yêu thích (${favJobs.length})'),
          ],
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : TabBarView(
              controller: _tabController,
              children: [
                _myApps.isEmpty
                    ? const Center(child: Text('Chưa có hồ sơ ứng tuyển nào.'))
                    : ListView.builder(
                        padding: const EdgeInsets.all(14),
                        itemCount: _myApps.length,
                        itemBuilder: (_, i) {
                          final a = _myApps[i];
                          return Card(
                            margin: const EdgeInsets.only(bottom: 10),
                            child: ListTile(
                              title: Text(a.jobTitle, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                              subtitle: Text('CV: ${a.cvUrl}\nTrạng thái: ${a.status}', style: const TextStyle(fontSize: 12)),
                              isThreeLine: true,
                              trailing: Chip(label: Text(a.status, style: const TextStyle(fontSize: 11))),
                            ),
                          );
                        },
                      ),
                favJobs.isEmpty
                    ? const Center(child: Text('Chưa lưu việc làm yêu thích nào.'))
                    : ListView.builder(
                        padding: const EdgeInsets.all(14),
                        itemCount: favJobs.length,
                        itemBuilder: (_, i) {
                          final j = favJobs[i];
                          return Card(
                            margin: const EdgeInsets.only(bottom: 10),
                            child: ListTile(
                              title: Text(j.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                              subtitle: Text('${j.companyName} • ${NumberFormat('#,###', 'vi_VN').format(j.salary)}đ'),
                              trailing: IconButton(
                                icon: const Icon(Icons.favorite, color: AppColors.primary),
                                onPressed: () => _appState.toggleFavorite(j.id),
                              ),
                              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => JobDetailScreen(job: j))),
                            ),
                          );
                        },
                      ),
              ],
            ),
    );
  }
}
