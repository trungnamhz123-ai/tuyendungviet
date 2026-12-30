import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const email = (searchParams.get('email') || '').trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ success: false, message: 'Thiếu email người dùng.' }, { status: 400 });
    }

    await dbConnect();
    const user = await UserModel.findOne({ email }).lean();
    if (!user) {
      return NextResponse.json({
        success: true,
        dbSynced: true,
        data: { profile: null, cv: null, aiEvaluation: null },
      });
    }

    return NextResponse.json({
      success: true,
      dbSynced: true,
      data: {
        profile: {
          fullName: user.fullName || '',
          phone: user.phone || '',
          title: user.title || '',
          location: user.location || '',
          bio: user.bio || '',
          skills: user.skills || '',
          experience: user.experience || '',
          education: user.education || '',
        },
        cv: user.cv || null,
        aiConsent: user.aiConsent || { accepted: false, policyVersion: 'v3.4' },
        recruiterTermsConsent: user.recruiterTermsConsent || { accepted: false, policyVersion: 'v1.0' },
        aiEvaluation: user.aiEvaluation || null,
      },
    });
  } catch (error) {
    console.error('[Profile GET] DB sync error:', error);
    return NextResponse.json({
      success: false,
      dbSynced: false,
      message: 'Không thể kết nối cơ sở dữ liệu.',
    }, { status: 503 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ success: false, message: 'Thiếu email người dùng.' }, { status: 400 });
    }

    await dbConnect();

    const updateFields: Record<string, unknown> = {};

    if (body.profile && typeof body.profile === 'object') {
      const p = body.profile;
      if (p.fullName !== undefined) updateFields.fullName = String(p.fullName);
      if (p.phone !== undefined) updateFields.phone = String(p.phone);
      if (p.title !== undefined) updateFields.title = String(p.title);
      if (p.location !== undefined) updateFields.location = String(p.location);
      if (p.bio !== undefined) updateFields.bio = String(p.bio);
      if (p.skills !== undefined) updateFields.skills = String(p.skills);
      if (p.experience !== undefined) updateFields.experience = String(p.experience);
      if (p.education !== undefined) updateFields.education = String(p.education);
    }

    if (body.removeCv === true) {
      updateFields.cv = null;
      updateFields.aiEvaluation = null;
    } else if (body.cv && typeof body.cv === 'object') {
      updateFields.cv = {
        name: String(body.cv.name || ''),
        size: String(body.cv.size || ''),
        uploadedAt: String(body.cv.uploadedAt || new Date().toLocaleDateString('vi-VN')),
        mimeType: body.cv.mimeType ? String(body.cv.mimeType) : undefined,
        base64: body.cv.base64 ? String(body.cv.base64) : undefined,
        extractedText: body.cv.extractedText ? String(body.cv.extractedText) : undefined,
        isUploaded: true,
      };
    }

    if (body.aiConsent && typeof body.aiConsent === 'object') {
      const accepted = Boolean(body.aiConsent.accepted);
      updateFields.aiConsent = {
        accepted,
        acceptedAt: accepted ? new Date() : undefined,
        revokedAt: accepted ? null : new Date(),
        policyVersion: String(body.aiConsent.policyVersion || 'v3.4'),
      };
      if (!accepted) {
        updateFields.aiEvaluation = null;
      }
    }

    if (body.recruiterTermsConsent && typeof body.recruiterTermsConsent === 'object') {
      const accepted = Boolean(body.recruiterTermsConsent.accepted);
      updateFields.recruiterTermsConsent = {
        accepted,
        acceptedAt: accepted ? new Date() : undefined,
        revokedAt: accepted ? null : new Date(),
        policyVersion: String(body.recruiterTermsConsent.policyVersion || 'v1.0'),
      };
    }

    if (body.aiEvaluation && typeof body.aiEvaluation === 'object') {
      updateFields.aiEvaluation = {
        ...body.aiEvaluation,
        updatedAt: new Date(),
      };
    }

    const updated = await UserModel.findOneAndUpdate(
      { email },
      { $set: updateFields, $setOnInsert: { email, role: 'Candidate', status: 'Active' } },
      { upsert: true, new: true }
    ).lean();

    return NextResponse.json({
      success: true,
      dbSynced: true,
      data: {
        cv: updated?.cv || null,
        aiConsent: updated?.aiConsent || { accepted: false, policyVersion: 'v3.4' },
        recruiterTermsConsent: updated?.recruiterTermsConsent || { accepted: false, policyVersion: 'v1.0' },
        aiEvaluation: updated?.aiEvaluation || null,
      },
    });
  } catch (error) {
    console.error('[Profile PUT] DB sync error:', error);
    return NextResponse.json({
      success: false,
      dbSynced: false,
      message: 'Không thể lưu dữ liệu lên cơ sở dữ liệu.',
    }, { status: 503 });
  }
}
