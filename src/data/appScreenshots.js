import { haaraScreenshots } from "./haaraMedia";

export const appScreenshotSets = {
  haara: { versionLabel: "v0.1.2", subtitle: "Desktop app", captureNote: "Captured from the Windows app.", screens: haaraScreenshots.map((screen) => ({ ...screen, width: 1320, height: 840 })) },
  "nova-cap": {
  "versionLabel": "Studio preview",
  "subtitle": "Local studio",
  "captureNote": "Captured from the running local studio. Built-in character preview; no take is loaded.",
  "screens": [
    {
      "id": "studio",
      "title": "3D studio",
      "description": "The built-in character preview and capture controls in the 3D stage. Load a performance take to begin processing and animation.",
      "alt": "Nova Cap Studio with its built-in rigged character preview, timeline and capture settings.",
      "src": "/apps/nova-cap/screenshots/studio.png",
      "width": 1540,
      "height": 940
    },
    {
      "id": "cameras",
      "title": "Camera setup",
      "description": "Configure camera views and facial-capture inputs for a performance take before running the capture pipeline.",
      "alt": "Nova Cap camera setup panel alongside the live 3D character preview.",
      "src": "/apps/nova-cap/screenshots/cameras.png",
      "width": 1540,
      "height": 940
    },
    {
      "id": "cleanup",
      "title": "Motion cleanup",
      "description": "Explore the post-processing and cleanup controls used to refine captured motion before continuing in Blender.",
      "alt": "Nova Cap motion cleanup controls and 3D character stage.",
      "src": "/apps/nova-cap/screenshots/cleanup.png",
      "width": 1540,
      "height": 940
    },
  ]
},
  "vps-manager": {
  "versionLabel": "v0.2.0",
  "subtitle": "Windows app",
  "captureNote": "Captured from the packaged Windows app with an empty local profile.",
  "screens": [
    {
      "id": "overview",
      "file": "validation-overview.png",
      "title": "Server overview",
      "description": "Project validation workspace: an actual connection to the disposable Ubuntu test server, with system details and workspace navigation.",
      "alt": "VPS Manager server overview connected to the project disposable Ubuntu validation server.",
      "versionLabel": "Validation view",
      "captureNote": "Project validation workspace on the disposable Ubuntu test server.",
      "src": "/apps/vps-manager/screenshots/validation-overview.png",
      "width": 1344,
      "height": 841
    },
    {
      "id": "files",
      "file": "validation-files.png",
      "title": "Remote files",
      "description": "Project validation workspace: browse real files over SFTP in the isolated Ubuntu test directory.",
      "alt": "VPS Manager SFTP file explorer showing files in its isolated Ubuntu validation directory.",
      "versionLabel": "Validation view",
      "captureNote": "Project validation workspace on the disposable Ubuntu test server.",
      "src": "/apps/vps-manager/screenshots/validation-files.png",
      "width": 1344,
      "height": 841
    },
    {
      "id": "terminal",
      "file": "validation-terminal.png",
      "title": "SSH terminal",
      "description": "Project validation workspace: an interactive SSH terminal running on the disposable Ubuntu fixture.",
      "alt": "VPS Manager SSH terminal connected to the disposable Ubuntu validation server.",
      "versionLabel": "Validation view",
      "captureNote": "Project validation workspace on the disposable Ubuntu test server.",
      "src": "/apps/vps-manager/screenshots/validation-terminal.png",
      "width": 1344,
      "height": 841
    },
    {
      "id": "connection",
      "file": "connection.png",
      "title": "Connect securely",
      "description": "Create a connection profile with your server address, SSH port and authentication method. No server is connected in this fresh capture.",
      "alt": "The real VPS Manager connection screen captured with a fresh empty local profile.",
      "src": "/apps/vps-manager/screenshots/connection.png",
      "width": 1344,
      "height": 841
    },
    {
      "id": "private-key",
      "file": "private-key.png",
      "title": "SSH key access",
      "description": "Choose an OpenSSH private key and optional passphrase for authentication before opening a server session.",
      "alt": "VPS Manager private-key authentication controls with no credentials entered.",
      "src": "/apps/vps-manager/screenshots/private-key.png",
      "width": 1344,
      "height": 841
    }
  ]
}
};
