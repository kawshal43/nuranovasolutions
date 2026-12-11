import premiereIcon from "../assets/studio-tools/premiere-pro.svg?no-inline";
import resolveIcon from "../assets/studio-tools/davinci-resolve.webp?no-inline";
import auditionIcon from "../assets/studio-tools/audition.svg?no-inline";
import capcutIcon from "../assets/studio-tools/capcut.webp?no-inline";
import afterEffectsIcon from "../assets/studio-tools/after-effects.svg?no-inline";
import animateIcon from "../assets/studio-tools/animate.svg?no-inline";
import blenderIcon from "../assets/studio-tools/blender.svg?no-inline";
import zbrushIcon from "../assets/studio-tools/zbrush.webp?no-inline";
import photoshopIcon from "../assets/studio-tools/photoshop.svg?no-inline";
import illustratorIcon from "../assets/studio-tools/illustrator.svg?no-inline";
import lightroomIcon from "../assets/studio-tools/lightroom.svg?no-inline";

export const videoToolGroups = [
  {
    title: "Editing, colour & sound",
    tools: [
      { icon: premiereIcon, name: "Adobe Premiere Pro", use: "Film and video editing" },
      { icon: resolveIcon, name: "DaVinci Resolve", use: "Colour grading and finishing" },
      { icon: auditionIcon, name: "Adobe Audition", use: "Audio editing and mixing" },
      { icon: capcutIcon, name: "CapCut", use: "Short-form and social editing" },
    ],
  },
  {
    title: "Motion & 3D",
    tools: [
      { icon: afterEffectsIcon, name: "Adobe After Effects", use: "Motion graphics and compositing" },
      { icon: animateIcon, name: "Adobe Animate", use: "2D animation" },
      { icon: blenderIcon, name: "Blender", use: "3D modelling and animation" },
      { icon: zbrushIcon, name: "ZBrush", use: "Digital sculpting" },
    ],
  },
  {
    title: "Design & imaging",
    tools: [
      { icon: photoshopIcon, name: "Adobe Photoshop", use: "Image editing and retouching" },
      { icon: illustratorIcon, name: "Adobe Illustrator", use: "Vector artwork" },
      { icon: lightroomIcon, name: "Adobe Lightroom", use: "Photo editing and colour" },
      { badge: "AI", name: "Creative AI Tools", use: "Production support" },
    ],
  },
];
