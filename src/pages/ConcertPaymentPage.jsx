import { useEffect, useMemo, useRef, useState } from "react";
import {
  CONCERT_BANK,
  CONCERT_EVENT,
  CONCERT_FRAME_SIZES,
  CONCERT_WHATSAPP,
  buildConcertWhatsAppUrl,
  calculateConcertItemsTotals,
  formatLkr,
  getOrderItems,
  getOrderStatusMeta,
} from "../data/concertOrders";
import {
  createConcertOrder,
  lookupConcertOrder,
  uploadConcertReceipt,
} from "../lib/concertOrdersApi";
import { downloadConcertOrderPdf } from "../lib/concertOrderPdf";
import "./ConcertPaymentPage.css";

const EMPTY_FORM = {
  fullName: "",
  parentName: "",
  whatsappNumber: "",
  address: "",
};

function createEmptyFrameRow(rowId) {
  return {
    id: rowId,
    frameSizeId: "",
    imageCount: "1",
    note: "",
  };
}

export default function ConcertPaymentPage() {
  const [activeTab, setActiveTab] = useState("order");
  const [form, setForm] = useState(EMPTY_FORM);
  const [frameRows, setFrameRows] = useState(() => [createEmptyFrameRow(1)]);
  const nextFrameRowId = useRef(2);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [copiedField, setCopiedField] = useState("");

  // Inline receipt upload after order creation
  const [inlineFile, setInlineFile] = useState(null);
  const [inlineUploading, setInlineUploading] = useState(false);
  const [inlineUploadMsg, setInlineUploadMsg] = useState("");
  const [inlineUploadErr, setInlineUploadErr] = useState("");
  const inlineInputRef = useRef(null);

  const [lookupCode, setLookupCode] = useState("");
  const [lookupPending, setLookupPending] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [lookedUpOrder, setLookedUpOrder] = useState(null);
  const [lookupConfirmed, setLookupConfirmed] = useState(false);
  const [verifyPhone, setVerifyPhone] = useState("");
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [verifyPending, setVerifyPending] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [laterFile, setLaterFile] = useState(null);
  const [laterUploading, setLaterUploading] = useState(false);
  const [laterUploadMsg, setLaterUploadMsg] = useState("");
  const [laterUploadErr, setLaterUploadErr] = useState("");
  const lookupInputRef = useRef(null);
  const laterInputRef = useRef(null);

  const pricing = useMemo(
    () => calculateConcertItemsTotals(frameRows),
    [frameRows]
  );

  // Prevent search engines from indexing this private link & set clear title
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Concert Photo Order | Ran Samanala International Preschool";

    let robotsMeta = document.querySelector('meta[name="robots"]');
    const hadRobots = Boolean(robotsMeta);
    const prevRobots = robotsMeta?.getAttribute("content") ?? "";

    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.setAttribute("name", "robots");
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute("content", "noindex, nofollow");

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });

    return () => {
      document.title = prevTitle;
      if (hadRobots) {
        robotsMeta.setAttribute("content", prevRobots);
      } else {
        robotsMeta.remove();
      }
    };
  }, []);

  function handleFieldChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (formError) setFormError("");
  }

  function handleFrameFieldChange(rowId, field, value) {
    setFrameRows((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row))
    );
    if (formError) setFormError("");
  }

  function stepFrameImageCount(rowId, delta) {
    setFrameRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const current = Number.parseInt(row.imageCount, 10) || 1;
        const next = Math.max(1, Math.min(50, current + delta));
        return { ...row, imageCount: String(next) };
      })
    );
  }

  function addFrameRow() {
    if (frameRows.length >= 10) return;
    const id = nextFrameRowId.current;
    nextFrameRowId.current += 1;
    setFrameRows((prev) => [...prev, createEmptyFrameRow(id)]);
    if (formError) setFormError("");
  }

  function removeFrameRow(rowId) {
    if (frameRows.length <= 1) return;
    setFrameRows((prev) => prev.filter((row) => row.id !== rowId));
    if (formError) setFormError("");
  }

  async function copyText(key, value) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === key ? "" : prev));
      }, 2000);
    } catch {
      setCopiedField("");
    }
  }

  async function handlePdfDownload(order) {
    if (!order) return;
    setPdfDownloading(true);
    try {
      await downloadConcertOrderPdf(order);
    } finally {
      setPdfDownloading(false);
    }
  }

  async function handleOrderSubmit(event) {
    event.preventDefault();
    setFormError("");

    const hasMissingFrame = frameRows.some((row) => !row.frameSizeId);
    if (hasMissingFrame) {
      setFormError(
        frameRows.length > 1
          ? "කරුණාකර සියලුම Frame සඳහා Frame Size එකක් තෝරන්න (හෝ අනවශ්‍ය Frame ඉවත් කරන්න)."
          : "කරුණාකර Frame Size එකක් තෝරන්න."
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await createConcertOrder({
        fullName: form.fullName.trim(),
        parentName: form.parentName.trim(),
        whatsappNumber: form.whatsappNumber.trim(),
        address: form.address.trim(),
        items: frameRows.map((row) => ({
          frameSizeId: row.frameSizeId,
          imageCount: Number.parseInt(row.imageCount, 10) || 1,
          note: row.note.trim(),
        })),
      });

      const savedOrder = result.order;
      setConfirmedOrder(savedOrder);
      setInlineFile(null);
      setInlineUploadMsg("");
      setInlineUploadErr("");
      window.scrollTo({ top: 0, behavior: "smooth" });

      // Auto-download PDF immediately after submitting details
      await handlePdfDownload(savedOrder);
    } catch (error) {
      setFormError(
        error.message || "Order එක submit කිරීමට නොහැකි විය. කරුණාකර නැවත උත්සාහ කරන්න."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleInlineReceiptUpload(event) {
    event.preventDefault();
    if (!confirmedOrder || !inlineFile) {
      setInlineUploadErr("කරුණාකර පළමුව Bank Receipt photo හෝ PDF file එක තෝරන්න.");
      return;
    }
    setInlineUploading(true);
    setInlineUploadErr("");
    setInlineUploadMsg("");
    try {
      const result = await uploadConcertReceipt(
        confirmedOrder.orderCode,
        inlineFile,
        confirmedOrder.whatsappNumber
      );
      setConfirmedOrder(result.order);
      setInlineFile(null);
      if (inlineInputRef.current) inlineInputRef.current.value = "";
      setInlineUploadMsg(
        "Bank Receipt එක සාර්ථකව Upload විය! අපගේ කණ්ඩායම පරීක්ෂා කර ඔබේ Order එක confirm කරනු ඇත."
      );
    } catch (error) {
      setInlineUploadErr(
        error.message || "Receipt එක Upload කිරීමට නොහැකි විය. නැවත උත්සාහ කරන්න."
      );
    } finally {
      setInlineUploading(false);
    }
  }

  function resetLookupOrder(clearCode = false) {
    if (clearCode) setLookupCode("");
    setLookedUpOrder(null);
    setLookupConfirmed(false);
    setVerifyPhone("");
    setVerifiedPhone("");
    setVerifyError("");
    setLaterFile(null);
    setLaterUploadMsg("");
    setLaterUploadErr("");
    if (laterInputRef.current) laterInputRef.current.value = "";
    if (clearCode) {
      window.setTimeout(() => {
        lookupInputRef.current?.focus();
      }, 0);
    }
  }

  async function handleLookupSubmit(event) {
    event.preventDefault();
    setLookupError("");
    resetLookupOrder(false);
    setLookupPending(true);
    try {
      const result = await lookupConcertOrder(lookupCode);
      setLookedUpOrder(result.order);
    } catch (error) {
      setLookupError(
        error.status === 404
          ? "Order එක හමු නොවීය. කරුණාකර PDF පත්‍රිකාවේ Order ID එක පරීක්ෂා කරන්න."
          : error.message || "Order එක පරීක්ෂා කිරීමට නොහැකි විය. නැවත උත්සාහ කරන්න."
      );
    } finally {
      setLookupPending(false);
    }
  }

  async function handleVerifyWhatsapp(event) {
    event.preventDefault();
    if (!lookedUpOrder) return;
    const trimmedPhone = verifyPhone.trim();
    if (trimmedPhone.length < 9) {
      setVerifyError("කරුණාකර Order එක දැමූ නිවැරදි WhatsApp අංකය ඇතුළත් කරන්න.");
      return;
    }
    setVerifyPending(true);
    setVerifyError("");
    try {
      const result = await lookupConcertOrder(lookedUpOrder.orderCode, trimmedPhone);
      setLookedUpOrder(result.order);
      setVerifiedPhone(trimmedPhone);
      setVerifyPhone("");
    } catch (error) {
      setVerifyError(
        error.status === 403
          ? "WhatsApp අංකය මෙම Order ID එකට නොගැළපේ. Order එක දැමූ අංකය පරීක්ෂා කරන්න."
          : error.message || "WhatsApp අංකය තහවුරු කිරීමට නොහැකි විය."
      );
    } finally {
      setVerifyPending(false);
    }
  }

  async function handleLaterReceiptUpload(event) {
    event.preventDefault();
    if (!lookedUpOrder || !laterFile) {
      setLaterUploadErr("කරුණාකර Bank Receipt photo හෝ PDF file එක තෝරන්න.");
      return;
    }
    setLaterUploading(true);
    setLaterUploadErr("");
    setLaterUploadMsg("");
    try {
      const result = await uploadConcertReceipt(
        lookedUpOrder.orderCode,
        laterFile,
        verifiedPhone || undefined
      );
      setLookedUpOrder(result.order);
      setLaterFile(null);
      if (laterInputRef.current) laterInputRef.current.value = "";
      setLaterUploadMsg(
        "Bank Receipt එක සාර්ථකව Upload විය! අපගේ කණ්ඩායම පරීක්ෂා කර ඔබේ Order එක confirm කරනු ඇත."
      );
    } catch (error) {
      setLaterUploadErr(
        error.message || "Receipt එක Upload කිරීමට නොහැකි විය. නැවත උත්සාහ කරන්න."
      );
    } finally {
      setLaterUploading(false);
    }
  }

  function startNewOrder() {
    setConfirmedOrder(null);
    setForm(EMPTY_FORM);
    setFrameRows([createEmptyFrameRow(nextFrameRowId.current++)]);
    setFormError("");
    setInlineFile(null);
    setInlineUploadMsg("");
    setInlineUploadErr("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const confirmedStatus = confirmedOrder ? getOrderStatusMeta(confirmedOrder.status) : null;
  const confirmedItems = useMemo(() => getOrderItems(confirmedOrder), [confirmedOrder]);
  const lookedUpStatus = lookedUpOrder ? getOrderStatusMeta(lookedUpOrder.status) : null;
  const lookedUpItems = useMemo(() => getOrderItems(lookedUpOrder), [lookedUpOrder]);
  const canUploadLater = lookedUpOrder && (
    lookedUpOrder.canReplaceReceipt ||
    (!lookedUpOrder.hasReceipt && lookedUpOrder.status === "PENDING")
  );

  return (
    <main className="cp-page">
      <div className="cp-shell">
        <header className="cp-header">
          <div className="cp-brand-row">
            <div className="cp-logo-box cp-logo-box--school">
              <img
                src={CONCERT_EVENT.preschoolLogo}
                alt={CONCERT_EVENT.schoolName}
                width="96"
                height="96"
              />
            </div>

            <div className="cp-header-copy">
              <span className="cp-badge">Official Concert Photo Order</span>
              <h1>{CONCERT_EVENT.schoolName}</h1>
              <p>
                {CONCERT_EVENT.programmeTitle} — දරුවාගේ විස්තර ඇතුළත් කර Submit කළ
                පසු ඔබේ <strong>Order ID</strong> එක සහ <strong>PDF</strong> පත්‍රිකාව
                ස්වයංක්‍රීයව Download වේ.
              </p>
            </div>

            <div className="cp-logo-box cp-logo-box--photographer">
              <img
                src={CONCERT_EVENT.photographerLogo}
                alt="Official Event Photographer"
                width="140"
                height="75"
              />
            </div>
          </div>

          <div className="cp-tabs" role="tablist" aria-label="Order options">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "order"}
              className={activeTab === "order" ? "cp-tab is-active" : "cp-tab"}
              onClick={() => setActiveTab("order")}
            >
              1. Photo Order Form
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "receipt"}
              className={activeTab === "receipt" ? "cp-tab is-active" : "cp-tab"}
              onClick={() => setActiveTab("receipt")}
            >
              2. Upload Payment Receipt
            </button>
          </div>
        </header>

        {activeTab === "order" && !confirmedOrder && (
          <section className="cp-card" aria-labelledby="cp-form-heading">
            <div className="cp-card-head">
              <h2 id="cp-form-heading">Student &amp; Frame Details</h2>
              <p>
                කරුණාකර පහත විස්තර නිවැරදිව පුරවන්න. Submit කළ සැණින් ඔබේ Order ID එක
                සහ Bank Details ඇතුළත් PDF පත්‍රිකාව auto download වේ.
              </p>
            </div>

            <form className="cp-form" onSubmit={handleOrderSubmit}>
              <div className="cp-grid-2">
                <label className="cp-field">
                  <span>
                    Student Full Name <b>*</b>
                  </span>
                  <input
                    type="text"
                    name="fullName"
                    required
                    maxLength={160}
                    autoComplete="name"
                    value={form.fullName}
                    onChange={handleFieldChange}
                    placeholder="දරුවාගේ සම්පූර්ණ නම"
                  />
                </label>

                <label className="cp-field">
                  <span>
                    Parent Name <b>*</b>
                  </span>
                  <input
                    type="text"
                    name="parentName"
                    required
                    maxLength={160}
                    value={form.parentName}
                    onChange={handleFieldChange}
                    placeholder="දෙමාපියන්ගේ නම"
                  />
                </label>
              </div>

              <label className="cp-field">
                <span>
                  WhatsApp Number <b>*</b>
                </span>
                <input
                  type="tel"
                  name="whatsappNumber"
                  required
                  maxLength={32}
                  autoComplete="tel"
                  value={form.whatsappNumber}
                  onChange={handleFieldChange}
                  placeholder="උදා: 077 123 4567"
                />
              </label>

              <label className="cp-field">
                <span>
                  Address <b>*</b>
                </span>
                <textarea
                  name="address"
                  required
                  rows={2}
                  maxLength={400}
                  autoComplete="street-address"
                  value={form.address}
                  onChange={handleFieldChange}
                  placeholder="නිවසේ ලිපිනය"
                />
              </label>

              <div className="cp-frames-list">
                {frameRows.map((row, idx) => (
                  <div key={row.id} className="cp-frame-card">
                    {frameRows.length > 1 && (
                      <div className="cp-frame-card-head">
                        <strong>Frame {idx + 1}</strong>
                        <button
                          type="button"
                          className="cp-frame-remove"
                          onClick={() => removeFrameRow(row.id)}
                        >
                          ✕ ඉවත් කරන්න
                        </button>
                      </div>
                    )}

                    <div className="cp-grid-2">
                      <label className="cp-field">
                        <span>
                          Frame Size <b>*</b>
                        </span>
                        <select
                          required
                          value={row.frameSizeId}
                          onChange={(e) =>
                            handleFrameFieldChange(row.id, "frameSizeId", e.target.value)
                          }
                        >
                          <option value="">-- Frame Size එක තෝරන්න --</option>
                          {CONCERT_FRAME_SIZES.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.label} — {formatLkr(item.price)}
                            </option>
                          ))}
                        </select>
                      </label>

                      <div className="cp-field">
                        <label htmlFor={`cp-image-count-${row.id}`}>
                          <span>
                            Image Count <b>*</b>
                          </span>
                        </label>
                        <div className="cp-stepper">
                          <button
                            type="button"
                            aria-label={`Decrease image count for frame ${idx + 1}`}
                            onClick={() => stepFrameImageCount(row.id, -1)}
                          >
                            −
                          </button>
                          <input
                            id={`cp-image-count-${row.id}`}
                            type="number"
                            min={1}
                            max={50}
                            step={1}
                            required
                            value={row.imageCount}
                            onChange={(e) =>
                              handleFrameFieldChange(row.id, "imageCount", e.target.value)
                            }
                          />
                          <button
                            type="button"
                            aria-label={`Increase image count for frame ${idx + 1}`}
                            onClick={() => stepFrameImageCount(row.id, 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    <label className="cp-field">
                      <span>
                        Photo Note <small className="cp-optional-tag">(Optional — මේ Frame එකේ ඡායාරූපය ගැන සටහනක්)</small>
                      </span>
                      <input
                        type="text"
                        maxLength={250}
                        value={row.note}
                        onChange={(e) =>
                          handleFrameFieldChange(row.id, "note", e.target.value)
                        }
                        placeholder="උදා: 2nd pose එක / Group photo / විශේෂ උපදෙසක් (අවශ්‍ය නම් පමණක්)"
                      />
                    </label>
                  </div>
                ))}

                {frameRows.length < 10 && (
                  <button
                    type="button"
                    className="cp-add-frame-btn"
                    onClick={addFrameRow}
                  >
                    + තව Frame අවශ්‍ය නම් (Add Another Frame)
                  </button>
                )}
              </div>

              {/* Live pricing summary shown clearly underneath once a frame size is selected */}
              <div className="cp-price-panel" aria-live="polite">
                {pricing.validItems.length > 0 ? (
                  <>
                    {pricing.validItems.length === 1 ? (
                      <div className="cp-price-breakdown">
                        <div>
                          <span>Frame Size</span>
                          <strong>{pricing.validItems[0].frameSizeLabel}</strong>
                        </div>
                        <div>
                          <span>1 Photo Price</span>
                          <strong>{formatLkr(pricing.validItems[0].unitPrice)}</strong>
                        </div>
                        <div>
                          <span>Image Count</span>
                          <strong>× {pricing.validItems[0].imageCount}</strong>
                        </div>
                      </div>
                    ) : (
                      <div className="cp-multi-price-list">
                        {pricing.validItems.map((item, idx) => (
                          <div key={`${item.frameSizeId}-${idx}`} className="cp-multi-price-row">
                            <span>
                              Frame {idx + 1}: <strong>{item.frameSizeLabel}</strong> × {item.imageCount}
                            </span>
                            <strong>{formatLkr(item.subtotal)}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="cp-price-totals">
                      <div className="cp-total-row">
                        <span>Total Price ({pricing.totalCount} {pricing.totalCount === 1 ? "photo" : "photos"})</span>
                        <strong>{formatLkr(pricing.totalAmount)}</strong>
                      </div>
                      <div className="cp-half-row">
                        <div>
                          <span>Half Payment (50%)</span>
                          <small>
                            Order එක confirm කිරීමට Total මුදලින් 50% ක් (Half Payment)
                            ගෙවිය යුතුය.
                          </small>
                        </div>
                        <strong>{formatLkr(pricing.halfPaymentAmount)}</strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="cp-price-placeholder">
                    මුළු මුදල සහ Half Payment (50%) ගාණ බලාගැනීමට ඉහතින්{" "}
                    <strong>Frame Size</strong> එක තෝරන්න.
                  </p>
                )}
              </div>

              {formError && (
                <div className="cp-alert cp-alert--error" role="alert">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                className="cp-btn cp-btn--primary cp-btn--full"
                disabled={submitting}
              >
                {submitting
                  ? "Order එක Save කර PDF සකසමින්..."
                  : "Submit Order & Download PDF"}
              </button>
            </form>
          </section>
        )}

        {activeTab === "order" && confirmedOrder && (
          <section className="cp-card cp-confirm" aria-live="polite">
            <div className="cp-alert cp-alert--success">
              <strong>ඔබේ Order එක සාර්ථකව ලියාපදිංචි විය!</strong> ඔබේ PDF පත්‍රිකාව (
              <code>Order-{confirmedOrder.orderCode}.pdf</code>) ස්වයංක්‍රීයව Download
              වීම ආරම්භ වී ඇත. Download නොවූයේ නම් පහත{" "}
              <strong>Download PDF Again</strong> button එක click කරන්න.
            </div>

            <div className="cp-order-id-banner">
              <div>
                <span>YOUR ORDER ID</span>
                <strong>{confirmedOrder.orderCode}</strong>
                <p>
                  මෙම Order ID එක සුරක්ෂිතව තබා ගන්න. මුදල් ගෙවා Receipt එක එවන විට
                  හෝ Upload කරන විට මෙම අංකය අනිවාර්යයෙන් සඳහන් කරන්න.
                </p>
              </div>
              <div className="cp-order-id-actions">
                <button
                  type="button"
                  className="cp-btn cp-btn--gold"
                  onClick={() => copyText("orderId", confirmedOrder.orderCode)}
                >
                  {copiedField === "orderId" ? "Copy වුණා!" : "Copy Order ID"}
                </button>
                <button
                  type="button"
                  className="cp-btn cp-btn--outline-light"
                  disabled={pdfDownloading}
                  onClick={() => handlePdfDownload(confirmedOrder)}
                >
                  {pdfDownloading ? "PDF සකසමින්..." : "Download PDF Again"}
                </button>
              </div>
            </div>

            <div className="cp-confirm-grid">
              <div className="cp-subcard">
                <div className="cp-subcard-head">
                  <h3>Order Summary</h3>
                  <span className={`cp-status-pill cp-status--${confirmedStatus.tone}`}>
                    {confirmedStatus.label}
                  </span>
                </div>
                <dl className="cp-summary-list">
                  <div>
                    <dt>Student Name</dt>
                    <dd>{confirmedOrder.fullName}</dd>
                  </div>
                  <div>
                    <dt>Parent Name</dt>
                    <dd>{confirmedOrder.parentName}</dd>
                  </div>
                  <div>
                    <dt>WhatsApp</dt>
                    <dd>{confirmedOrder.whatsappNumber}</dd>
                  </div>
                  <div>
                    <dt>Address</dt>
                    <dd>{confirmedOrder.address}</dd>
                  </div>
                  {confirmedItems.length > 1 ? (
                    confirmedItems.map((item, idx) => (
                      <div key={`${item.frameSizeId}-${idx}`}>
                        <dt>Frame {idx + 1}</dt>
                        <dd>
                          <div>
                            <strong>{item.frameSizeLabel}</strong> × {item.imageCount} (
                            {formatLkr(item.subtotal)})
                          </div>
                          {item.note && <small className="cp-item-note-inline">{item.note}</small>}
                        </dd>
                      </div>
                    ))
                  ) : (
                    <>
                      <div>
                        <dt>Frame Size</dt>
                        <dd>{confirmedItems[0]?.frameSizeLabel || confirmedOrder.frameSizeLabel}</dd>
                      </div>
                      <div>
                        <dt>Image Count</dt>
                        <dd>{confirmedOrder.imageCount}</dd>
                      </div>
                      {confirmedItems[0]?.note && (
                        <div>
                          <dt>Photo Note</dt>
                          <dd>{confirmedItems[0].note}</dd>
                        </div>
                      )}
                    </>
                  )}
                  <div>
                    <dt>Total Price</dt>
                    <dd>
                      <strong>{formatLkr(confirmedOrder.totalAmount)}</strong>
                    </dd>
                  </div>
                  <div className="is-highlight">
                    <dt>Half Payment (50%)</dt>
                    <dd>
                      <strong>{formatLkr(confirmedOrder.halfPaymentAmount)}</strong>
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="cp-subcard cp-bank-card">
                <h3>Bank Details</h3>
                <p className="cp-bank-note">
                  Order එක confirm කරගැනීමට Half Payment (50%) වන{" "}
                  <strong>{formatLkr(confirmedOrder.halfPaymentAmount)}</strong> පහත
                  බැංකු ගිණුමට තැන්පත් කරන්න. ඉන්පසු Bank Receipt එක ඔබේ Order ID (
                  <strong>{confirmedOrder.orderCode}</strong>) සමඟ WhatsApp අංකයට
                  එවන්න — නැතහොත් පහතින්ම Upload කරන්න.
                </p>

                <dl className="cp-bank-list">
                  <div>
                    <dt>Bank</dt>
                    <dd>{CONCERT_BANK.bankName}</dd>
                  </div>
                  <div>
                    <dt>Branch</dt>
                    <dd>{CONCERT_BANK.branch}</dd>
                  </div>
                  <div>
                    <dt>Account Name</dt>
                    <dd>{CONCERT_BANK.accountName}</dd>
                  </div>
                  <div>
                    <dt>Account No.</dt>
                    <dd className="cp-account-row">
                      <strong>{CONCERT_BANK.accountNumber}</strong>
                      <button
                        type="button"
                        className="cp-mini-copy"
                        onClick={() => copyText("accountNo", CONCERT_BANK.accountNumber)}
                      >
                        {copiedField === "accountNo" ? "Copy වුණා!" : "Copy"}
                      </button>
                    </dd>
                  </div>
                </dl>

                <a
                  className="cp-btn cp-btn--whatsapp cp-btn--full"
                  href={buildConcertWhatsAppUrl(confirmedOrder)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp මගින් Receipt එවන්න ({CONCERT_WHATSAPP.display})
                </a>
              </div>
            </div>

            <div className="cp-upload-box">
              <h3>Upload Bank Receipt (දැන් මුදල් ගෙව්වා නම්)</h3>
              <p>
                ඔබ දැනටමත් Half Payment එක බැංකුවට ගෙවා ඇත්නම්, Bank Receipt /
                Screenshot එක (JPG, PNG, PDF — උපරිම 8 MB) මෙතැනින් Upload කරන්න.
                පසුව මුදල් ගෙවනවා නම් <strong>&ldquo;2. Upload Payment Receipt&rdquo;</strong>{" "}
                වෙත පසුව පැමිණ Upload කළ හැක.
              </p>

              <form className="cp-upload-form" onSubmit={handleInlineReceiptUpload}>
                <input
                  ref={inlineInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => {
                    setInlineFile(e.target.files?.[0] || null);
                    setInlineUploadErr("");
                  }}
                />
                <button
                  type="submit"
                  className="cp-btn cp-btn--primary"
                  disabled={inlineUploading || !inlineFile}
                >
                  {inlineUploading ? "Upload වෙමින්..." : "Upload Receipt"}
                </button>
              </form>

              {inlineUploadMsg && (
                <div className="cp-alert cp-alert--success">{inlineUploadMsg}</div>
              )}
              {inlineUploadErr && (
                <div className="cp-alert cp-alert--error" role="alert">
                  {inlineUploadErr}
                </div>
              )}
            </div>

            <div className="cp-confirm-footer">
              <button
                type="button"
                className="cp-btn cp-btn--secondary"
                onClick={startNewOrder}
              >
                + තවත් දරුවෙකු සඳහා Order එකක් දමන්න
              </button>
            </div>
          </section>
        )}

        {activeTab === "receipt" && (
          <section className="cp-card" aria-labelledby="cp-receipt-heading">
            <div className="cp-card-head">
              <h2 id="cp-receipt-heading">Upload Payment Receipt</h2>
              <p>
                ඔබේ PDF පත්‍රිකාවේ ඇති <strong>Order ID</strong> එක ඇතුළත් කර දරුවාගේ නම සහ විස්තර තහවුරු කළ පසු Bank Receipt එක Upload කරන්න.
              </p>
            </div>

            <form className="cp-form" onSubmit={handleLookupSubmit}>
              <label className="cp-field">
                <span>
                  Order ID <b>*</b>
                </span>
                <input
                  ref={lookupInputRef}
                  type="text"
                  required
                  maxLength={32}
                  autoCapitalize="characters"
                  spellCheck={false}
                  disabled={lookupPending || laterUploading}
                  value={lookupCode}
                  onChange={(event) => {
                    setLookupCode(event.target.value);
                    setLookupError("");
                    if (lookedUpOrder) resetLookupOrder(false);
                  }}
                  placeholder="උදා: RS-001 (PDF පත්‍රිකාවේ Order ID එක)"
                />
              </label>

              {lookupError && (
                <div className="cp-alert cp-alert--error" role="alert">
                  {lookupError}
                </div>
              )}

              <button
                type="submit"
                className="cp-btn cp-btn--primary"
                disabled={lookupPending || laterUploading}
              >
                {lookupPending ? "Order එක පරීක්ෂා කරමින්..." : "Find My Order"}
              </button>
            </form>

            {lookedUpOrder && (
              <div className="cp-lookup-result">
                <div className="cp-subcard cp-lookup-summary">
                  <div className="cp-subcard-head">
                    <div>
                      <span className="cp-lookup-code">{lookedUpOrder.orderCode}</span>
                      {lookedUpOrder.fullName && <h3>{lookedUpOrder.fullName}</h3>}
                    </div>
                    <span className={`cp-status-pill cp-status--${lookedUpStatus.tone}`}>
                      {lookedUpStatus.label}
                    </span>
                  </div>

                  <dl className="cp-summary-list">
                    {lookedUpOrder.fullName && (
                      <div>
                        <dt>Student Name</dt>
                        <dd><strong>{lookedUpOrder.fullName}</strong></dd>
                      </div>
                    )}
                    {lookedUpOrder.parentName && (
                      <div>
                        <dt>Parent Name</dt>
                        <dd>{lookedUpOrder.parentName}</dd>
                      </div>
                    )}
                    {lookedUpItems.length > 1 ? (
                      lookedUpItems.map((item, idx) => (
                        <div key={`${item.frameSizeId}-${idx}`}>
                          <dt>Frame {idx + 1}</dt>
                          <dd>
                            <div>
                              <strong>{item.frameSizeLabel}</strong> × {item.imageCount} (
                              {formatLkr(item.subtotal)})
                            </div>
                            {item.note && <small className="cp-item-note-inline">{item.note}</small>}
                          </dd>
                        </div>
                      ))
                    ) : (
                      <>
                        <div>
                          <dt>Frame Size &amp; Count</dt>
                          <dd>
                            <strong>{lookedUpItems[0]?.frameSizeLabel || lookedUpOrder.frameSizeLabel}</strong> ×{" "}
                            {lookedUpOrder.imageCount}
                          </dd>
                        </div>
                        {lookedUpItems[0]?.note && (
                          <div>
                            <dt>Photo Note</dt>
                            <dd>{lookedUpItems[0].note}</dd>
                          </div>
                        )}
                      </>
                    )}
                    <div>
                      <dt>Total Price</dt>
                      <dd><strong>{formatLkr(lookedUpOrder.totalAmount)}</strong></dd>
                    </div>
                    <div className="is-highlight">
                      <dt>Half Payment (50%)</dt>
                      <dd><strong>{formatLkr(lookedUpOrder.halfPaymentAmount)}</strong></dd>
                    </div>
                  </dl>
                </div>

                {!lookupConfirmed ? (
                  <div className="cp-verify-confirm-box">
                    <h3>මෙම විස්තර ඔබේ දරුවාගේද?</h3>
                    <p>
                      ඉහත දරුවාගේ නම, දෙමාපියන්ගේ නම සහ මුදල නිවැරදි නම් පමණක් තහවුරු කර
                      Bank Receipt එක Upload කරන්න. වැරදි Order ID එකක් නම් ආපහු නිවැරදි
                      Order ID එක ඇතුළත් කරන්න.
                    </p>
                    <div className="cp-verify-confirm-actions">
                      <button
                        type="button"
                        className="cp-btn cp-btn--primary"
                        onClick={() => setLookupConfirmed(true)}
                      >
                        ✓ ඔව්, නිවැරදියි — Receipt Upload කරන්න
                      </button>
                      <button
                        type="button"
                        className="cp-btn cp-btn--secondary"
                        onClick={() => resetLookupOrder(true)}
                      >
                        නැහැ, ආපහු Order ID එක ගහන්න
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="cp-confirmed-strip">
                      <span>✓ Order එක තහවුරු කළා ({lookedUpOrder.orderCode})</span>
                      <button
                        type="button"
                        className="cp-mini-copy"
                        disabled={laterUploading}
                        onClick={() => resetLookupOrder(true)}
                      >
                        වෙන Order ID එකක් ගහන්න
                      </button>
                    </div>

                    <div className="cp-bank-strip">
                      <strong>BOC ({CONCERT_BANK.branch})</strong> — {CONCERT_BANK.accountName}{" "}
                      · Account No: <strong>{CONCERT_BANK.accountNumber}</strong>
                    </div>

                    {lookedUpOrder.hasReceipt && (
                      <div className="cp-alert cp-alert--info">
                        මෙම Order එක සඳහා කලින් Receipt එකක් Upload කර ඇත.
                        {canUploadLater && " අලුත් file එකක් Upload කළහොත් පරණ එක වෙනුවට අලුත් එක save වේ."}
                      </div>
                    )}

                    {canUploadLater && (
                      <div className="cp-upload-box">
                        <h3>
                          {lookedUpOrder.hasReceipt
                            ? "Replace Bank Receipt (අලුත් Receipt එක Upload කරන්න)"
                            : "Upload Bank Receipt"}
                        </h3>
                        <p>
                          Bank Receipt / Screenshot එක (JPG, PNG, WebP හෝ PDF — උපරිම 8 MB)
                          තෝරා Upload කරන්න.
                        </p>
                        <form className="cp-upload-form" onSubmit={handleLaterReceiptUpload}>
                          <input
                            ref={laterInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            aria-label="Bank receipt file"
                            disabled={laterUploading}
                            onChange={(e) => {
                              setLaterFile(e.target.files?.[0] || null);
                              setLaterUploadErr("");
                            }}
                          />
                          <button
                            type="submit"
                            className="cp-btn cp-btn--primary"
                            disabled={laterUploading || !laterFile}
                          >
                            {laterUploading
                              ? "Upload වෙමින්..."
                              : lookedUpOrder.hasReceipt
                                ? "Replace Bank Receipt"
                                : "Upload Bank Receipt"}
                          </button>
                        </form>
                      </div>
                    )}

                    {laterUploadMsg && (
                      <div className="cp-alert cp-alert--success">{laterUploadMsg}</div>
                    )}
                    {laterUploadErr && (
                      <div className="cp-alert cp-alert--error" role="alert">
                        {laterUploadErr}
                      </div>
                    )}

                    {!lookedUpOrder.verified && !canUploadLater && (
                      <div className="cp-verify-phone-box">
                        <h4>වැරදි Receipt එකක් මාරු කිරීමට / PDF නැවත Download කිරීමට</h4>
                        <p>
                          මෙම Order එකට කලින් Receipt එකක් Upload කර ඇති නිසා, එය වෙනස් කිරීමට
                          හෝ PDF පත්‍රිකාව නැවත Download කිරීමට Order එක දැමූ{" "}
                          <strong>WhatsApp අංකය</strong> ඇතුළත් කර තහවුරු කරන්න.
                        </p>
                        <form className="cp-verify-phone-form" onSubmit={handleVerifyWhatsapp}>
                          <input
                            type="tel"
                            required
                            maxLength={32}
                            value={verifyPhone}
                            disabled={verifyPending}
                            onChange={(e) => {
                              setVerifyPhone(e.target.value);
                              setVerifyError("");
                            }}
                            placeholder="උදා: 077 123 4567"
                            aria-label="WhatsApp number used for this order"
                          />
                          <button
                            type="submit"
                            className="cp-btn cp-btn--secondary"
                            disabled={verifyPending}
                          >
                            {verifyPending ? "පරීක්ෂා කරමින්..." : "WhatsApp තහවුරු කරන්න"}
                          </button>
                        </form>
                        {verifyError && (
                          <div className="cp-alert cp-alert--error" role="alert">
                            {verifyError}
                          </div>
                        )}
                      </div>
                    )}

                    {!lookedUpOrder.verified && canUploadLater && (
                      <details className="cp-verify-details">
                        <summary>PDF පත්‍රිකාව නැති වුණාද? නැවත Download කිරීමට මෙතැන click කරන්න</summary>
                        <form className="cp-verify-phone-form" onSubmit={handleVerifyWhatsapp}>
                          <input
                            type="tel"
                            required
                            maxLength={32}
                            value={verifyPhone}
                            disabled={verifyPending}
                            onChange={(e) => {
                              setVerifyPhone(e.target.value);
                              setVerifyError("");
                            }}
                            placeholder="Order එක දැමූ WhatsApp අංකය (උදා: 077 123 4567)"
                            aria-label="WhatsApp number used for this order"
                          />
                          <button
                            type="submit"
                            className="cp-btn cp-btn--secondary"
                            disabled={verifyPending}
                          >
                            {verifyPending ? "පරීක්ෂා කරමින්..." : "තහවුරු කරන්න"}
                          </button>
                        </form>
                        {verifyError && (
                          <div className="cp-alert cp-alert--error" role="alert">
                            {verifyError}
                          </div>
                        )}
                      </details>
                    )}

                    <div className="cp-lookup-actions">
                      {lookedUpOrder.verified && lookedUpOrder.address && (
                        <button
                          type="button"
                          className="cp-btn cp-btn--secondary"
                          disabled={pdfDownloading}
                          onClick={() => handlePdfDownload(lookedUpOrder)}
                        >
                          {pdfDownloading ? "PDF සකසමින්..." : "Download PDF Slip"}
                        </button>
                      )}
                      <a
                        className="cp-btn cp-btn--whatsapp"
                        href={buildConcertWhatsAppUrl(lookedUpOrder)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        WhatsApp ({CONCERT_WHATSAPP.display})
                      </a>
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        )}

        <footer className="cp-help-bar">
          <span>
            වැඩි විස්තර / උදව් සඳහා WhatsApp:{" "}
            <a
              href={`https://wa.me/${CONCERT_WHATSAPP.digits}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {CONCERT_WHATSAPP.display}
            </a>
          </span>
          <span>
            BOC {CONCERT_BANK.branch} · Acc No: {CONCERT_BANK.accountNumber} (
            {CONCERT_BANK.accountName})
          </span>
        </footer>
      </div>
    </main>
  );
}
