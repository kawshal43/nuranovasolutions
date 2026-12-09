// Product introductions use the capabilities and release status in apps.js.
// Detailed implementation notes remain in the separate app guides.
export const appIntroductions = {
  haara: {
    headline: "Find deleted files. Preview before restoring.",
    summary:
      "Look for deleted files, inspect the results, and recover selected files to a different disk. HAARA brings file recovery and disk information into one Windows workspace.",
    shortSummary: "Find deleted files, preview the results, and recover to a different disk.",
    platformLabel: "Windows 10 / 11 · x64",
    benefits: [
      {
        title: "Look before you recover",
        description:
          "Choose file types and dates before scanning, then inspect supported image, text, media, and PDF previews before choosing what to restore.",
      },
      {
        title: "Keep the source separate",
        description:
          "HAARA opens recovery sources read-only and checks that recovered files go to a different physical disk.",
      },
      {
        title: "Understand the outcome",
        description:
          "Review each file’s recovery status, revisit your recovery history, and export technical reports when you need them.",
      },
    ],
    workflow: [
      {
        title: "Choose a source",
        description: "Select a drive, folder, or supported disk image, then choose a scan mode.",
      },
      {
        title: "Review what was found",
        description: "Filter the results, open supported previews, and select the files you need.",
      },
      {
        title: "Recover to another disk",
        description: "Choose a different physical disk and check the recovery status of each file.",
      },
    ],
    faqs: [
      {
        question: "Is HAARA free and ready to download?",
        answer:
          "Yes. Version 0.1.2 is available free as an unsigned test candidate. It is still awaiting trusted code signing and clean Windows installation and real-device qualification. Windows SmartScreen may show a warning.",
      },
      {
        question: "Can every deleted file be recovered?",
        answer:
          "No. Recovery depends on the file and device condition. Overwriting, SSD TRIM, encryption, fragmentation, or hardware failure can prevent recovery. A matching checksum verifies the extracted copy’s consistency, not that all original content was restored.",
      },
      {
        question: "What do I need to run it?",
        answer:
          "HAARA supports Windows 10 or 11 on x64 PCs and requires Microsoft WebView2. Setup may download WebView2 if it is missing. Some physical-device access requires an administrator relaunch.",
      },
      {
        question: "When is administrator mode needed?",
        answer:
          "Standard access can scan readable files and accessible Recycle Bin items. Raw-sector access to physical drives requires administrator mode. HAARA labels these options in the recovery workspace so you can distinguish them before starting a scan.",
      },
      {
        question: "Where should recovered files be saved?",
        answer:
          "Use a different physical disk from the recovery source. HAARA blocks same-disk destinations and destinations whose backing storage cannot be identified. Its software checks are not a hardware write blocker.",
      },
    ],
  },
  "nova-cap": {
    headline: "Bring your performance into Blender.",
    summary:
      "Turn recorded performances into body, hand, and facial animation with a local GPU capture workflow. Nova Cap connects synchronized camera footage with a Blender workspace for review and retargeting.",
    shortSummary: "Turn recorded performances into body, hand, and facial animation for Blender.",
    platformLabel: "Windows - NVIDIA GPU recommended - Blender",
    benefits: [
      {
        title: "Work with your camera footage",
        description:
          "Bring one to six body-camera views into the local studio, synchronize takes, and review the performance together.",
      },
      {
        title: "Capture more of the performance",
        description:
          "Combine body and finger tracking with supported facial-capture modes, including Android head-mounted video and audio lip-sync.",
      },
      {
        title: "Continue in Blender",
        description:
          "Transfer animation through the local Blender bridge, then use the supplied rigging and retargeting tools in your scene.",
      },
    ],
    workflow: [
      {
        title: "Bring in your takes",
        description: "Load your camera footage and synchronize the views in the local studio.",
      },
      {
        title: "Process the performance",
        description: "Run body, hand, and supported facial tracking on your local RTX / CUDA GPU.",
      },
      {
        title: "Move into Blender",
        description: "Review the capture and send the animation to Blender for retargeting and scene work.",
      },
    ],
    faqs: [
      {
        question: "Can I download Nova Cap now?",
        answer:
          "Not yet. The current Nova Cap project is version 3.17.0 and is being prepared for a free public release. The public package will appear here when ready; a release date has not been announced.",
      },
      {
        question: "What hardware and software does it target?",
        answer:
          "The studio targets Windows with Blender 4.2 or newer, with an NVIDIA CUDA GPU recommended. The source also includes a slower CPU-only mode; practical requirements depend on the capture and models. Public packaging will need its own qualified system requirements.",
      },
      {
        question: "Does the capture process use the cloud?",
        answer:
          "Capture runs locally after the required models and dependencies are installed. Initial setup and optional model downloads need internet access. Your footage is processed locally rather than uploaded to a cloud capture service.",
      },
      {
        question: "How do I use captured animation in Blender?",
        answer:
          "Use the local Blender bridge to bring captured animation into your scene, then review and retarget the motion to your character. The technical guide covers the bridge setup and import options.",
      },
    ],
  },
  "vps-manager": {
    headline: "Manage your servers. In one workspace.",
    summary:
      "Browse files, edit configurations, open terminals, and inspect Ubuntu services from a Windows desktop app. Switch between authenticated SSH sessions and use the sidebar to open the tools for each server.",
    shortSummary: "Manage Ubuntu files, terminals, and services from your Windows desktop.",
    platformLabel: "Windows 10 / 11 · Ubuntu over SSH",
    benefits: [
      {
        title: "Keep each server organized",
        description:
          "Switch between authenticated server sessions and use Files, Transfers, Terminal, Services, and the other sidebar tools for the server you're working on.",
      },
      {
        title: "Work with files and terminals",
        description:
          "Browse and transfer files over SFTP, edit remote text files, and open interactive terminal tabs in the same workspace.",
      },
      {
        title: "See what your server is doing",
        description:
          "Inspect resource usage, systemd services, journal logs, processes, and installed APT packages through your SSH connection.",
      },
    ],
    workflow: [
      {
        title: "Connect to a server",
        description: "Sign in over SSH with a password or OpenSSH private key and verify the host fingerprint.",
      },
      {
        title: "Open your workspace",
        description: "Browse files, edit configuration files, and work in terminal tabs for that server.",
      },
      {
        title: "Inspect and manage",
        description: "Review resource usage, services, logs, and packages without leaving the workspace.",
      },
    ],
    faqs: [
      {
        question: "Is VPS Manager available to download?",
        answer:
          "Not yet. Build 0.2.0 is being prepared for free public distribution. A local unsigned package exists, but signing and broader release qualification remain. A public release date has not been announced.",
      },
      {
        question: "Which computers and servers does it support?",
        answer:
          "The client targets Windows 10 or 11 on x64 PCs and connects to Ubuntu servers over SSH and SFTP. You need access credentials and a reachable SSH service on the server.",
      },
      {
        question: "Do I need to install an agent on my server?",
        answer:
          "No remote management agent, daemon, or Ubuntu desktop environment is required. Server views and actions use your authenticated SSH connection.",
      },
      {
        question: "Are deployment tools included in the upcoming release?",
        answer:
          "Build 0.2.0 can register existing deployment directories and optionally link a systemd service. It also supports installed APT package inventory and removal previews. Automatic website publishing, database migrations, and scheduled backups are outside this build.",
      },
    ],
  },
};
