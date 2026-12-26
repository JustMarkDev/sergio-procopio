export function getImageTitleFromPath(path: string) {
  const filename = path.split("/").pop() ?? "";
  const title = filename
    .replace(/\.[A-Za-z0-9_-]{6,}(?=\.[^.]+$)/, "")
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return title.charAt(0).toUpperCase() + title.slice(1);
}
