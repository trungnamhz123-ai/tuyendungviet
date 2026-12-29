import 'package:flutter/foundation.dart';
import '../../models/user_model.dart';
import '../../models/app_models.dart';

class AppState extends ChangeNotifier {
  static final AppState _instance = AppState._internal();
  factory AppState() => _instance;
  AppState._internal();

  UserModel? _currentUser;
  CvDataModel? _currentCv;
  AiRecommendationResult? _aiResult;
  final Set<String> _favoriteJobIds = <String>{};
  final Set<String> _appliedJobIds = <String>{};
  bool _rememberMe = true;
  int _sessionTimeoutMinutes = 30;
  bool _enableAutoLogout = true;
  bool _aiConsentAccepted = false;
  String? _aiConsentAt;
  int _jobsVersion = 0;

  int get jobsVersion => _jobsVersion;
  void notifyJobsChanged() {
    _jobsVersion += 1;
    notifyListeners();
  }

  UserModel? get currentUser => _currentUser;
  bool get isLoggedIn => _currentUser != null;
  String get role => _currentUser?.role ?? 'Guest';
  bool get isCandidate => _currentUser?.role == 'Candidate';
  bool get isRecruiter => _currentUser?.role == 'Recruiter';
  bool get isAdmin => _currentUser?.role == 'Admin';

  CvDataModel? get currentCv => _currentCv;
  AiRecommendationResult? get aiResult => _aiResult;
  Set<String> get favoriteJobIds => _favoriteJobIds;
  Set<String> get appliedJobIds => _appliedJobIds;
  bool get rememberMe => _rememberMe;
  int get sessionTimeoutMinutes => _sessionTimeoutMinutes;
  bool get enableAutoLogout => _enableAutoLogout;
  bool get aiConsentAccepted => _aiConsentAccepted;
  String? get aiConsentAt => _aiConsentAt;

  void setAiConsent(bool accepted, {String? acceptedAt}) {
    _aiConsentAccepted = accepted;
    _aiConsentAt = accepted ? (acceptedAt ?? DateTime.now().toIso8601String()) : null;
    if (!accepted) {
      _aiResult = null;
    }
    notifyListeners();
  }

  void setSessionConfig({required int timeoutMinutes, required bool enableAutoLogout}) {
    _sessionTimeoutMinutes = timeoutMinutes;
    _enableAutoLogout = enableAutoLogout;
    notifyListeners();
  }

  void login(UserModel user, {bool rememberMe = true}) {
    _currentUser = user;
    _rememberMe = rememberMe;
    notifyListeners();
  }

  void updateUser(UserModel user) {
    _currentUser = user;
    notifyListeners();
  }

  void setCv(CvDataModel? cv) {
    _currentCv = cv;
    notifyListeners();
  }

  void setAiResult(AiRecommendationResult? res) {
    _aiResult = res;
    notifyListeners();
  }

  bool isFavorite(String jobId) => _favoriteJobIds.contains(jobId);

  void toggleFavorite(String jobId) {
    if (_favoriteJobIds.contains(jobId)) {
      _favoriteJobIds.remove(jobId);
    } else {
      _favoriteJobIds.add(jobId);
    }
    notifyListeners();
  }

  void markApplied(String jobId) {
    _appliedJobIds.add(jobId);
    notifyListeners();
  }

  void logout() {
    _currentUser = null;
    _currentCv = null;
    _aiResult = null;
    _aiConsentAccepted = false;
    _aiConsentAt = null;
    _favoriteJobIds.clear();
    _appliedJobIds.clear();
    notifyListeners();
  }
}
