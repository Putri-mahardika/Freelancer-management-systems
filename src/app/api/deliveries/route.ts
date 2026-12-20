import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { requireSupabaseEnv } from '@/lib/supabase/env';
import { formatSupabaseError } from '@/lib/supabase/errors';
import { getCurrentSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Silakan login terlebih dahulu untuk mengirim hasil kerja.' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const projectId = String(formData.get('ID_Project') || '').trim();
    const fallbackFile = String(formData.get('fallbackFile') || '').trim();
    const uploadedFile = formData.get('file');

    if (!projectId) {
      return NextResponse.json({ error: 'ID_Project wajib diisi.' }, { status: 400 });
    }

    const hasRealFile = uploadedFile instanceof File && uploadedFile.size > 0;
    if (!hasRealFile && !fallbackFile) {
      return NextResponse.json(
        { error: 'Unggah file hasil kerja atau isi nama/link file fallback.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data: project, error: projErr } = await supabase
      .from('Projects')
      .select('ID_Project, Status')
      .eq('ID_Project', projectId)
      .maybeSingle();

    if (projErr) {
      const formatted = formatSupabaseError(projErr);
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    if (!project) {
      return NextResponse.json({ error: 'Proyek tidak ditemukan.' }, { status: 404 });
    }

    if (project.Status !== 'in_progress') {
      return NextResponse.json(
        { error: 'Hasil kerja hanya dapat dikirim pada proyek berstatus in_progress.' },
        { status: 400 }
      );
    }

    // Pastikan Freelancer memang pemenang proposal (accepted) atau Admin
    if (session.user.Role !== 'admin') {
      const { data: acceptedProp } = await supabase
        .from('Proposals')
        .select('ID_Proposal')
        .eq('ID_Project', projectId)
        .eq('ID_User', session.user.ID_User)
        .eq('Status', 'accepted')
        .maybeSingle();

      if (!acceptedProp) {
        return NextResponse.json(
          { error: 'Hanya Freelancer yang proposalnya diterima yang dapat mengirim hasil kerja.' },
          { status: 403 }
        );
      }
    }

    // Pastikan proyek sudah dibayar (Status = 'paid')
    const { data: paidTx } = await supabase
      .from('Payments')
      .select('ID_Payment')
      .eq('ID_Project', projectId)
      .eq('Status', 'paid')
      .maybeSingle();

    if (!paidTx) {
      return NextResponse.json(
        { error: 'Client belum menyelesaikan pembayaran escrow untuk proyek ini.' },
        { status: 400 }
      );
    }

    let storedFilePath = '';
    let storageWarning: string | null = null;

    if (hasRealFile) {
      const { deliveriesBucket } = requireSupabaseEnv();
      const safeName = uploadedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const objectPath = `${projectId}/${Date.now()}-${safeName}`;
      const arrayBuffer = await uploadedFile.arrayBuffer();

      const { error: uploadErr } = await supabase.storage
        .from(deliveriesBucket)
        .upload(objectPath, arrayBuffer, {
          contentType: uploadedFile.type || 'application/octet-stream',
          upsert: false,
        });

      if (uploadErr) {
        if (fallbackFile) {
          storedFilePath = fallbackFile;
          storageWarning = `Upload ke bucket gagal (${uploadErr.message}); menyimpan fallback: ${fallbackFile}.`;
        } else {
          // Fallback otomatis ke nama file agar demo tetap dapat diuji bila policy storage belum dijalankan
          storedFilePath = `fallback:${projectId}/${safeName}`;
          storageWarning = `Upload ke Supabase Storage (${deliveriesBucket}) ditolak (${uploadErr.message}). Jalankan supabase/05_phase3_permissions.sql untuk upload fisik; sementara dicatat sebagai referensi fallback.`;
        }
      } else {
        storedFilePath = objectPath;
      }
    } else {
      storedFilePath = fallbackFile;
    }

    const { data: created, error: insertErr } = await supabase
      .from('WorkDeliveries')
      .insert({
        ID_Project: projectId,
        ID_User: session.user.ID_User,
        File: storedFilePath,
        Status: 'submitted',
      })
      .select('*')
      .single();

    if (insertErr || !created) {
      const formatted = formatSupabaseError(insertErr, 'Gagal menyimpan WorkDelivery.');
      return NextResponse.json(
        { error: formatted.message, isPermissionError: formatted.isPermissionError },
        { status: formatted.status }
      );
    }

    return NextResponse.json(
      {
        delivery: {
          ...created,
          FreelancerUsername: session.user.Username,
        },
        storageWarning,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal mengirim hasil kerja.' },
      { status: 500 }
    );
  }
}
