import { dbConnect } from '@/lib/db/mongodb';
import { VipPackageModel, PaymentGatewayConfigModel } from '@/lib/db/models/VipPackage';
import {
  RecruiterPackageConfig,
  RecruiterPackageId,
  CandidatePackageConfig,
  CandidatePackageId,
  PaymentGatewayConfig,
  getLiveRecruiterPackages,
  getLiveRecruiterPackageList,
  updateLiveRecruiterPackage,
  getLiveCandidatePackages,
  getLiveCandidatePackageList,
  updateLiveCandidatePackage,
  getLivePaymentGatewayConfig,
  updateLivePaymentGatewayConfig,
  resetLiveRecruiterPackages,
  resetLiveCandidatePackages,
} from '@/lib/recruiter/packages';

export async function syncPackagesFromDb(): Promise<void> {
  try {
    await dbConnect();
    const docs = await VipPackageModel.find({}).lean();
    if (docs.length === 0) {
      // Seed defaults into DB if collection is empty
      const recList = getLiveRecruiterPackageList();
      const candList = getLiveCandidatePackageList();
      for (const p of recList) {
        await VipPackageModel.updateOne(
          { packageId: p.id },
          {
            $setOnInsert: {
              packageId: p.id,
              targetType: 'recruiter',
              name: p.name,
              tier: p.tier,
              durationDays: p.durationDays,
              priceVnd: p.priceVnd,
              priceLabel: p.priceLabel,
              maxActiveJobs: p.maxActiveJobs,
              priorityWeight: p.priorityWeight,
              badgeLabel: p.badgeLabel,
              requiresVerifiedBusiness: p.requiresVerifiedBusiness,
              pushTopPerDay: p.pushTopPerDay,
              aiJdLimit: p.aiJdLimit,
              aiCvScoringLimit: p.aiCvScoringLimit,
              talentUnlockLimit: p.talentUnlockLimit,
              highlights: p.highlights,
              expiryBehavior: p.expiryBehavior,
              isPaymentEnabled: p.isPaymentEnabled !== false,
            },
          },
          { upsert: true }
        );
      }
      for (const c of candList) {
        await VipPackageModel.updateOne(
          { packageId: c.id },
          {
            $setOnInsert: {
              packageId: c.id,
              targetType: 'candidate',
              name: c.name,
              priceVnd: c.monthlyPriceVnd,
              annualDiscountPct: c.annualDiscountPct,
              badgeLabel: c.badgeLabel,
              highlights: c.highlights,
              isFeatured: c.isFeatured,
              isPaymentEnabled: c.isPaymentEnabled !== false,
            },
          },
          { upsert: true }
        );
      }
    } else {
      const recMap = getLiveRecruiterPackages();
      const candMap = getLiveCandidatePackages();
      for (const raw of docs as Array<Record<string, unknown>>) {
        const pkgId = String(raw.packageId || '');
        if (raw.targetType === 'recruiter' && pkgId in recMap) {
          updateLiveRecruiterPackage(pkgId as RecruiterPackageId, {
            name: String(raw.name || recMap[pkgId as RecruiterPackageId].name),
            priceVnd: Number(raw.priceVnd ?? recMap[pkgId as RecruiterPackageId].priceVnd),
            priceLabel: String(raw.priceLabel || recMap[pkgId as RecruiterPackageId].priceLabel),
            maxActiveJobs: raw.maxActiveJobs === null ? null : Number(raw.maxActiveJobs),
            priorityWeight: Number(raw.priorityWeight ?? recMap[pkgId as RecruiterPackageId].priorityWeight),
            badgeLabel: String(raw.badgeLabel || recMap[pkgId as RecruiterPackageId].badgeLabel),
            requiresVerifiedBusiness: Boolean(raw.requiresVerifiedBusiness),
            pushTopPerDay: Number(raw.pushTopPerDay ?? 0),
            aiJdLimit: raw.aiJdLimit === null ? null : Number(raw.aiJdLimit),
            aiCvScoringLimit: raw.aiCvScoringLimit === null ? null : Number(raw.aiCvScoringLimit),
            talentUnlockLimit: Number(raw.talentUnlockLimit ?? 0),
            highlights: Array.isArray(raw.highlights) ? raw.highlights.map(String) : undefined,
            expiryBehavior: String(raw.expiryBehavior || ''),
            isPaymentEnabled: raw.isPaymentEnabled !== false,
          });
        } else if (raw.targetType === 'candidate' && pkgId in candMap) {
          updateLiveCandidatePackage(pkgId as CandidatePackageId, {
            name: String(raw.name || candMap[pkgId as CandidatePackageId].name),
            badgeLabel: String(raw.badgeLabel || candMap[pkgId as CandidatePackageId].badgeLabel),
            monthlyPriceVnd: Number(raw.priceVnd ?? candMap[pkgId as CandidatePackageId].monthlyPriceVnd),
            annualDiscountPct: Number(raw.annualDiscountPct ?? 25),
            highlights: Array.isArray(raw.highlights) ? raw.highlights.map(String) : undefined,
            isFeatured: Boolean(raw.isFeatured),
            isPaymentEnabled: raw.isPaymentEnabled !== false,
          });
        }
      }
    }

    const gwDoc = (await PaymentGatewayConfigModel.findOne({ configKey: 'MAIN_GATEWAY' }).lean()) as Record<
      string,
      unknown
    > | null;
    if (!gwDoc) {
      const { updatedAt: _u, ...rest } = getLivePaymentGatewayConfig();
      await PaymentGatewayConfigModel.updateOne(
        { configKey: 'MAIN_GATEWAY' },
        { $setOnInsert: { configKey: 'MAIN_GATEWAY', ...rest } },
        { upsert: true }
      );
    } else {
      updateLivePaymentGatewayConfig({
        enableVnpay: gwDoc.enableVnpay !== false,
        enableMomo: gwDoc.enableMomo !== false,
        enableZalopay: gwDoc.enableZalopay !== false,
        enableVietqr: gwDoc.enableVietqr !== false,
        enableAtm: gwDoc.enableAtm !== false,
        enableCard: gwDoc.enableCard !== false,
        vietqrBankId: String(gwDoc.vietqrBankId || 'MB'),
        vietqrBankName: String(gwDoc.vietqrBankName || ''),
        vietqrAccountNo: String(gwDoc.vietqrAccountNo || ''),
        vietqrAccountName: String(gwDoc.vietqrAccountName || ''),
        transferPrefix: String(gwDoc.transferPrefix || 'TDV'),
        vnpayTmnCode: String(gwDoc.vnpayTmnCode || 'TDVVNP01'),
        vnpayMerchantName: String(gwDoc.vnpayMerchantName || ''),
        allowVatInvoice: gwDoc.allowVatInvoice !== false,
        maintenanceNotice: String(gwDoc.maintenanceNotice || ''),
      });
    }
  } catch {
    // Graceful fallback to in-memory store when MongoDB is unavailable
  }
}

export async function persistRecruiterPackageToDb(pkg: RecruiterPackageConfig): Promise<void> {
  try {
    await dbConnect();
    await VipPackageModel.updateOne(
      { packageId: pkg.id },
      {
        $set: {
          packageId: pkg.id,
          targetType: 'recruiter',
          name: pkg.name,
          tier: pkg.tier,
          durationDays: pkg.durationDays,
          priceVnd: pkg.priceVnd,
          priceLabel: pkg.priceLabel,
          maxActiveJobs: pkg.maxActiveJobs,
          priorityWeight: pkg.priorityWeight,
          badgeLabel: pkg.badgeLabel,
          requiresVerifiedBusiness: pkg.requiresVerifiedBusiness,
          pushTopPerDay: pkg.pushTopPerDay,
          aiJdLimit: pkg.aiJdLimit,
          aiCvScoringLimit: pkg.aiCvScoringLimit,
          talentUnlockLimit: pkg.talentUnlockLimit,
          highlights: pkg.highlights,
          expiryBehavior: pkg.expiryBehavior,
          isPaymentEnabled: pkg.isPaymentEnabled !== false,
        },
      },
      { upsert: true }
    );
  } catch { }
}

export async function persistCandidatePackageToDb(pkg: CandidatePackageConfig): Promise<void> {
  try {
    await dbConnect();
    await VipPackageModel.updateOne(
      { packageId: pkg.id },
      {
        $set: {
          packageId: pkg.id,
          targetType: 'candidate',
          name: pkg.name,
          priceVnd: pkg.monthlyPriceVnd,
          annualDiscountPct: pkg.annualDiscountPct,
          badgeLabel: pkg.badgeLabel,
          highlights: pkg.highlights,
          isFeatured: pkg.isFeatured,
          isPaymentEnabled: pkg.isPaymentEnabled !== false,
        },
      },
      { upsert: true }
    );
  } catch { }
}

export async function persistPaymentGatewayToDb(cfg: PaymentGatewayConfig): Promise<void> {
  try {
    await dbConnect();
    const { updatedAt: _u, ...rest } = cfg;
    await PaymentGatewayConfigModel.updateOne(
      { configKey: 'MAIN_GATEWAY' },
      { $set: { configKey: 'MAIN_GATEWAY', ...rest } },
      { upsert: true }
    );
  } catch { }
}

export async function resetAllPackagesInDb(): Promise<void> {
  const recMap = resetLiveRecruiterPackages();
  const candMap = resetLiveCandidatePackages();
  for (const pkg of Object.values(recMap)) {
    await persistRecruiterPackageToDb(pkg);
  }
  for (const cpkg of Object.values(candMap)) {
    await persistCandidatePackageToDb(cpkg);
  }
}
