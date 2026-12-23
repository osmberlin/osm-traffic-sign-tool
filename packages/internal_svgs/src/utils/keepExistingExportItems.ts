type ExportItem = {
  importName: string
  fileName: string
}

export const keepExistingExportItems = async (
  items: ExportItem[],
  fileExists: (fileName: string) => Promise<boolean>,
) => {
  const exists = await Promise.all(items.map((item) => fileExists(item.fileName)))
  return items.filter((_, index) => exists[index])
}
