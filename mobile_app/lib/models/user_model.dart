class UserModel {
  final String id;
  final String name;
  final String email;
  final String role; // 'Candidate' | 'Recruiter' | 'Admin'
  final String status;
  final String? avatar;
  final String? phone;
  final String? profession;
  final String? location;
  final String? bio;
  final String? experience;
  final String? education;
  final String? companyName;
  final String? taxCode;
  final bool isVerified;
  final List<String> skills;

  UserModel({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.status = 'Active',
    this.avatar,
    this.phone,
    this.profession,
    this.location,
    this.bio,
    this.experience,
    this.education,
    this.companyName,
    this.taxCode,
    this.isVerified = true,
    this.skills = const [],
  });

  UserModel copyWith({
    String? id,
    String? name,
    String? email,
    String? role,
    String? status,
    String? avatar,
    String? phone,
    String? profession,
    String? location,
    String? bio,
    String? experience,
    String? education,
    String? companyName,
    String? taxCode,
    bool? isVerified,
    List<String>? skills,
  }) {
    return UserModel(
      id: id ?? this.id,
      name: name ?? this.name,
      email: email ?? this.email,
      role: role ?? this.role,
      status: status ?? this.status,
      avatar: avatar ?? this.avatar,
      phone: phone ?? this.phone,
      profession: profession ?? this.profession,
      location: location ?? this.location,
      bio: bio ?? this.bio,
      experience: experience ?? this.experience,
      education: education ?? this.education,
      companyName: companyName ?? this.companyName,
      taxCode: taxCode ?? this.taxCode,
      isVerified: isVerified ?? this.isVerified,
      skills: skills ?? this.skills,
    );
  }

  factory UserModel.fromJson(Map<String, dynamic> json) {
    final rawSkills = json['skills'];
    List<String> parsedSkills = [];
    if (rawSkills is List) {
      parsedSkills = rawSkills.map((e) => e.toString()).toList();
    } else if (rawSkills is String && rawSkills.trim().isNotEmpty) {
      parsedSkills = rawSkills.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty).toList();
    }

    return UserModel(
      id: json['id']?.toString() ?? json['_id']?.toString() ?? '',
      name: json['name']?.toString() ?? json['fullName']?.toString() ?? json['email']?.toString().split('@').first ?? 'Người dùng',
      email: json['email']?.toString() ?? '',
      role: json['role']?.toString() ?? 'Candidate',
      status: json['status']?.toString() ?? 'Active',
      avatar: json['avatar']?.toString(),
      phone: json['phone']?.toString(),
      profession: json['profession']?.toString() ?? json['title']?.toString() ?? 'Kỹ sư Phần mềm',
      location: json['location']?.toString() ?? 'Hà Nội',
      bio: json['bio']?.toString() ?? '',
      experience: json['experience']?.toString() ?? '',
      education: json['education']?.toString() ?? '',
      companyName: json['companyName']?.toString(),
      taxCode: json['taxCode']?.toString(),
      isVerified: json['isVerified'] == true,
      skills: parsedSkills,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'email': email,
      'role': role,
      'status': status,
      'avatar': avatar,
      'phone': phone,
      'profession': profession,
      'location': location,
      'bio': bio,
      'experience': experience,
      'education': education,
      'companyName': companyName,
      'taxCode': taxCode,
      'isVerified': isVerified,
      'skills': skills,
    };
  }
}
