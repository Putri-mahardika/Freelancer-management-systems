import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { requireSupabaseEnv } from '@/lib/supabase/env';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createSupabaseServerClient();

    const { data: delivery, error } = await supabase
      .from('WorkDeliveries')
      .select('ID_Delivery, File')
      .eq('ID_Delivery', id)
      .maybeSingle();

    if (error || !delivery) {
      return NextResponse.json({ error: 'File delivery tidak ditemukan.' }, { status: 404 });
    }

    const fileValue = delivery.File;

    if (fileValue.startsWith('http://') || fileValue.startsWith('https://')) {
      return NextResponse.json({
        mode: 'external_url',
        url: fileValue,
        fileName: fileValue,
      });
    }

    if (fileValue.startsWith('fallback:')) {
      return NextResponse.json({
        mode: 'fallback_reference',
        url: null,
        fileName: fileValue.replace(/^fallback:/, ''),
      });
    }

    const { deliveriesBucket } = requireSupabaseEnv();
    const { data: downloaded, error: dlErr } = await supabase.storage
      .from(deliveriesBucket)
      .download(fileValue);

    if (dlErr || !downloaded) {
      // Coba signed URL sebagai alternatif atau laporkan referensi file
      const { data: signed } = await supabase.storage
        .from(deliveriesBucket)
        .createSignedUrl(fileValue, 60);

      if (signed?.signedUrl) {
        return NextResponse.json({
          mode: 'signed_url',
          url: signed.signedUrl,
          fileName: fileValue.split('/').pop() || fileValue,
        });
      }

      return NextResponse.json({
        mode: 'fallback_reference',
        url: null,
        fileName: fileValue,
        note:
          dlErr?.message ||
          'File referensi tersimpan di database (belum ada objek fisik di bucket atau butuh policy storage).',
      });
    }

    const fileName = fileValue.split('/').pop() || 'deliverable';
    const buffer = await downloaded.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': downloaded.type || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal mengunduh file.' },
      { status: 500 }
    );
  }
}
