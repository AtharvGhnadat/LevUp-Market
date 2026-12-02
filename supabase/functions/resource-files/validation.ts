export const fileLimit = 5 * 1024 * 1024;
export const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function checkedFile(file: File, documentOnly: boolean) {
  if (
    !file.size ||
    file.size > fileLimit ||
    file.name.length > 120 ||
    /[\\/\p{C}]/u.test(file.name)
  )
    return null;

  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const matches = (signature: number[]) =>
    signature.every((value, index) => header[index] === value);
  if (
    file.type === "application/pdf" &&
    /\.pdf$/i.test(file.name) &&
    matches([37, 80, 68, 70, 45])
  ) {
    return "application/pdf";
  }
  if (documentOnly) return null;
  if (
    file.type === "image/png" &&
    /\.png$/i.test(file.name) &&
    matches([137, 80, 78, 71, 13, 10, 26, 10])
  ) {
    return "image/png";
  }
  if (file.type === "image/jpeg" && /\.jpe?g$/i.test(file.name) && matches([255, 216, 255])) {
    return "image/jpeg";
  }
  return null;
}
