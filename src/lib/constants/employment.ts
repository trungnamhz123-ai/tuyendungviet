export interface EmploymentTypeOption {
  value: string;
  label: string;
}

export const EMPLOYMENT_TYPES: EmploymentTypeOption[] = [
  { value: 'Full-time', label: 'Toàn thời gian (Full-time)' },
  { value: 'Part-time', label: 'Bán thời gian (Part-time)' },
  { value: 'Remote', label: 'Làm việc từ xa (Remote)' },
  { value: 'Internship', label: 'Thực tập sinh (Internship)' },
];
