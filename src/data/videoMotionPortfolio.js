import { VIDEO_MOTION_HERO_ID } from "../lib/videoMotionPosters";

export const videoFilters = [
  { id: "all", label: "All work" },
  { id: "editing", label: "Video editing" },
  { id: "motion", label: "Motion graphics" },
  { id: "social", label: "Social & reels" },
];

export const videoProjects = [
  {
    id: VIDEO_MOTION_HERO_ID,
    title: "Rugby - Pride in Every Frame",
    label: "Sports edit",
    duration: "0:36",
    categories: ["editing"],
    description: "A fast-paced sports edit built around energy, identity, and rhythm.",
  },
  {
    id: "URbxzlVJaJE",
    title: "Rugby - The Stage Is Set",
    label: "Promo edit",
    duration: "0:50",
    categories: ["editing"],
    description: "A compact promotional cut that turns a big-match feeling into a focused story.",
  },
  {
    id: "WyTZK_4taRI",
    title: "Dialog Axiata - Feature Edit",
    label: "Video edit",
    duration: "2:21",
    categories: ["editing"],
    description: "Presenter-led footage shaped with branded graphics and a clear narrative flow.",
  },
  {
    id: "rt6NjKwJd2s",
    title: "Modelling - Lifestyle Edit",
    label: "Lifestyle edit",
    duration: "0:50",
    categories: ["editing"],
    description: "A visual lifestyle sequence refined through pacing, music, and clean transitions.",
  },
  {
    id: "DSjiLVsbZZ8",
    title: "Dialog Play - Train Campaign",
    label: "Motion campaign",
    duration: "0:15",
    categories: ["motion"],
    description: "A short campaign visual combining branded motion, colour, and cinematic imagery.",
  },
  {
    id: "ao3GuX9r_nI",
    title: "ThePapare - Event Ident",
    label: "Motion ident",
    duration: "0:09",
    categories: ["motion"],
    description: "A concise animated ident designed to introduce event content with clarity.",
  },
  {
    id: "ZMiAvXGFNZU",
    title: "A Plus - Profile Motion Edit",
    label: "Profile edit",
    duration: "1:42",
    categories: ["motion"],
    description: "A colourful profile piece bringing multiple moments together through motion design.",
  },
  {
    id: "3Xi3x4nTlKE",
    title: "Is That Really Your Voice?",
    label: "Social edit",
    duration: "2:12",
    categories: ["social"],
    description: "A conversation-led vertical edit with captions and a hook built for social viewing.",
    thumbnailQuality: "hq",
  },
  {
    id: "z2F1tyg_tac",
    title: "Politics & Sri Lanka - Social Cut",
    label: "Social edit",
    duration: "2:17",
    categories: ["social"],
    description: "A long-form social cut focused on speaker clarity, timing, and readable captions.",
  },
  {
    id: "YUPYgA_pq7E",
    title: "Why Do We Wake Before the Alarm?",
    label: "Social reel",
    duration: "1:17",
    categories: ["social"],
    description: "A story-driven reel that turns an everyday question into an engaging short watch.",
    thumbnailQuality: "hq",
  },
  {
    id: "YBBtFPPIVMk",
    title: "Dialog Play - Brand Film",
    label: "Brand film / Video edit",
    duration: "0:39",
    categories: ["editing", "motion"],
    description: "A cinematic brand film finished with deliberate editing, visual effects, and sound-led pacing.",
  },
];

export const getYouTubeThumbnail = (project, fallback = false) =>
  `https://i.ytimg.com/vi/${project.id}/${fallback || project.thumbnailQuality === "hq" ? "hqdefault" : "maxresdefault"}.jpg`;
