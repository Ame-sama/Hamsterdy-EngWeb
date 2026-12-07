// Client-side reading of uploaded text files (SRT, CSV), with the same UTF-8
// check the server applies, so a wrongly encoded file is reported on pick
// instead of showing garbled characters in the preview.

export class EncodingError extends Error {}

/** Read a file as strict UTF-8; throws EncodingError for any other encoding. */
export async function readUtf8(file: File): Promise<string> {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    throw new EncodingError(`"${file.name}" phải được lưu bằng mã hóa UTF-8 (trong Notepad: Lưu thành → Mã hóa UTF-8).`);
  }
}
