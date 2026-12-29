export interface JobFormData {
  title?: string;
  location?: string;
  salary?: number | string;
  employmentType?: string;
  description?: string;
  requirements?: string;
  benefits?: string;
  deadline?: string;
  isUrgent?: boolean;
  isImmediate?: boolean;
}

export const validateJobForm = (data: JobFormData): Record<string, string> => {
  const errors: Record<string, string> = {};

  if (!data.title || data.title.trim().length < 3) {
    errors.title = 'Vui lòng nhập tiêu đề tuyển dụng (tối thiểu 3 ký tự)';
  }

  if (!data.location || !data.location.trim()) {
    errors.location = 'Vui lòng nhập địa điểm làm việc';
  }

  const salaryNumber = Number(data.salary);
  if (data.salary === undefined || data.salary === '' || isNaN(salaryNumber) || salaryNumber <= 0) {
    errors.salary = 'Vui lòng nhập mức lương hợp lệ (VNĐ)';
  }

  if (!data.employmentType || !data.employmentType.trim()) {
    errors.employmentType = 'Vui lòng chọn hình thức làm việc';
  }

  if (!data.description || !data.description.trim()) {
    errors.description = 'Vui lòng nhập mô tả công việc';
  }

  if (!data.requirements || !data.requirements.trim()) {
    errors.requirements = 'Vui lòng nhập yêu cầu công việc';
  }

  if (!data.benefits || !data.benefits.trim()) {
    errors.benefits = 'Vui lòng nhập quyền lợi dành cho ứng viên';
  }

  if (!data.deadline || !data.deadline.trim()) {
    errors.deadline = 'Vui lòng chọn hạn nộp hồ sơ';
  }

  return errors;
};
