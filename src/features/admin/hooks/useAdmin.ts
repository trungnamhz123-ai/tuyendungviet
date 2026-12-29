'use client';

import { useState, useEffect, useCallback } from 'react';
import { adminService } from '../services/admin.service';
import { DashboardStats } from '../data/mockAdmin';
import { User, RecruiterProfile, ContactTicket, ContactStatus, AllowedPortal } from '@/types/common';

export const useAdmin = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [companies, setCompanies] = useState<RecruiterProfile[]>([]);
  const [contacts, setContacts] = useState<ContactTicket[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, usersRes, companiesRes, contactsRes] = await Promise.all([
        adminService.getDashboardStats(),
        adminService.getUsers(),
        adminService.getCompanies(),
        adminService.getContacts(),
      ]);

      if (statsRes.success) setStats(statsRes.data);
      if (usersRes.success) setUsers(usersRes.data);
      if (companiesRes.success) setCompanies(companiesRes.data);
      if (contactsRes.success) setContacts(contactsRes.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Xảy ra lỗi khi tải dữ liệu Admin');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggleUserStatus = useCallback(async (userId: string) => {
    try {
      const res = await adminService.toggleUserStatus(userId);
      if (res.success && res.data) {
        setUsers((prev) => prev.map((u) => (u.id === userId ? res.data! : u)));
      }
      return res;
    } catch (err: unknown) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Thao tác thất bại',
        data: null,
        timestamp: new Date().toISOString(),
      };
    }
  }, []);

  /**
   * Cập nhật phân quyền cổng đăng nhập cho user.
   * @param userId - MongoDB ObjectId
   * @param allowedPortals - Mảng portal được phép (rỗng = mặc định theo role)
   */
  const updateUserPermissions = useCallback(async (userId: string, allowedPortals: AllowedPortal[]) => {
    try {
      const res = await adminService.updateUserPermissions(userId, allowedPortals);
      if (res.success && res.data) {
        setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, allowedPortals: res.data!.allowedPortals } : u)));
      }
      return res;
    } catch (err: unknown) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Cập nhật phân quyền thất bại',
        data: null,
        timestamp: new Date().toISOString(),
      };
    }
  }, []);

  const deleteUser = useCallback(async (userId: string) => {
    try {
      const res = await adminService.deleteUser(userId);
      if (res.success) {
        setUsers((prev) => prev.filter((u) => u.id !== userId));
      }
      return res;
    } catch (err: unknown) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Xóa tài khoản thất bại',
        data: null,
        timestamp: new Date().toISOString(),
      };
    }
  }, []);

  const updateContactStatus = useCallback(
    async (id: string, status: ContactStatus, adminNote?: string) => {
      try {
        const res = await adminService.updateContact(id, status, adminNote);
        if (res.success && res.data) {
          setContacts((prev) => prev.map((c) => (c.id === id ? res.data! : c)));
          return true;
        }
        return false;
      } catch (err) {
        console.error('Failed to update contact:', err);
        return false;
      }
    },
    []
  );

  const deleteContact = useCallback(async (id: string) => {
    try {
      const res = await adminService.deleteContact(id);
      if (res.success) {
        setContacts((prev) => prev.filter((c) => c.id !== id));
        return true;
      }
      return false;
    } catch (err) {
      console.error('Failed to delete contact:', err);
      return false;
    }
  }, []);

  return {
    stats,
    users,
    companies,
    contacts,
    loading,
    error,
    toggleUserStatus,
    deleteUser,
    updateUserPermissions,
    updateContactStatus,
    deleteContact,
    refresh,
  };
};
