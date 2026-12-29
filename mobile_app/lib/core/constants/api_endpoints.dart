import 'dart:io' show Platform;
import 'package:flutter/foundation.dart' show kIsWeb;

class ApiEndpoints {
  static String get baseUrl {
    if (kIsWeb) {
      final host = Uri.base.host.isEmpty ? 'localhost' : Uri.base.host;
      return 'http://$host:3000/api';
    }
    try {
      if (Platform.isAndroid) {
        // Dùng adb reverse tcp:3000 tcp:3000 (hoạt động trên cả MuMu Player, Emulator & điện thoại thật)
        return 'http://127.0.0.1:3000/api';
      } else if (Platform.isIOS) {
        return 'http://localhost:3000/api';
      }
    } catch (_) {}
    return 'http://localhost:3000/api';
  }

  // Auth & RBAC
  static String get login => '$baseUrl/auth/login';
  static String get register => '$baseUrl/auth/register';
  static String get registerRecruiter => '$baseUrl/auth/register-recruiter';
  static String get verifyOtp => '$baseUrl/auth/verify-otp';
  static String get oauth => '$baseUrl/auth/oauth';

  // Jobs & Applications
  static String get jobs => '$baseUrl/jobs';
  static String jobDetail(String id) => '$baseUrl/jobs/$id';
  static String get applications => '$baseUrl/applications';

  // AI Engine
  static String get recommendJobs => '$baseUrl/ai/recommend-jobs';
  static String get mockInterview => '$baseUrl/ai/mock-interview';
  static String get aiChat => '$baseUrl/ai/chat';

  // Profile, Notifications & Contact
  static String profile(String email) => '$baseUrl/profile?email=${Uri.encodeComponent(email)}';
  static String get profilePost => '$baseUrl/profile';
  static String notifications(String email) => '$baseUrl/notifications?email=${Uri.encodeComponent(email)}';
  static String get notificationsPatch => '$baseUrl/notifications';
  static String get contact => '$baseUrl/contact';

  // VIP & Payments
  static String vipTransactions({String? email}) =>
      email != null && email.isNotEmpty
          ? '$baseUrl/vip-transactions?email=${Uri.encodeComponent(email)}'
          : '$baseUrl/vip-transactions';
  static String get vnpayCreate => '$baseUrl/vnpay/create-payment';
  static String get momoCreate => '$baseUrl/payments/momo/create';
  static String get zalopayCreate => '$baseUrl/payments/zalopay/create';

  // Admin Portal
  static String get adminStats => '$baseUrl/admin/stats';
  static String get adminUsers => '$baseUrl/admin/users';
  static String get adminCompanies => '$baseUrl/admin/companies';
  static String get adminGovernance => '$baseUrl/admin/governance';
  static String get adminChatbox => '$baseUrl/admin/chatbox';
  static String get adminNotifications => '$baseUrl/admin/notifications';
}
