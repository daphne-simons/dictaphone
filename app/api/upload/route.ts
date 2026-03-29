import { Storage } from 'megajs';

// Extend Vercel function timeout to 60s (Hobby plan max with Fluid Compute)
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('audio') as File | null;

    if (!file) {
      return Response.json({ error: 'No audio file provided' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Connect to MEGA using env vars
    const storage = await new Storage({
      email: process.env.MEGA_EMAIL!,
      password: process.env.MEGA_PASSWORD!,
    }).ready;

    // Find or create a "Recordings" folder
    let folder = storage.root.children?.find(
      (node) => node.name === 'Recordings'
    );

    if (!folder) {
      folder = await storage.mkdir('Recordings');
    }

    // Upload the file
    await folder.upload(
      { name: file.name, size: buffer.length },
      buffer
    ).complete;

    return Response.json({ ok: true, filename: file.name });
  } catch (err) {
    console.error('MEGA upload error:', err);
    return Response.json(
      { error: 'Upload failed', detail: String(err) },
      { status: 500 }
    );
  }
}