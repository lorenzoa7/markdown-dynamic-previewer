import { NextRequest, NextResponse } from 'next/server';
import { drive } from '@/lib/google-drive';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get('name');

  if (!name) {
    return new NextResponse('Missing "name" query param', { status: 400 });
  }

  try {
    const listRes = await drive.files.list({
      q: `name = '${name.replace(/'/g, "\\'")}' and trashed = false`,
      fields: 'files(id, name, mimeType)',
      pageSize: 1,
    });

    const file = listRes.data.files?.[0];
    if (!file) {
      return new NextResponse('Image not found', { status: 404 });
    }

    const fileRes = await drive.files.get(
      { fileId: file.id ?? undefined, alt: 'media' },
      { responseType: 'arraybuffer' }
    );

    const mimeType = file.mimeType || 'application/octet-stream';

    return new NextResponse(Buffer.from(fileRes.data as ArrayBuffer), {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (err) {
    console.error('Error fetching image from Drive:', err);
    return new NextResponse('Error fetching image', { status: 500 });
  }
}
