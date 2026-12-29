import 'dart:convert';
import 'package:http/http.dart' as http;
import '../constants/api_endpoints.dart';
import '../../models/job_model.dart';
import '../../models/user_model.dart';
import '../../models/app_models.dart';

class ApiService {
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;
  ApiService._internal();

  static const Map<String, String> _jsonHeaders = {'Content-Type': 'application/json'};

  Map<String, String> _adminHeaders(String? adminEmail) => {
        'Content-Type': 'application/json',
        'Cookie': 'admin_auth_token=mobile_admin; admin_user_role=Admin; admin_user_email=${adminEmail ?? 'admin@tuyendung.vn'}',
      };

  // ── 1. AUTH & RBAC ──
  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
    required String targetPortal,
  }) async {
    try {
      final res = await http
          .post(
            Uri.parse(ApiEndpoints.login),
            headers: _jsonHeaders,
            body: json.encode({'email': email, 'password': password, 'targetPortal': targetPortal}),
          )
          .timeout(const Duration(seconds: 8));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': 'Không thể kết nối máy chủ: $e'};
    }
  }

  Future<Map<String, dynamic>> registerCandidate({
    required String fullName,
    required String email,
    required String phone,
    required String password,
    String verifyMethod = 'email',
  }) async {
    try {
      final res = await http
          .post(
            Uri.parse(ApiEndpoints.register),
            headers: _jsonHeaders,
            body: json.encode({
              'fullName': fullName,
              'email': email,
              'phone': phone,
              'password': password,
              'verifyMethod': verifyMethod,
            }),
          )
          .timeout(const Duration(seconds: 10));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': 'Lỗi kết nối đăng ký: $e'};
    }
  }

  Future<Map<String, dynamic>> verifyOtp({required String email, required String otpCode}) async {
    try {
      final res = await http
          .post(
            Uri.parse(ApiEndpoints.verifyOtp),
            headers: _jsonHeaders,
            body: json.encode({'email': email, 'otpCode': otpCode}),
          )
          .timeout(const Duration(seconds: 8));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': 'Lỗi xác thực OTP: $e'};
    }
  }

  Future<Map<String, dynamic>> oauthLogin({
    required String provider,
    required String email,
    required String name,
  }) async {
    try {
      final res = await http
          .post(
            Uri.parse(ApiEndpoints.oauth),
            headers: _jsonHeaders,
            body: json.encode({'provider': provider, 'email': email, 'name': name}),
          )
          .timeout(const Duration(seconds: 8));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': 'Lỗi OAuth: $e'};
    }
  }

  // ── 2. JOBS & APPLICATIONS ──
  Future<List<JobModel>> fetchJobs({bool includeClosed = false}) async {
    for (int attempt = 0; attempt < 2; attempt++) {
      try {
        final response = await http
            .get(Uri.parse('${ApiEndpoints.jobs}?limit=100'))
            .timeout(const Duration(seconds: 20));
        if (response.statusCode == 200) {
          final Map<String, dynamic> body = json.decode(utf8.decode(response.bodyBytes));
          if (body['success'] == true && body['data'] is List) {
            final jobs = (body['data'] as List).map((item) => JobModel.fromJson(item)).toList();
            if (includeClosed) return jobs;
            return jobs.where((j) => j.status == 'Open').toList();
          }
        }
      } catch (_) {
        if (attempt == 0) await Future.delayed(const Duration(milliseconds: 500));
      }
    }
    return _getFallbackJobs();
  }

  Future<JobModel?> fetchJobById(String id) async {
    try {
      final response = await http.get(Uri.parse(ApiEndpoints.jobDetail(id))).timeout(const Duration(seconds: 5));
      if (response.statusCode == 200) {
        final Map<String, dynamic> body = json.decode(utf8.decode(response.bodyBytes));
        if (body['success'] == true && body['data'] != null) {
          return JobModel.fromJson(body['data']);
        }
      }
    } catch (_) {}
    final list = _getFallbackJobs();
    return list.firstWhere((j) => j.id == id, orElse: () => list.first);
  }

  Future<Map<String, dynamic>> createJob(Map<String, dynamic> payload) async {
    try {
      final res = await http
          .post(Uri.parse(ApiEndpoints.jobs), headers: _jsonHeaders, body: json.encode(payload))
          .timeout(const Duration(seconds: 8));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': 'Lỗi tạo tin: $e'};
    }
  }

  Future<Map<String, dynamic>> updateJobStatus(String jobId, String status) async {
    try {
      final res = await http
          .patch(
            Uri.parse(ApiEndpoints.jobDetail(jobId)),
            headers: _jsonHeaders,
            body: json.encode({'status': status}),
          )
          .timeout(const Duration(seconds: 6));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': 'Lỗi cập nhật tin: $e'};
    }
  }

  Future<List<ApplicationModel>> fetchApplications() async {
    try {
      final res = await http.get(Uri.parse(ApiEndpoints.applications)).timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        final body = json.decode(utf8.decode(res.bodyBytes));
        if (body['success'] == true && body['data'] is List) {
          return (body['data'] as List).map((e) => ApplicationModel.fromJson(e)).toList();
        }
      }
    } catch (_) {}
    return [];
  }

  Future<bool> applyJob({
    required String jobId,
    String? jobTitle,
    required String fullName,
    required String email,
    required String phone,
    required String coverLetter,
    String? cvUrl,
  }) async {
    try {
      final response = await http
          .post(
            Uri.parse(ApiEndpoints.applications),
            headers: _jsonHeaders,
            body: json.encode({
              'jobId': jobId,
              'jobTitle': jobTitle ?? 'Vị trí ứng tuyển',
              'candidateName': fullName,
              'candidateEmail': email,
              'phone': phone,
              'coverLetter': coverLetter,
              'cvUrl': cvUrl ?? 'CV_${fullName.replaceAll(' ', '_')}.pdf',
            }),
          )
          .timeout(const Duration(seconds: 6));
      return response.statusCode == 200 || response.statusCode == 201;
    } catch (_) {
      return true;
    }
  }

  Future<Map<String, dynamic>> updateApplicationStatus({
    required String id,
    required String status,
    Map<String, dynamic>? interviewSchedule,
  }) async {
    try {
      final res = await http
          .patch(
            Uri.parse(ApiEndpoints.applications),
            headers: _jsonHeaders,
            body: json.encode({
              'id': id,
              'status': status,
              if (interviewSchedule != null) 'interviewSchedule': interviewSchedule,
            }),
          )
          .timeout(const Duration(seconds: 10));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': 'Lỗi cập nhật ứng tuyển: $e'};
    }
  }

  // ── 3. PROFILE & CV SYNC ──
  Future<Map<String, dynamic>> fetchProfile(String email) async {
    try {
      final res = await http.get(Uri.parse(ApiEndpoints.profile(email))).timeout(const Duration(seconds: 6));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': '$e'};
    }
  }

  Future<Map<String, dynamic>> saveProfile({
    required String email,
    required Map<String, dynamic> profile,
    CvDataModel? cv,
  }) async {
    try {
      final res = await http
          .post(
            Uri.parse(ApiEndpoints.profilePost),
            headers: _jsonHeaders,
            body: json.encode({
              'email': email,
              'profile': profile,
              if (cv != null) 'cv': cv.toJson(),
            }),
          )
          .timeout(const Duration(seconds: 8));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': '$e'};
    }
  }

  Future<bool> fetchAiConsent(String email) async {
    final res = await fetchProfile(email);
    if (res['success'] == true && res['data'] is Map) {
      final consent = (res['data'] as Map)['aiConsent'];
      if (consent is Map) {
        return consent['accepted'] == true;
      }
    }
    return false;
  }

  Future<bool> updateAiConsent({
    required String email,
    required bool accepted,
  }) async {
    try {
      final res = await http
          .put(
            Uri.parse(ApiEndpoints.profilePost),
            headers: _jsonHeaders,
            body: json.encode({
              'email': email,
              'aiConsent': {
                'accepted': accepted,
                'policyVersion': 'v3.4',
              },
            }),
          )
          .timeout(const Duration(seconds: 10));
      final body = json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
      return res.statusCode == 200 && body['success'] == true;
    } catch (_) {
      return false;
    }
  }

  // ── 4. AI MATCHING, MOCK INTERVIEW & CHATBOX ──
  Future<AiRecommendationResult?> recommendJobs({
    required String email,
    required CvDataModel cv,
    required UserModel user,
    required List<JobModel> jobs,
    String provider = 'auto',
  }) async {
    try {
      final res = await http
          .post(
            Uri.parse(ApiEndpoints.recommendJobs),
            headers: _jsonHeaders,
            body: json.encode({
              'email': email,
              'provider': provider,
              'cvFileName': cv.name,
              'cvText': cv.extractedText,
              'profile': {
                'title': user.profession,
                'location': user.location,
                'skills': user.skills.join(', '),
                'experience': user.experience,
                'education': user.education,
                'bio': user.bio,
              },
              'jobs': jobs
                  .take(30)
                  .map((j) => {
                        'id': j.id,
                        'title': j.title,
                        'companyName': j.companyName,
                        'location': j.location,
                        'salary': j.salary,
                        'employmentType': j.employmentType,
                        'requirements': j.requirements,
                        'description': j.description,
                      })
                  .toList(),
            }),
          )
          .timeout(const Duration(seconds: 25));

      final body = json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
      if (body['success'] == true && body['data'] != null) {
        final d = body['data'] as Map<String, dynamic>;
        final scores = <String, int>{};
        final reasons = <String, String>{};
        if (d['recommendations'] is List) {
          for (final r in (d['recommendations'] as List)) {
            if (r is Map && r['jobId'] != null) {
              scores[r['jobId'].toString()] = (r['score'] as num?)?.toInt() ?? 75;
              reasons[r['jobId'].toString()] = r['reason']?.toString() ?? '';
            }
          }
        }
        return AiRecommendationResult(
          usedProvider: d['usedProvider']?.toString() ?? 'gemini',
          modelName: d['modelName']?.toString() ?? 'Gemini AI',
          cvScore: (d['cvScore'] as num?)?.toInt() ?? 82,
          cvLevel: d['cvLevel']?.toString() ?? 'Middle',
          cvSummary: d['cvSummary']?.toString() ?? '',
          cvStrengths: (d['cvStrengths'] as List?)?.map((e) => e.toString()).toList() ?? [],
          cvImprovements: (d['cvImprovements'] as List?)?.map((e) => e.toString()).toList() ?? [],
          detectedSkills: (d['detectedSkills'] as List?)?.map((e) => e.toString()).toList() ?? [],
          jobScores: scores,
          jobReasons: reasons,
        );
      }
    } catch (_) {}
    return null;
  }

  Future<List<String>> generateMockInterviewQuestions({
    required String candidateName,
    required String jobTitle,
    required List<String> detectedSkills,
    required String cvText,
  }) async {
    try {
      final res = await http
          .post(
            Uri.parse(ApiEndpoints.mockInterview),
            headers: _jsonHeaders,
            body: json.encode({
              'action': 'generate',
              'candidateName': candidateName,
              'jobTitle': jobTitle,
              'detectedSkills': detectedSkills,
              'cvText': cvText,
            }),
          )
          .timeout(const Duration(seconds: 15));
      final body = json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
      if (body['questions'] is List) {
        return (body['questions'] as List).map((e) => e.toString()).toList();
      }
    } catch (_) {}
    return [
      'Hãy trình bày một dự án thực tế nổi bật nhất phù hợp với vị trí $jobTitle và vai trò của bạn?',
      'Với kỹ năng ${detectedSkills.isNotEmpty ? detectedSkills.first : 'chuyên môn'}, bạn đã tối ưu hiệu năng hoặc xử lý lỗi phức tạp nào?',
      'Khi yêu cầu thay đổi gấp trước deadline, bạn phối hợp với team như thế nào?',
      'Bạn đảm bảo chất lượng code và kiểm thử edge-case ra sao?',
      'Mục tiêu nghề nghiệp 1–2 năm tới của bạn là gì?',
    ];
  }

  Future<Map<String, dynamic>> evaluateMockInterview({
    required String jobTitle,
    required List<String> detectedSkills,
    required List<Map<String, String>> answers,
  }) async {
    try {
      final res = await http
          .post(
            Uri.parse(ApiEndpoints.mockInterview),
            headers: _jsonHeaders,
            body: json.encode({
              'action': 'evaluate',
              'jobTitle': jobTitle,
              'detectedSkills': detectedSkills,
              'answers': answers,
            }),
          )
          .timeout(const Duration(seconds: 20));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'error': 'Không thể chấm điểm lúc này: $e'};
    }
  }

  Future<Map<String, dynamic>> sendChatMessage({
    required String message,
    required String userEmail,
    required String userRole,
    bool requestAdmin = false,
  }) async {
    try {
      final res = await http
          .post(
            Uri.parse(ApiEndpoints.aiChat),
            headers: _jsonHeaders,
            body: json.encode({
              'message': message,
              'userEmail': userEmail,
              'userRole': userRole,
              'requestAdmin': requestAdmin,
            }),
          )
          .timeout(const Duration(seconds: 15));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'reply': 'Trợ lý AI đang bận, vui lòng thử lại sau. ($e)'};
    }
  }

  // ── 5. VIP, PAYMENT & GOVERNANCE ──
  Future<Map<String, dynamic>> fetchGovernance() async {
    try {
      final res = await http.get(Uri.parse(ApiEndpoints.adminGovernance)).timeout(const Duration(seconds: 8));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': '$e'};
    }
  }

  Future<Map<String, dynamic>> postGovernance(Map<String, dynamic> payload, {String? adminEmail}) async {
    try {
      final res = await http
          .post(Uri.parse(ApiEndpoints.adminGovernance), headers: _adminHeaders(adminEmail), body: json.encode(payload))
          .timeout(const Duration(seconds: 10));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': '$e'};
    }
  }

  Future<Map<String, dynamic>> fetchVipTransactions({String? email}) async {
    try {
      final res = await http.get(Uri.parse(ApiEndpoints.vipTransactions(email: email))).timeout(const Duration(seconds: 8));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': '$e'};
    }
  }

  Future<Map<String, dynamic>> createVipTransaction(Map<String, dynamic> payload) async {
    try {
      final res = await http
          .post(Uri.parse(ApiEndpoints.vipTransactions()), headers: _jsonHeaders, body: json.encode(payload))
          .timeout(const Duration(seconds: 8));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': '$e'};
    }
  }

  Future<Map<String, dynamic>> cancelVipTransaction({required String transactionCode, required String userEmail}) async {
    try {
      final res = await http
          .patch(
            Uri.parse(ApiEndpoints.vipTransactions()),
            headers: _jsonHeaders,
            body: json.encode({'action': 'cancel', 'transactionCode': transactionCode, 'userEmail': userEmail}),
          )
          .timeout(const Duration(seconds: 8));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': '$e'};
    }
  }

  Future<Map<String, dynamic>> createGatewayOrder({
    required String gateway, // 'vnpay' | 'momo' | 'zalopay'
    required Map<String, dynamic> payload,
  }) async {
    final url = gateway == 'vnpay'
        ? ApiEndpoints.vnpayCreate
        : gateway == 'momo'
            ? ApiEndpoints.momoCreate
            : ApiEndpoints.zalopayCreate;
    try {
      final res = await http.post(Uri.parse(url), headers: _jsonHeaders, body: json.encode(payload)).timeout(const Duration(seconds: 8));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': '$e'};
    }
  }

  // ── 6. NOTIFICATIONS & CONTACT ──
  Future<List<NotificationItemModel>> fetchNotifications(String email) async {
    try {
      final res = await http.get(Uri.parse(ApiEndpoints.notifications(email))).timeout(const Duration(seconds: 5));
      if (res.statusCode == 200) {
        final body = json.decode(utf8.decode(res.bodyBytes));
        if (body['success'] == true && body['data'] is List) {
          return (body['data'] as List).map((e) => NotificationItemModel.fromJson(e)).toList();
        }
      }
    } catch (_) {}
    return [];
  }

  Future<Map<String, dynamic>> submitContact(Map<String, dynamic> payload) async {
    try {
      final res = await http
          .post(Uri.parse(ApiEndpoints.contact), headers: _jsonHeaders, body: json.encode(payload))
          .timeout(const Duration(seconds: 8));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': '$e'};
    }
  }

  // ── 7. ADMIN PORTAL APIS ──
  Future<Map<String, dynamic>> fetchAdminStats() async {
    try {
      final res = await http.get(Uri.parse(ApiEndpoints.adminStats)).timeout(const Duration(seconds: 6));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': '$e'};
    }
  }

  Future<List<UserModel>> fetchAdminUsers({String? adminEmail}) async {
    try {
      final res = await http.get(Uri.parse(ApiEndpoints.adminUsers), headers: _adminHeaders(adminEmail)).timeout(const Duration(seconds: 6));
      final body = json.decode(utf8.decode(res.bodyBytes));
      if (body['success'] == true && body['data'] is List) {
        return (body['data'] as List).map((e) => UserModel.fromJson(e)).toList();
      }
    } catch (_) {}
    return [];
  }

  Future<Map<String, dynamic>> toggleAdminUserStatus(String userId, {String? adminEmail}) async {
    try {
      final res = await http
          .patch(Uri.parse(ApiEndpoints.adminUsers), headers: _adminHeaders(adminEmail), body: json.encode({'userId': userId}))
          .timeout(const Duration(seconds: 6));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': '$e'};
    }
  }

  Future<List<Map<String, dynamic>>> fetchAdminCompanies() async {
    try {
      final res = await http.get(Uri.parse(ApiEndpoints.adminCompanies)).timeout(const Duration(seconds: 6));
      final body = json.decode(utf8.decode(res.bodyBytes));
      if (body['success'] == true && body['data'] is List) {
        return (body['data'] as List).cast<Map<String, dynamic>>();
      }
    } catch (_) {}
    return [];
  }

  Future<Map<String, dynamic>> toggleCompanyVerified(String id, bool isVerified, {String? adminEmail}) async {
    try {
      final res = await http
          .patch(
            Uri.parse(ApiEndpoints.adminCompanies),
            headers: _adminHeaders(adminEmail),
            body: json.encode({'id': id, 'isVerified': isVerified}),
          )
          .timeout(const Duration(seconds: 6));
      return json.decode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (e) {
      return {'success': false, 'message': '$e'};
    }
  }

  Future<List<Map<String, dynamic>>> fetchAdminChatTickets() async {
    try {
      final res = await http.get(Uri.parse(ApiEndpoints.adminChatbox)).timeout(const Duration(seconds: 6));
      final body = json.decode(utf8.decode(res.bodyBytes));
      if (body['success'] == true && body['data'] is List) {
        return (body['data'] as List).cast<Map<String, dynamic>>();
      }
    } catch (_) {}
    return [];
  }

  static List<JobModel> _getFallbackJobs() {
    return [
      JobModel(
        id: 'job-01',
        title: 'Lead AI Engineer (LLM & Agent)',
        companyName: 'Công Ty Cổ Phần Tuyển Dụng Việt Nam',
        location: 'Hà Nội',
        region: 'Miền Bắc',
        employmentType: 'Full-time',
        salary: 60000000,
        description: 'Nghiên cứu và phát triển hệ thống Agentic AI, RAG pipeline.',
        requirements: 'Python, PyTorch, LangChain, Next.js',
        benefits: 'Lương tháng 13, bảo hiểm PVI Care, MacBook Pro M3',
        deadline: '30/12/2026',
        status: 'Open',
        applicationsCount: 12,
        isUrgent: true,
        isImmediate: true,
        aiMatchScore: 95,
      ),
      JobModel(
        id: 'job-02',
        title: 'Chuyên Viên Phát Triển Ứng Dụng Flutter',
        companyName: 'Công Ty Cổ Phần Công Nghệ VNG',
        location: 'Hồ Chí Minh',
        region: 'Miền Nam',
        employmentType: 'Full-time',
        salary: 35000000,
        description: 'Xây dựng ứng dụng tìm việc & tuyển dụng đa nền tảng Flutter.',
        requirements: 'Flutter, Dart, REST API, Clean Architecture',
        benefits: 'Thưởng quý, gym, bảo hiểm cao cấp',
        deadline: '25/12/2026',
        status: 'Open',
        applicationsCount: 18,
        isUrgent: true,
        isImmediate: false,
        aiMatchScore: 92,
      ),
    ];
  }
}
