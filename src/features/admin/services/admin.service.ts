import { ApiResponse } from '@/types/api';
import { apiClient } from '@/lib/api/client';
import { User, RecruiterProfile, ContactTicket, ContactStatus, AllowedPortal } from '@/types/common';
import { mockCompanies, DashboardStats } from '../data/mockAdmin';

export class AdminService {
  public async getDashboardStats(): Promise<ApiResponse<DashboardStats>> {
    return apiClient.get<DashboardStats>('/api/admin/stats');
  }

  public async getUsers(): Promise<ApiResponse<User[]>> {
    return apiClient.get<User[]>('/api/admin/users');
  }

  public async toggleUserStatus(userId: string): Promise<ApiResponse<User | null>> {
    return apiClient.patch<User | null>('/api/admin/users', { userId });
  }

  public async deleteUser(userId: string): Promise<ApiResponse<{ id: string } | null>> {
    return apiClient.delete<{ id: string } | null>(`/api/admin/users?userId=${encodeURIComponent(userId)}`);
  }

  /**
   * Cập nhật danh sách cổng đăng nhập được phép của một tài khoản.
   * @param userId - MongoDB ObjectId của user
   * @param allowedPortals - Mảng portal được phép (rỗng = quyền mặc định theo role)
   */
  public async updateUserPermissions(
    userId: string,
    allowedPortals: AllowedPortal[]
  ): Promise<ApiResponse<User | null>> {
    return apiClient.patch<User | null>(`/api/admin/users/${userId}/permissions`, { allowedPortals });
  }

  public async getCompanies(): Promise<ApiResponse<any[]>> {
    return apiClient.get<any[]>('/api/admin/companies');
  }

  public async getContacts(): Promise<ApiResponse<ContactTicket[]>> {
    return apiClient.get<ContactTicket[]>('/api/contact');
  }

  public async updateContact(id: string, status: ContactStatus, adminNote?: string): Promise<ApiResponse<ContactTicket>> {
    return apiClient.patch<ContactTicket>('/api/contact', { id, status, adminNote });
  }

  public async deleteContact(id: string): Promise<ApiResponse<{ id: string }>> {
    return apiClient.delete<{ id: string }>(`/api/contact?id=${id}`);
  }
}

export const adminService = new AdminService();
