export function download(name, bytes, type) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function readSmallFile(file, maximum = 2_000_000) {
  if (!file || file.size > maximum) throw new RangeError('Fichier absent ou trop volumineux.');
  return file.text();
}
