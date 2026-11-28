import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin-guard";
import {
  ImportSubmissionSchema,
  inspectAuthorizedSourceUrl,
} from "@/lib/importer/content-importer";
import { recordAuditLog } from "@/lib/security/audit";

export async function GET(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const inspectUrl = searchParams.get("inspectUrl");
  if (inspectUrl) {
    try {
      const metadata = await inspectAuthorizedSourceUrl(inspectUrl);
      return NextResponse.json({ metadata });
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "URL inválida." },
        { status: 400 }
      );
    }
  }

  const jobs = await prisma.contentImportJob.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ jobs });
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireAdmin();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const parsed = ImportSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados de importação inválidos." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const job = await prisma.contentImportJob.create({
    data: {
      sourceType: data.sourceType,
      sourceUrl: data.sourceUrl || null,
      submittedById: user!.id,
      status: "PENDING_REVIEW",
      extractedTitle: data.extractedTitle,
      extractedDescription: data.extractedDescription,
      extractedThumbnail: data.extractedThumbnail || "/api/thumbnails/velvet-midnight",
      extractedDurationSec: data.extractedDurationSec,
      extractedResolution: data.extractedResolution,
      producerName: data.producerName,
      licenseType: data.licenseType,
      licenseDocumentRef: data.licenseDocumentRef,
      rightsHolderName: data.rightsHolderName,
    },
  });

  await recordAuditLog({
    actorUserId: user!.id,
    action: "IMPORT_JOB_SUBMITTED",
    targetType: "ContentImportJob",
    targetId: job.id,
    details: { licenseType: data.licenseType, rightsHolderName: data.rightsHolderName },
  });

  return NextResponse.json({ job }, { status: 201 });
}
