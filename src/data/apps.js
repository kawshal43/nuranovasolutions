/**
 * NuraNova Free Apps Catalog
 * --------------------------
 * - Published apps live in `freeAppsCatalog` (with installers under `public/downloads/`).
 * - Upcoming apps live in `upcomingAppsCatalog` (clickable preview & detail pages, no download yet).
 * Both the landing-page Free Apps showcase, `/apps`, and `/apps/:slug` read directly from here.
 */

export const OFFICIAL_COMPANY_LINKS = [
  {
    label: "Nuranova Solutions Website",
    url: "https://nuranova.lk/",
    brand: "Nuranova Solutions",
  },
  {
    label: "Nuranova Solutions Facebook",
    url: "https://web.facebook.com/people/Nuranova-Solutions/61586231219135/",
    brand: "Nuranova Solutions",
  },
  {
    label: "Bloom Capture TikTok",
    url: "https://www.tiktok.com/@bloom_capture?is_from_webapp=1&sender_device=pc",
    brand: "Bloom Capture",
  },
  {
    label: "Bloom Capture Facebook",
    url: "https://web.facebook.com/people/Bloom-Capture/61576385901021/",
    brand: "Bloom Capture",
  },
];

export const freeAppsCatalog = [
  {
    slug: "haara",
    status: "available",
    name: "HAARA",
    subtitle: "Data Recovery & Disk Intelligence",
    tagline: "Free Windows desktop app for safe file recovery, disk inspection, and technical reporting.",
    shortCardDesc:
      "Recover deleted files across NTFS, FAT32, and exFAT, inspect HDDs & SSDs, preview candidates safely, and export structured technical reports.",
    summary:
      "Recover deleted files across NTFS, FAT32, and exFAT, inspect connected HDDs and SSDs, discover deleted partitions, preview results before restoring, and export structured technical reports — built natively with Tauri 2 and Rust.",
    version: "0.1.2",
    updatedAt: "6 December 2026",
    releaseStage: "Test Candidate",
    releaseBadge: "Unsigned Local Test Candidate",
    isFree: true,
    isFeatured: true,
    category: "System & Recovery",
    platform: "Windows 10 / 11 (x64)",
    runtime: "Microsoft WebView2 Runtime",
    company: "Nuranova Solutions",
    relatedBrand: "Bloom Capture",
    accent: "#2563eb",
    accentSecondary: "#06b6d4",
    cardChips: ["NTFS · FAT32 · exFAT", "Read-Only Safety", "Tauri 2 + Rust"],
    statusNotice:
      "Current build 0.1.2 is an unsigned local test candidate. Windows SmartScreen may show a warning until trusted code signing, clean Windows installation checks, and real-device qualification are completed.",
    download: {
      label: "Download for Windows",
      fileName: "HAARA_0.1.2_x64-setup.exe",
      url: "/downloads/HAARA_0.1.2_x64-setup.exe",
      installerType: "NSIS EXE (x64)",
      sizeBytes: 4726768,
      sizeLabel: "4.51 MB",
      sha256: "1A2C04156BC6F25B75EC4FBEB63D4379D8CC3765F781C114A33257323751C5D7",
      additionalFormatsNote:
        "Both Windows MSI and NSIS EXE installers are supported by HAARA's release tooling. The NSIS EXE test installer is available directly here.",
    },
    quickFacts: [
      { label: "Price", value: "100% Free" },
      { label: "Version", value: "v0.1.2" },
      { label: "Platform", value: "Windows 10/11 x64" },
      { label: "Installer Size", value: "4.51 MB" },
      { label: "Filesystems", value: "NTFS • FAT32 • exFAT" },
      { label: "Telemetry", value: "None in source" },
    ],
    highlights: [
      {
        title: "Read-Only Source Safety",
        description:
          "Opens recovery sources via read-only handles and blocks restoring onto the same physical disk or ambiguous backing devices.",
      },
      {
        title: "Multi-Tier Scan Engine",
        description:
          "Switch between Quick metadata scans, Deep signature carving (up to 25,000 items), and Full Deep unallocated carving (up to 100,000 items).",
      },
      {
        title: "Built-In File Previews",
        description:
          "Inspect thumbnails plus bounded text, hex, image, media, and PDF previews with filtering and sorting before recovering.",
      },
      {
        title: "Zero Telemetry & Local Storage",
        description:
          "No cloud uploads or telemetry identified in the source. Runs locally with native Rust performance and SQLite history.",
      },
      {
        title: "Verifiable Exports",
        description:
          "Optional SHA-256 verification on extracted copies and full technical reports exported as PDF, HTML, Markdown, or JSON.",
      },
      {
        title: "Smart Repair (Destination Copy)",
        description:
          "Applies post-recovery repair attempts on destination copies of JPEG, PNG, and PDF files up to 64 MiB without touching the source.",
      },
    ],
    screens: [
      {
        name: "Home Dashboard",
        purpose: "Overview, shortcuts, and first-run guidance",
        shortcut: "Ctrl+1",
      },
      {
        name: "Device Explorer",
        purpose: "Inspect connected disks, volumes, and device details",
        shortcut: "Ctrl+2",
      },
      {
        name: "File Recovery",
        purpose: "Scan sources, inspect results, preview, and recover files",
        shortcut: "Ctrl+3",
      },
      {
        name: "Disk Intelligence",
        purpose: "View available health readings and diagnostic history",
        shortcut: "Ctrl+4",
      },
      {
        name: "Recovery History",
        purpose: "Review previous recovery outcomes",
        shortcut: "Ctrl+5",
      },
      {
        name: "Reports",
        purpose: "Preview and export technical reports",
        shortcut: "Ctrl+6",
      },
      {
        name: "Settings",
        purpose: "Theme, recovery preferences, logs, and company links",
        shortcut: "Ctrl+7",
      },
    ],
    changelogNotes: [
      "Partition Studio has been removed; deleted-partition file recovery remains integrated inside File Recovery.",
      "In-app updates have been removed; upgrade manually by closing HAARA and running the new installer.",
    ],
    supportedFilesystems: ["NTFS", "FAT32", "exFAT"],
    scanModes: [
      {
        name: "Quick",
        badge: "Fastest",
        limit: "Metadata-driven",
        description:
          "Scans filesystem metadata across NTFS, FAT32, and exFAT. Readable metadata can recover file types beyond the signature-carving list.",
      },
      {
        name: "Deep",
        badge: "Balanced",
        limit: "25,000 carved items",
        description:
          "Combines metadata scanning with signature carving under bounded byte budgets for faster deep inspections.",
      },
      {
        name: "Full Deep",
        badge: "Thorough",
        limit: "100,000 carved items",
        description:
          "Removes byte budgets, retains a 100,000-item carving limit, and targets unallocated ranges when a supported allocation bitmap is available.",
      },
    ],
    carvingGroups: [
      { group: "Images", formats: ["JPEG", "PNG"] },
      { group: "Video", formats: ["MP4", "MOV"] },
      { group: "Audio", formats: ["MP3"] },
      { group: "Documents", formats: ["PDF", "Office Open XML"] },
      { group: "Archives", formats: ["ZIP", "7z"] },
      { group: "Databases", formats: ["SQLite"] },
    ],
    carvingNote:
      "Support differs by format and file condition. Readable filesystem metadata can also recover file types outside the signature-carving list.",
    recoveryDetails: [
      "Sources include mounted drives, folders, raw/flat disk images, physical disks, and selected deleted-partition regions. Some device access requires an explicit administrator relaunch.",
      "Results support filtering, sorting, selection, thumbnails, and bounded text, hex, image, media, and PDF previews (media playback depends on installed system codecs).",
      "Recovery supports directory preservation, optional SHA-256 verification, cancellation, and explicit outcomes: verified, unverified, partial, skipped, or failed.",
      "Smart Repair operates only on destination copies of JPEG, PNG, and PDF files up to 64 MiB. It cannot guarantee reconstruction of the original file.",
      "Active scans and recovery state survive navigation between screens while HAARA remains open. Restarting the app does not resume a scan.",
    ],
    safeWorkflow: [
      {
        step: "01",
        title: "Select recovery source",
        detail: "Choose a mounted drive, folder, raw/flat disk image, physical disk, or deleted-partition region.",
      },
      {
        step: "02",
        title: "Configure scan mode & filters",
        detail: "Pick Quick, Deep, or Full Deep, apply any relevant filters, and start scanning.",
      },
      {
        step: "03",
        title: "Inspect & preview results",
        detail: "Filter, sort, and verify candidate files using thumbnails and built-in previews before selecting them.",
      },
      {
        step: "04",
        title: "Pick a different physical disk",
        detail: "Set the recovery destination on a separate physical disk so source sectors are never overwritten.",
      },
      {
        step: "05",
        title: "Recover & verify outcomes",
        detail: "Run recovery and inspect each item's status (verified, unverified, partial, skipped, or failed) before use.",
      },
    ],
    safetyControls: [
      "Opens recovery sources through read-only handles.",
      "Checks destination against live physical-disk identities and blocks same-disk recovery.",
      "Blocks destinations with unsupported or ambiguous backing storage.",
      "Validates free space, guards file paths and naming collisions, and cleans up on cancellation.",
      "Does not expose partition formatting, deletion, or resizing actions.",
    ],
    safetyCaveat:
      "Software controls are not a hardware write blocker: Windows and other apps can still alter a live disk, and HAARA writes its own settings and history. SHA-256 verification confirms consistency of the extracted copy — not that previously lost or overwritten original content was restored.",
    diagnostics: {
      healthReadings:
        "Device information and health metrics come directly from Windows and available hardware interfaces. Missing temperature, SMART, wear, or reliability readings are shown as unavailable rather than invented. Output depends on the device, permissions, and adapters and is not a guarantee of drive health.",
      reportFormats: ["PDF", "HTML", "Markdown", "JSON"],
      localStorage:
        "Settings, diagnostic records, scan summaries, and recovery history are stored in a local, unencrypted SQLite database in the app's local-data directory (with a temporary-directory fallback). Full scan results and previews stay in memory. Reports and history may contain sensitive filenames, paths, and device identifiers.",
      privacy:
        "No cloud-upload or telemetry implementation was identified in the current source. Optional company links open in your default browser, and Windows setup may download Microsoft WebView2 if missing.",
    },
    installation: {
      agreement:
        "Interactive setup requires checking the initially unchecked installation agreement (src-tauri/windows/HAARA-EULA.txt) before installation continues. It identifies Nuranova Solutions, outlines authorized use, and contains warranty and liability limitations subject to applicable law (draft agreement, not a promise of legal immunity).",
      companyLinksPrompt:
        "After a successful interactive install, setup displays a separate Yes/No prompt (defaulting to No) to open four official company pages in your browser. Choosing Yes does not auto-follow any account. Silent, cancelled, failed, maintenance, and uninstall flows never open these pages.",
      upgradeTip: "Finish active work and close HAARA completely before installing an upgrade.",
      silentCommands: [
        {
          label: "NSIS EXE Silent Install",
          command: "HAARA_0.1.2_x64-setup.exe /S /ACCEPTEULA=1",
        },
        {
          label: "MSI Silent Install",
          command: "msiexec /i <installer>.msi /qn HAARA_ACCEPT_EULA=1",
        },
      ],
    },
    companyLinks: OFFICIAL_COMPANY_LINKS,
    techStack: ["Tauri 2", "Rust", "React 18", "TypeScript", "Tailwind CSS", "Vite", "SQLite"],
    repoLayout: [
      { path: "src/", role: "React 18 + TypeScript + Tailwind frontend" },
      { path: "src-tauri/", role: "Tauri 2 Windows desktop integration" },
      {
        path: "crates/",
        role: "Rust recovery, safety, diagnostics, partition parsing, storage & reporting modules",
      },
    ],
    devRequirements:
      "Node.js / npm, stable Rust, Windows MSVC build tools and SDK, and Microsoft WebView2.",
    devCommands: `npm ci
npm run typecheck
npm run lint
npm test
cargo test --workspace --locked
npm run tauri dev`,
    releaseCommand: `powershell -NoProfile -File scripts/Build-Release.ps1 -AllowUnsigned`,
    devNote:
      "npm run dev starts only the browser frontend; native disk recovery requires the Tauri desktop runtime. Release tooling records hashes, source provenance, installer metadata, and verification results under artifacts/<version>/.",
    verificationStats: [
      { value: "78", label: "Rust tests passed" },
      { value: "24", label: "Frontend tests passed" },
      { value: "7", label: "Workspace screens smoke-checked" },
      { value: "0", label: "Cloud telemetry endpoints" },
    ],
    verificationSummary:
      "Build 0.1.2 passed 78 Rust tests, 24 frontend tests, type checking, lint, formatting, Clippy, build, and installer-contract checks, plus a browser smoke check covering all seven navigation entries and company-link controls. Automated checks do not replace native installation and real-device recovery qualification.",
    remainingReleaseWork: [
      "Trusted code-signing certificate for installers and binaries (current packages are unsigned).",
      "Clean Windows 10/11 install, upgrade, and uninstall qualification.",
      "Interactive agreement and post-install browser-prompt verification on clean machines.",
      "Representative real-device and long-running recovery testing.",
    ],
    knownLimits: [
      "Recovery cannot guarantee success after overwriting, SSD TRIM, severe fragmentation, encryption, or hardware failure.",
      "BitLocker unlocking, EFS decryption, alternate-data-stream (ADS) enumeration, and VSS mounting are not implemented.",
      "Dynamic / differencing VHD and VHDX container translation is not supported — use raw/flat disk images.",
      "Large scans have resource and item limits, and unsupported file formats may remain structurally unchecked.",
    ],
    relatedDocs: [
      "HAARA_DEVELOPMENT_REPORT.md",
      "docs/ARCHITECTURE.md",
      "docs/TESTING.md",
      "docs/KNOWN_ISSUES.md",
      "src-tauri/windows/HAARA-EULA.txt",
    ],
  },
];

export const upcomingAppsCatalog = [
  {
    slug: "nova-cap",
    status: "upcoming",
    name: "Nova Cap",
    subtitle: "Multi-Camera GPU Performance Capture Studio",
    tagline:
      "Local one-to-six-camera performance capture, supported facial tracking, and a Blender 4.2+ bridge.",
    shortCardDesc:
      "Turn recorded performances into body, hand, and supported facial animation for Blender using a local studio.",
    summary:
      "A local performance capture studio for one to six synchronized body cameras, with supported facial capture and a Blender bridge. Capture runs locally after model and dependency setup.",
    version: "3.17.0",
    updatedAt: "30 November 2026",
    releaseStage: "Coming Soon",
    releaseBadge: "Upcoming Free Release - v3.17.0",
    isFree: true,
    category: "3D & Motion Capture",
    platform: "Windows - NVIDIA GPU recommended - Blender 4.2+",
    runtime: "Local Desktop Web Studio + Blender Extensions",
    company: "Nuranova Solutions",
    licenseLabel: "GPL-3.0-or-later",
    accent: "#6366f1",
    accentSecondary: "#06b6d4",
    cardChips: ["1–6 Cams (A–F)", "ARKit 52 Face", "Blender 5.2 Bridge"],
    statusNotice:
      "Nova Cap project v3.17.0 is being prepared for a free public release on NuraNova Solutions. A public package and its setup requirements will appear here when ready.",
    quickFacts: [
      { label: "Price", value: "100% Free" },
      { label: "Status", value: "Coming Soon" },
      { label: "Body Cameras", value: "1–6 Synced (A–F)" },
      { label: "Face Capture", value: "ARKit 52 Hybrid" },
      { label: "Processing", value: "Local capture" },
      { label: "Blender Support", value: "4.2+ / 5.2" },
    ],
    highlights: [
      {
        title: "Local Performance Capture Studio",
        description:
          "Browser-hosted local studio with split 2D video, live sync grid, interactive WebGL2 3D character stage (Character / X-Ray / Bones modes, 30-finger + jaw/eye preview, Face close-up cam), live MHR-70 HUD, ARKit 52 meters, and trim timeline with YOLO detection heatmap.",
      },
      {
        title: "1–6 Synchronized Body Cameras (A–F)",
        description:
          "Single-camera or multi-camera capture with anisotropic 3D fusion, per-camera safety toggles, saved Studio Rig Presets, smart GPU cache reuse, and automatic PyAV h264_nvenc VFR-to-CFR conforming for variable-frame-rate phone footage.",
      },
      {
        title: "RTX GPU Acceleration Engine",
        description:
          "CUDA-Graphed DINOv3 backbone and extended MHRHead CUDA Graphs, TF32 Tensor Cores, multi-frame GPU batching with automatic VRAM OOM fallback, Single-Load Multi-Cam Worker, and Quality (512px) / Fast (384px) / Turbo (320px) presets.",
      },
      {
        title: "Hybrid Face & Lip-Sync Pipeline",
        description:
          "Dedicated Android head-mounted camera (MediaPipe) fused with speech-gated wav2arkit ONNX lip-sync, with supported face-source modes and re-blending controls.",
      },
      {
        title: "Smart Auto-Rigger & Hair Physics",
        description:
          "3D cursor marker placement generates a native 97+ bone BVH hierarchy (gaze eyes, jaw, teeth, 3-bone tongue, face & Hair_* chains) with scalp-locked hairline skinning, hairstyle presets, closed-mouth lip separation, and a Spring-Verlet + cloth-proxy hair physics baker.",
      },
      {
        title: "Post-Processing, Retargeting & Batch Queue",
        description:
          "Foot grounding/locking, depth-noise filtering, smoothing, tracking-failure repair, FK/IK retargeting (native Auto-Rig, Rigify, Auto-Rig Pro, CloudRig, Mixamo, custom rigs), and an unattended overnight film batch queue with idle-sleep prevention.",
      },
    ],
    speedPresets: [
      {
        name: "Quality",
        badge: "Default",
        limit: "512px lossless",
        description: "Highest body & hand reconstruction fidelity for hero shots and final film takes.",
      },
      {
        name: "Fast",
        badge: "Balanced",
        limit: "384px accelerated",
        description: "Faster multi-camera turnaround with CUDA Graphs and TF32 Tensor Core acceleration.",
      },
      {
        name: "Turbo",
        badge: "Quick Look",
        limit: "320px rapid",
        description: "Rapid previz and blocking across multi-take queues or tighter GPU VRAM budgets.",
      },
    ],
    pipelineSteps: [
      {
        step: "01",
        title: "Ingest & Auto-Sync",
        detail:
          "Load 1–6 body cameras (A–F), conform phone VFR footage to CFR via PyAV, and echo-resiliently sync audio tracks with 3-band onset cross-correlation.",
      },
      {
        step: "02",
        title: "Multi-Person Detection",
        detail: "YOLO11 identifies and tracks one or multiple performers across synced views.",
      },
      {
        step: "03",
        title: "3D Body & Hand Inference",
        detail:
          "SAM 3D Body (DINOv3 + MoGe) captures body pose and full 30-finger articulation locally on CUDA.",
      },
      {
        step: "04",
        title: "3D Fusion & Hybrid Face",
        detail:
          "Anisotropic 3D multi-cam fusion pairs with MediaPipe + wav2arkit ONNX lip-sync or ARKit 52 CSV.",
      },
      {
        step: "05",
        title: "Live Blender Bridge",
        detail:
          "One-click localhost push of BVH armature, auto-retarget wiring, studio cameras A–F, and slotted-action ARKit 52 shape keys into Blender.",
      },
    ],
    modeGroups: [
      {
        title: "Selectable Face Capture Modes",
        items: [
          "Hybrid HMC + Audio (MediaPipe + wav2arkit ONNX)",
          "Dedicated Android HMC Video",
          "Default Body Cameras or Specific Body Cam (A–F)",
          "Audio-Only Lip-Sync (wav2arkit CUDA)",
          "External ARKit 52 CSV Import (Live Link Face / MetaHuman Animator)",
          "Off (body & fingers only)",
        ],
      },
      {
        title: "Auto-Rigger & Hair Highlights",
        items: [
          "Supports both Combined (1-mesh) and Separate (2-mesh) Eyes & Teeth",
          "Multi-mesh & Blender CURVES hair with 100% scalp-locked hairline skinning",
          "Hairstyle presets: Ponytail, Twin Tails, Long Flowing, Bangs + Back",
          "Geodesic closed-mouth lip separation & automatic head/neck/chest/shoulder hair collision",
          "Bundled 1:1 native retarget preset (Nova Cap → Nova Cap Auto-Rig)",
          "Two Blender add-ons under the Nova Cap sidebar tab: main add-on & live studio bridge",
        ],
      },
    ],
    modules: [
      {
        name: "Studio Web App",
        detail:
          "Local server (127.0.0.1:8765), PyAV audio sync & CFR conformer, hybrid face fusion, take manager, overnight batch runner, and WebGL2 stage.",
      },
      {
        name: "GPU Inference Workers",
        detail: "SAM 3D Body + YOLO11 body/hand capture and MediaPipe facial inference.",
      },
      {
        name: "Multi-Cam 3D Fusion",
        detail: "Cameras A–F fusion, multi-person tracking, foot locking, hand rebuild, smoothing & BVH export.",
      },
      {
        name: "Blender Extensions",
        detail: "Main add-on v3.17.0 and Bridge v1.4.1: Smart Auto-Rigger, retargeting, BVH tools, and local studio sync.",
      },
    ],
    techStack: [
      "Python",
      "CUDA",
      "WebGL2",
      "JavaScript",
      "C++",
      "YOLO11",
      "SAM 3D Body",
      "MediaPipe",
      "ONNX",
      "PyAV",
      "Blender 4.2+ / 5.2",
    ],
    notes: [
      "Capture runs locally after model and dependency setup. Initial setup and optional model downloads require internet access; footage is not uploaded to a cloud capture service.",
      "Launch scripts include Launch_Nova_Cap.bat and Launch_Nova_Cap_Console.bat for live diagnostics.",
    ],
    companyLinks: OFFICIAL_COMPANY_LINKS,
  },
  {
    slug: "vps-manager",
    status: "upcoming",
    name: "VPS Manager",
    subtitle: "Ubuntu Server Management Workspace",
    tagline:
      "A Windows app for authenticated Ubuntu server management over SSH and SFTP, with no remote management agent.",
    shortCardDesc:
      "Manage SSH sessions, browse SFTP files, edit text, open terminal tabs, inspect systemd services, and work with APT packages and registered deployments.",
    summary:
      "A Windows desktop workspace for Ubuntu servers built with Electron, React, TypeScript, ssh2, and SFTP. Every server view and action runs through your authenticated SSH connection — no remote management agent or Ubuntu desktop environment required.",
    version: "0.2.0",
    updatedAt: "20 November 2026",
    releaseStage: "Coming Soon",
    releaseBadge: "Upcoming Free Release - v0.2.0",
    isFree: true,
    category: "DevOps & Servers",
    platform: "Windows 10 / 11 (x64) → Ubuntu",
    runtime: "Agentless over SSH & SFTP",
    company: "Nuranova Solutions",
    credits: "Kawshal, Shanal, and Shehan",
    accent: "#059669",
    accentSecondary: "#0284c7",
    cardChips: ["Agentless SSH/SFTP", "PTY Terminals", "Systemd & APT"],
    statusNotice:
      "VPS Manager v0.2.0 is being prepared for free public distribution on NuraNova Solutions. The local Windows package is unsigned; a public installer will appear here when release qualification is complete.",
    quickFacts: [
      { label: "Price", value: "100% Free" },
      { label: "Status", value: "Coming Soon" },
      { label: "Build", value: "v0.2.0" },
      { label: "Platform", value: "Windows 10/11 x64" },
      { label: "Protocol", value: "SSH + SFTP" },
      { label: "Remote Agent", value: "None required" },
    ],
    highlights: [
      {
        title: "Connected Server Workspace",
        description:
          "Switch between authenticated server sessions and use the sidebar to open Overview, Files, Transfers, Terminal, Applications, Services, Monitoring, and Logs.",
      },
      {
        title: "Strict SSH Security & Host Trust",
        description:
          "Password and OpenSSH private-key auth with passphrase support, first-use SHA-256 host key verification, changed-key rejection, saved profiles, and opt-in OS-encrypted credential storage.",
      },
      {
        title: "Virtualized SFTP File Explorer",
        description:
          "Navigation history, breadcrumbs, hidden files, sorting/filtering, list & grid views, Unix permissions, drag-and-drop uploads/downloads with speed/ETA/retry, staging copies, and protected system-path guards.",
      },
      {
        title: "Built-In UTF-8 Remote Editor",
        description:
          "Edit remote files with syntax highlighting, line numbers, search & replace, word wrap, read-only mode, Save As, external-change detection, and atomic saves on capable servers.",
      },
      {
        title: "Interactive Tabbed PTY Terminals",
        description:
          "Interactive SSH PTY terminal tabs with resizing, search, bounded output buffering, and Open Terminal Here from a remote directory.",
      },
      {
        title: "Live Monitoring, Systemd & APT Apps",
        description:
          "Track CPU, memory, swap, root disk, uptime & load; inspect systemd services & journal logs, processes, listening ports, confirmed SIGTERM actions, searchable APT/dpkg packages, and registered deployments.",
      },
    ],
    pipelineSteps: [
      {
        step: "01",
        title: "Connect via SSH",
        detail:
          "Authenticate with password or OpenSSH private key and verify the server's SHA-256 host fingerprint on first connect.",
      },
      {
        step: "02",
        title: "Open Your Server Workspace",
        detail:
          "Choose an authenticated server session and navigate its files, terminal tabs, transfers, and management tools from the sidebar.",
      },
      {
        step: "03",
        title: "Transfer & Edit Files",
        detail:
          "Upload or download through the SFTP explorer, review transfer progress, cancel or explicitly retry jobs, and edit supported UTF-8 files.",
      },
      {
        step: "04",
        title: "Monitor & Inspect",
        detail:
          "Watch live system metrics, systemd service statuses, journal logs, open listening ports, and running processes.",
      },
      {
        step: "05",
        title: "Manage Packages & Registered Apps",
        detail:
          "Inspect installed APT packages and dependency proposals, or register an existing app directory with an optional linked systemd service.",
      },
    ],
    modeGroups: [
      {
        title: "APT Packages & Registered Deployments",
        items: [
          "Search installed APT/dpkg packages with manual, automatic, and optional-priority filters",
          "Preview and revalidate dependency proposals before confirming a supported package removal",
          "Register an existing deployment directory and optionally link a systemd service",
          "Remove a saved deployment entry while preserving server files",
          "Preview and confirm bounded deletion of a registered directory using the account's existing permissions",
          "Automatic website publishing, database migrations, and scheduled backups are outside this build",
        ],
      },
      {
        title: "Safety & Release Notes",
        items: [
          "GUI operations block protected system locations and require confirmation for permanent deletion or SIGTERM",
          "APT package removal blocks protected system components and never runs purge or autoremove",
          "Saved profiles and opt-in OS-encrypted credentials support future connections; transfers and terminals close on disconnect",
          "Snap, Docker, pip, and npm package inventories are not automatically discovered",
          "Transfers support cancellation and explicit retry; pause/resume and automatic reconnect/replay are unavailable",
          "Windows packaging targets an x64 setup executable (requires publisher signing for full public release)",
        ],
      },
    ],
    modules: [
      {
        name: "SFTP Explorer & Transfers",
        detail: "Virtualized SFTP browsing, uploads and downloads, conflict handling, cancellation, and explicit retry.",
      },
      {
        name: "Remote Editor & Terminals",
        detail: "Syntax-highlighted UTF-8 editor with atomic saves paired with multi-tab PTY terminals.",
      },
      {
        name: "Systemd & Resource Monitor",
        detail: "Real-time CPU/RAM/swap/disk/load telemetry, systemd actions, logs, processes & listening ports.",
      },
      {
        name: "Packages & Registered Deployments",
        detail: "APT/dpkg inventory and removal previews, plus registration and bounded removal of existing app directories.",
      },
    ],
    techStack: ["Electron", "React", "TypeScript", "CSS", "ssh2", "SFTP", "PTY", "Node.js 22.12+"],
    notes: [
      "Developed by Nuranova Solutions — Kawshal, Shanal, and Shehan.",
      "Close older versions before upgrading; settings migrate to version 2 while preserving profiles, trusted hosts, and encrypted credentials.",
      "No remote daemon, agent, or Ubuntu GUI needs to be installed on your server.",
    ],
    companyLinks: OFFICIAL_COMPANY_LINKS,
  },
];

export const allAppsCatalog = [...freeAppsCatalog, ...upcomingAppsCatalog];

export function getAppCategories() {
  const unique = Array.from(new Set(allAppsCatalog.map((app) => app.category).filter(Boolean)));
  return ["All", ...unique];
}

export function getAppBySlug(slug) {
  return allAppsCatalog.find((app) => app.slug === slug) ?? null;
}
