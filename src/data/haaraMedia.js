// Captured from the running HAARA 0.1.2 Windows application at 1320 × 840.
export const haaraScreenshots = [
  {
    id: "recovery",
    title: "File recovery",
    description: "Choose a drive, folder, deleted partition, or disk image. Set the scan depth and filter by file type and date before scanning.",
    alt: "HAARA File Recovery workspace showing source types, scan-depth controls, and pre-scan filters.",
  },
  {
    id: "dashboard",
    title: "Dashboard",
    description: "See detected disks, mounted volumes, and scan and recovery summaries together in the home dashboard.",
    alt: "HAARA home dashboard showing detected storage devices, mounted volumes, and scan and recovery summaries.",
  },
  {
    id: "reports",
    title: "Reports",
    description: "Choose PDF, HTML, Markdown, or JSON, then select the sections to include in a technical report.",
    alt: "HAARA Reports workspace showing report format and section controls, including recovery results and SHA-256 digests.",
  },
].map((screen) => ({
  ...screen,
  light: `/apps/haara/screenshots/${screen.id}-light.png`,
  dark: `/apps/haara/screenshots/${screen.id}-dark.png`,
}));
