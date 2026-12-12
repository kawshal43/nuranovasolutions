export const CONCERT_EVENT = {
  schoolName: "Ran Samanala International Preschool & Day Care Center",
  schoolNameSinhala: "රන් සමනල",
  programmeTitle: "Annual Concert Photography",
  orderSlipTitle: "CONCERT PHOTOGRAPHY ORDER SLIP",
  preschoolLogo: "/payment/ran-samanala-logo.jpg",
  photographerLogo: "/payment/photographer-logo.jpg",
  orderPrefix: "RS",
};

export const CONCERT_WHATSAPP = {
  display: "+94 77 532 5464",
  localDisplay: "077 532 5464",
  digits: "94775325464",
};

export const CONCERT_BANK = {
  accountName: "E M H M Edirisinghe",
  accountNumber: "88976989",
  bankName: "BOC (Bank of Ceylon)",
  bankShort: "BOC",
  branch: "Galgamuwa",
};

export const CONCERT_FRAME_SIZES = [
  { id: "6x8", label: "6 × 8 inches", shortLabel: "6 × 8", price: 1500 },
  { id: "8x12", label: "8 × 12 inches", shortLabel: "8 × 12", price: 2000 },
  { id: "10x12", label: "10 × 12 inches", shortLabel: "10 × 12", price: 2500 },
  { id: "10x15", label: "10 × 15 inches", shortLabel: "10 × 15", price: 3000 },
  { id: "12x15", label: "12 × 15 inches", shortLabel: "12 × 15", price: 4000 },
  { id: "12x18", label: "12 × 18 inches", shortLabel: "12 × 18", price: 6000 },
];

export const CONCERT_ORDER_STATUSES = [
  { id: "PENDING", label: "Pending Payment", tone: "amber" },
  { id: "SLIP_UPLOADED", label: "Slip Uploaded", tone: "blue" },
  { id: "HALF_PAID", label: "Half Paid (Confirmed)", tone: "emerald" },
  { id: "FULL_PAID", label: "Full Paid", tone: "teal" },
  { id: "DELIVERED", label: "Delivered", tone: "violet" },
  { id: "CANCELLED", label: "Cancelled", tone: "rose" },
];

export function getFrameSizeById(id) {
  return CONCERT_FRAME_SIZES.find((item) => item.id === id) ?? null;
}

export function getOrderStatusMeta(status) {
  return (
    CONCERT_ORDER_STATUSES.find((item) => item.id === status) ?? {
      id: status || "PENDING",
      label: status || "Pending Payment",
      tone: "amber",
    }
  );
}

export function formatLkr(amount) {
  const numeric = Number(amount);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  return "Rs. " + safe.toLocaleString("en-LK");
}

export function calculateConcertOrderTotals(frameSizeId, imageCount) {
  const frame = getFrameSizeById(frameSizeId);
  const parsedCount = Number.parseInt(String(imageCount ?? ""), 10);
  const count = Number.isFinite(parsedCount) && parsedCount > 0 ? Math.min(parsedCount, 50) : 0;

  if (!frame || count <= 0) {
    return {
      frame,
      count,
      unitPrice: frame ? frame.price : 0,
      totalAmount: 0,
      halfPaymentAmount: 0,
    };
  }

  const totalAmount = frame.price * count;
  const halfPaymentAmount = Math.ceil(totalAmount / 2);

  return {
    frame,
    count,
    unitPrice: frame.price,
    totalAmount,
    halfPaymentAmount,
  };
}

export function buildConcertWhatsAppUrl(order) {
  if (!order) {
    return `https://wa.me/${CONCERT_WHATSAPP.digits}`;
  }

  const lines = [
    `Hello! I would like to confirm my concert photo order.`,
    `Order ID: ${order.orderCode}`,
    ...(order.fullName ? [`Student Name: ${order.fullName}`] : []),
    ...(order.parentName ? [`Parent Name: ${order.parentName}`] : []),
    `Frame Size: ${order.frameSizeLabel}`,
    `Image Count: ${order.imageCount}`,
    `Total Amount: ${formatLkr(order.totalAmount)}`,
    `Half Payment (50%): ${formatLkr(order.halfPaymentAmount)}`,
    `I am attaching the bank transfer receipt for order confirmation.`,
  ];

  return `https://wa.me/${CONCERT_WHATSAPP.digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}
