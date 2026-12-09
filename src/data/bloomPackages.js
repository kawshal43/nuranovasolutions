export const graduationPackages = [
  {
    id: "group",
    name: "Group",
    price: 3750,
    unit: "per person",
    icon: "group",
    description: "Celebrate the milestone together.",
    features: ["Up to 15 edited photos per person"],
    note: "Ask us about your group size and session details.",
  },
  {
    id: "individual",
    name: "Individual",
    price: 8750,
    unit: "per session",
    icon: "graduation",
    description: "Your achievement. Your moment.",
    features: [
      "Up to 30 edited photos",
      "1-hour photography session",
      "Unlimited unedited JPG photos",
    ],
  },
  {
    id: "couple",
    name: "Couple",
    price: 14750,
    unit: "per couple",
    icon: "heart",
    description: "A chapter worth sharing.",
    features: [
      "Up to 30 edited photos per person",
      "2-hour photography session",
      "Unlimited unedited JPG photos",
    ],
  },
];

export const customPackages = [
  {
    id: "preshoot",
    name: "Preshoot",
    price: 25000,
    icon: "heart",
    description: "Set the scene for your next chapter.",
  },
  {
    id: "wedding",
    name: "Wedding",
    price: 60000,
    icon: "rings",
    description: "The little details. The big yes. Your day.",
  },
  {
    id: "events",
    name: "Events",
    price: 30000,
    icon: "spark",
    description: "From the first arrival to the final highlight.",
    extra: "Coverage with up to 5 cameras available.",
  },
  {
    id: "birthday",
    name: "Birthday",
    price: 25000,
    icon: "cake",
    description: "Another year. A whole new set of memories.",
  },
  {
    id: "videography",
    name: "Videography",
    price: 20000,
    icon: "video",
    description: "Let your story move, sound, and feel alive.",
  },
];

export const finishingOptions = [
  "Retouching",
  "Colour grading",
  "Album design",
  "Printing",
  "Framing",
];

export const photographyServices = [
  {
    id: "graduation",
    name: "Graduation",
    icon: "graduation",
    text: "Individual, couple & group",
    group: "graduation",
    packageId: "individual",
  },
  {
    id: "preshoot",
    name: "Preshoots",
    icon: "heart",
    text: "A story before the big day",
    group: "celebrations",
    packageId: "preshoot",
  },
  {
    id: "wedding",
    name: "Weddings",
    icon: "rings",
    text: "Every chapter of your day",
    group: "celebrations",
    packageId: "wedding",
  },
  {
    id: "events",
    name: "Events",
    icon: "spark",
    text: "People, energy & atmosphere",
    group: "celebrations",
    packageId: "events",
  },
  {
    id: "birthday",
    name: "Birthdays",
    icon: "cake",
    text: "Little moments, big celebrations",
    group: "celebrations",
    packageId: "birthday",
  },
  {
    id: "videography",
    name: "Videography",
    icon: "video",
    text: "Shooting, editing & colour",
    group: "video",
    packageId: "videography",
  },
];

export const packageGroups = [
  {
    id: "graduation",
    label: "Graduation",
    description:
      "Choose how you celebrate. Every package has its own clear photo allowance.",
  },
  {
    id: "celebrations",
    label: "Weddings & celebrations",
    description:
      "Build your coverage around your occasion. These are guide budgets; your final quote depends on the services you choose.",
  },
  {
    id: "video",
    label: "Videography",
    description:
      "Shooting, editing, and colour grading, brought together in one production.",
  },
];

export const allBloomPackages = [...graduationPackages, ...customPackages];
export const formatBloomPrice = (price) =>
  "Rs. " + price.toLocaleString("en-LK");
