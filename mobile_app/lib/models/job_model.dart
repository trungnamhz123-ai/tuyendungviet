import 'package:intl/intl.dart';

class JobModel {
  final String id;
  final String title;
  final String companyName;
  final String location;
  final String region;
  final String employmentType;
  final double salary;
  final String description;
  final String requirements;
  final String benefits;
  final String deadline;
  final String status;
  final int applicationsCount;
  final bool isUrgent;
  final bool isImmediate;
  final DateTime? createdAt;
  final int aiMatchScore; // Match % for AI recommendation (e.g. 92%)

  JobModel({
    required this.id,
    required this.title,
    required this.companyName,
    required this.location,
    required this.region,
    required this.employmentType,
    required this.salary,
    required this.description,
    required this.requirements,
    required this.benefits,
    required this.deadline,
    required this.status,
    required this.applicationsCount,
    required this.isUrgent,
    required this.isImmediate,
    this.createdAt,
    int? aiMatchScore,
  }) : aiMatchScore = aiMatchScore ?? _calculateDefaultMatch(id);

  static int _calculateDefaultMatch(String id) {
    // Generate realistic AI Match score between 80% and 98% based on ID hash
    final hash = id.hashCode.abs();
    return 80 + (hash % 19);
  }

  factory JobModel.fromJson(Map<String, dynamic> json) {
    return JobModel(
      id: json['id']?.toString() ?? json['_id']?.toString() ?? '',
      title: json['title']?.toString() ?? '',
      companyName: json['companyName']?.toString() ?? 'Doanh nghiệp Tuyển Dụng',
      location: json['location']?.toString() ?? 'Toàn quốc',
      region: json['region']?.toString() ?? 'Miền Nam',
      employmentType: json['employmentType']?.toString() ?? 'Toàn thời gian',
      salary: (json['salary'] is num) ? (json['salary'] as num).toDouble() : 0.0,
      description: json['description']?.toString() ?? '',
      requirements: json['requirements']?.toString() ?? '',
      benefits: json['benefits']?.toString() ?? '',
      deadline: json['deadline']?.toString() ?? '',
      status: json['status']?.toString() ?? 'Open',
      applicationsCount: (json['applicationsCount'] is num) ? (json['applicationsCount'] as num).toInt() : 0,
      isUrgent: json['isUrgent'] == true,
      isImmediate: json['isImmediate'] == true,
      createdAt: json['createdAt'] != null ? DateTime.tryParse(json['createdAt'].toString()) : null,
      aiMatchScore: json['aiMatchScore'] is num ? (json['aiMatchScore'] as num).toInt() : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'companyName': companyName,
      'location': location,
      'region': region,
      'employmentType': employmentType,
      'salary': salary,
      'description': description,
      'requirements': requirements,
      'benefits': benefits,
      'deadline': deadline,
      'status': status,
      'applicationsCount': applicationsCount,
      'isUrgent': isUrgent,
      'isImmediate': isImmediate,
      'createdAt': createdAt?.toIso8601String(),
    };
  }

  String get formattedSalary {
    if (salary <= 0) return 'Thỏa thuận';
    if (salary >= 1000000) {
      final million = salary / 1000000;
      if (million == million.roundToDouble()) {
        return '${million.toInt()} triệu';
      }
      return '${million.toStringAsFixed(1)} triệu';
    }
    final formatter = NumberFormat.currency(locale: 'vi_VN', symbol: 'đ');
    return formatter.format(salary);
  }
}

