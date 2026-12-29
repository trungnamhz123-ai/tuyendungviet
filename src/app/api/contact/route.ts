import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { ContactModel, IContactDocument } from '@/lib/db/models/Contact';
import { ContactTicket } from '@/types/common';
import { mockContacts } from '@/features/admin/data/mockAdmin';
import { pushNotification } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

// In-memory fallback
let contactStore: ContactTicket[] = [...mockContacts];

export async function GET() {
  try {
    await dbConnect();
    let contacts = await ContactModel.find({}).sort({ createdAt: -1 });

    if (!contacts || contacts.length === 0) {
      // Seed mockContacts vào MongoDB nếu rỗng
      const seeded = mockContacts.map((c) => ({
        ticketId: c.ticketId,
        fullName: c.fullName,
        email: c.email,
        phone: c.phone || '',
        category: c.category || 'candidate_support',
        subject: c.subject,
        message: c.message,
        status: c.status || 'pending',
        adminNote: c.adminNote || '',
      }));
      contacts = await ContactModel.insertMany(seeded);
    }

    const data: ContactTicket[] = contacts.map((c: IContactDocument) => ({
      id: c._id ? c._id.toString() : c.ticketId,
      ticketId: c.ticketId,
      fullName: c.fullName,
      email: c.email,
      phone: c.phone,
      category: c.category,
      subject: c.subject,
      message: c.message,
      status: c.status,
      adminNote: c.adminNote,
      createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: c.updatedAt ? new Date(c.updatedAt).toISOString() : undefined,
    }));

    return NextResponse.json({
      success: true,
      message: 'Lấy danh sách yêu cầu liên hệ từ CSDL thành công',
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.warn('MongoDB Contact GET Error, using local fallback:', error);
    return NextResponse.json({
      success: true,
      message: 'Lấy danh sách yêu cầu liên hệ thành công (Local Fallback)',
      data: contactStore,
      timestamp: new Date().toISOString(),
    });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { fullName, email, phone, category, subject, message } = body;

    if (!fullName || !email || !message) {
      return NextResponse.json(
        {
          success: false,
          message: 'Vui lòng điền đầy đủ Họ tên, Email và Nội dung tin nhắn.',
        },
        { status: 400 }
      );
    }

    const ticketId = `TDV-${Date.now().toString().slice(-6)}`;
    let createdTicket: ContactTicket;

    try {
      await dbConnect();
      const doc = await ContactModel.create({
        ticketId,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone?.trim() || '',
        category: category || 'candidate_support',
        subject: subject?.trim() || 'Góp ý / Hỗ trợ từ website',
        message: message.trim(),
        status: 'pending',
      });

      createdTicket = {
        id: doc._id.toString(),
        ticketId: doc.ticketId,
        fullName: doc.fullName,
        email: doc.email,
        phone: doc.phone,
        category: doc.category,
        subject: doc.subject,
        message: doc.message,
        status: doc.status,
        createdAt: doc.createdAt.toISOString(),
      };
    } catch (dbErr) {
      console.warn('MongoDB Contact Create Error, using local store:', dbErr);
      createdTicket = {
        id: `ct-${Date.now()}`,
        ticketId,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone?.trim() || '',
        category: category || 'candidate_support',
        subject: subject?.trim() || 'Góp ý / Hỗ trợ từ website',
        message: message.trim(),
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
    }

    // Luôn lưu vào local in-memory store để bảo toàn
    contactStore = [createdTicket, ...contactStore];

    // 🔔 Real-time push thông báo đến trang Admin
    try {
      pushNotification({
        title: 'Tin nhắn liên hệ & góp ý mới',
        message: `${fullName} (${email}) gửi góp ý: "${subject || 'Hỗ trợ'}" - "${message.slice(0, 80)}${message.length > 80 ? '...' : ''}"`,
        type: 'contact',
        link: '/contacts',
      });
    } catch (e) {
      console.warn('Push notif error:', e);
    }

    return NextResponse.json({
      success: true,
      message: 'Gửi yêu cầu liên hệ thành công! Đội ngũ tư vấn sẽ phản hồi bạn trong vòng 2-4 giờ làm việc.',
      data: createdTicket,
    });
  } catch (error) {
    console.error('Contact POST API Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Có lỗi xảy ra trong quá trình gửi liên hệ. Vui lòng thử lại.',
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, status, adminNote } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Thiếu mã định danh yêu cầu liên hệ (id)' },
        { status: 400 }
      );
    }

    let updatedTicket: ContactTicket | null = null;

    try {
      await dbConnect();
      const updateData: any = {};
      if (status) updateData.status = status;
      if (adminNote !== undefined) updateData.adminNote = adminNote;

      let doc = null;
      if (id.startsWith('ct-') || id.startsWith('TDV-')) {
        doc = await ContactModel.findOneAndUpdate({ ticketId: id }, updateData, { new: true });
      } else {
        doc = await ContactModel.findByIdAndUpdate(id, updateData, { new: true });
      }

      if (doc) {
        updatedTicket = {
          id: doc._id.toString(),
          ticketId: doc.ticketId,
          fullName: doc.fullName,
          email: doc.email,
          phone: doc.phone,
          category: doc.category,
          subject: doc.subject,
          message: doc.message,
          status: doc.status,
          adminNote: doc.adminNote,
          createdAt: doc.createdAt.toISOString(),
          updatedAt: doc.updatedAt.toISOString(),
        };
      }
    } catch (dbErr) {
      console.warn('MongoDB Contact Update Error, fallback local:', dbErr);
    }

    if (!updatedTicket) {
      contactStore = contactStore.map((ticket) => {
        if (ticket.id === id || ticket.ticketId === id) {
          updatedTicket = {
            ...ticket,
            ...(status ? { status } : {}),
            ...(adminNote !== undefined ? { adminNote } : {}),
            updatedAt: new Date().toISOString(),
          };
          return updatedTicket;
        }
        return ticket;
      });
    }

    if (!updatedTicket) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy yêu cầu liên hệ tương ứng' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Cập nhật trạng thái liên hệ thành công',
      data: updatedTicket,
    });
  } catch (error) {
    console.error('Contact PATCH API Error:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi cập nhật yêu cầu liên hệ' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Thiếu mã định danh yêu cầu liên hệ (id)' },
        { status: 400 }
      );
    }

    try {
      await dbConnect();
      if (id.startsWith('ct-') || id.startsWith('TDV-')) {
        await ContactModel.findOneAndDelete({ ticketId: id });
      } else {
        await ContactModel.findByIdAndDelete(id);
      }
    } catch (dbErr) {
      console.warn('MongoDB Contact Delete Error, fallback local:', dbErr);
    }

    contactStore = contactStore.filter((ticket) => ticket.id !== id && ticket.ticketId !== id);

    return NextResponse.json({
      success: true,
      message: 'Đã xóa yêu cầu liên hệ thành công',
      data: { id },
    });
  } catch (error) {
    console.error('Contact DELETE API Error:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi xóa yêu cầu liên hệ' },
      { status: 500 }
    );
  }
}
