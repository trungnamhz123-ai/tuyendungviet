class ApplicationModel {
  final String id;
  final String jobId;
  final String jobTitle;
  final String candidateName;
  final String candidateEmail;
  final String cvUrl;
  final String status; // Pending | Reviewed | Approved | Rejected
  final String appliedAt;

  ApplicationModel({
    required this.id,
    required this.jobId,
    required this.jobTitle,
    required this.candidateName,
    required this.candidateEmail,
    required this.cvUrl,
    required this.status,
    required this.appliedAt,
  });

  factory ApplicationModel.fromJson(Map<String, dynamic> json) {
    return ApplicationModel(
      id: json['id']?.toString() ?? json['_id']?.toString() ?? '',
      jobId: json['jobId']?.toString() ?? '',
      jobTitle: json['jobTitle']?.toString() ?? 'Vị trí ứng tuyển',
      candidateName: json['candidateName']?.toString() ?? 'Ứng viên',
      candidateEmail: json['candidateEmail']?.toString() ?? '',
      cvUrl: json['cvUrl']?.toString() ?? 'CV.pdf',
      status: json['status']?.toString() ?? 'Pending',
      appliedAt: json['appliedAt']?.toString() ?? json['createdAt']?.toString() ?? DateTime.now().toIso8601String(),
    );
  }
}

class CvDataModel {
  final String name;
  final String size;
  final String uploadedAt;
  final String extractedText;
  final bool isUploaded;

  CvDataModel({
    required this.name,
    required this.size,
    required this.uploadedAt,
    required this.extractedText,
    this.isUploaded = true,
  });

  factory CvDataModel.fromJson(Map<String, dynamic> json) {
    return CvDataModel(
      name: json['name']?.toString() ?? 'CV_UngVien.pdf',
      size: json['size']?.toString() ?? '0.4 MB',
      uploadedAt: json['uploadedAt']?.toString() ?? '',
      extractedText: json['extractedText']?.toString() ?? '',
      isUploaded: json['isUploaded'] != false,
    );
  }

  Map<String, dynamic> toJson() => {
        'name': name,
        'size': size,
        'uploadedAt': uploadedAt,
        'extractedText': extractedText,
        'isUploaded': isUploaded,
      };
}

class AiRecommendationResult {
  final String usedProvider;
  final String modelName;
  final int cvScore;
  final String cvLevel;
  final String cvSummary;
  final List<String> cvStrengths;
  final List<String> cvImprovements;
  final List<String> detectedSkills;
  final Map<String, int> jobScores;
  final Map<String, String> jobReasons;

  AiRecommendationResult({
    required this.usedProvider,
    required this.modelName,
    required this.cvScore,
    required this.cvLevel,
    required this.cvSummary,
    required this.cvStrengths,
    required this.cvImprovements,
    required this.detectedSkills,
    required this.jobScores,
    required this.jobReasons,
  });
}

class VipPackageModel {
  final String id;
  final String name;
  final String badgeLabel;
  final int priceVnd;
  final String durationLabel;
  final int annualDiscountPct;
  final bool isPaymentEnabled;
  final bool isFeatured;
  final bool requiresVerifiedBusiness;
  final List<String> highlights;
  final String targetRole; // 'Candidate' | 'Recruiter'

  VipPackageModel({
    required this.id,
    required this.name,
    required this.badgeLabel,
    required this.priceVnd,
    required this.durationLabel,
    this.annualDiscountPct = 25,
    this.isPaymentEnabled = true,
    this.isFeatured = false,
    this.requiresVerifiedBusiness = false,
    this.highlights = const [],
    this.targetRole = 'Candidate',
  });

  factory VipPackageModel.fromJson(Map<String, dynamic> json, {String targetRole = 'Candidate'}) {
    return VipPackageModel(
      id: json['id']?.toString() ?? json['packageId']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Gói VIP',
      badgeLabel: json['badgeLabel']?.toString() ?? json['name']?.toString() ?? 'VIP',
      priceVnd: (json['priceVnd'] as num?)?.toInt() ?? (json['monthlyPriceVnd'] as num?)?.toInt() ?? 0,
      durationLabel: json['durationLabel']?.toString() ?? '30 ngày',
      annualDiscountPct: (json['annualDiscountPct'] as num?)?.toInt() ?? 25,
      isPaymentEnabled: json['isPaymentEnabled'] != false,
      isFeatured: json['isFeatured'] == true,
      requiresVerifiedBusiness: json['requiresVerifiedBusiness'] == true,
      highlights: (json['highlights'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? [],
      targetRole: targetRole,
    );
  }
}

class VipTransactionModel {
  final String transactionCode;
  final String userEmail;
  final String packageId;
  final String packageName;
  final String cycleLabel;
  final int finalPrice;
  final String paymentMethod;
  final String status;
  final int riskScore;
  final String riskLevel;
  final String createdAt;
  final String? expiresAt;
  final int? daysRemaining;

  VipTransactionModel({
    required this.transactionCode,
    required this.userEmail,
    required this.packageId,
    required this.packageName,
    required this.cycleLabel,
    required this.finalPrice,
    required this.paymentMethod,
    required this.status,
    this.riskScore = 10,
    this.riskLevel = 'LOW',
    required this.createdAt,
    this.expiresAt,
    this.daysRemaining,
  });

  factory VipTransactionModel.fromJson(Map<String, dynamic> json) {
    return VipTransactionModel(
      transactionCode: json['transactionCode']?.toString() ?? '',
      userEmail: json['userEmail']?.toString() ?? '',
      packageId: json['packageId']?.toString() ?? '',
      packageName: json['packageName']?.toString() ?? '',
      cycleLabel: json['cycleLabel']?.toString() ?? '30 ngày',
      finalPrice: (json['finalPrice'] as num?)?.toInt() ?? 0,
      paymentMethod: json['paymentMethod']?.toString() ?? 'vietqr',
      status: json['status']?.toString() ?? 'COMPLETED',
      riskScore: (json['riskScore'] as num?)?.toInt() ?? 10,
      riskLevel: json['riskLevel']?.toString() ?? 'LOW',
      createdAt: json['createdAt']?.toString() ?? '',
      expiresAt: json['expiresAt']?.toString(),
      daysRemaining: (json['daysRemaining'] as num?)?.toInt(),
    );
  }
}

class NotificationItemModel {
  final String id;
  final String title;
  final String message;
  final String type;
  final String time;
  final bool isRead;

  NotificationItemModel({
    required this.id,
    required this.title,
    required this.message,
    required this.type,
    required this.time,
    required this.isRead,
  });

  factory NotificationItemModel.fromJson(Map<String, dynamic> json) {
    return NotificationItemModel(
      id: json['id']?.toString() ?? '',
      title: json['title']?.toString() ?? 'Thông báo',
      message: json['message']?.toString() ?? '',
      type: json['type']?.toString() ?? 'system',
      time: json['time']?.toString() ?? 'Vừa xong',
      isRead: json['isRead'] == true,
    );
  }
}
