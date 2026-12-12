import { useEffect, useRef, useState } from "react";
import {
  CONCERT_EVENT,
  CONCERT_ORDER_STATUSES,
  computeOrderReceivedAmount,
  formatLkr,
  getOrderItems,
  getOrderStatusMeta,
} from "../data/concertOrders";
import {
  getAdminExportCsvUrl,
  getAdminReceiptUrl,
  getOrdersAdminSession,
  listAdminOrders,
  loginOrdersAdmin,
  logoutOrdersAdmin,
  setAdminOrderDeleted,
  updateAdminOrder,
} from "../lib/concertOrdersApi";
import { downloadConcertOrderPdf } from "../lib/concertOrderPdf";
import "./ConcertPaymentAdmin.css";

function formatShortDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("en-GB", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function buildDirectWhatsappLink(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "#";
  if (digits.startsWith("0") && digits.length === 10) {
    return `https://wa.me/94${digits.slice(1)}`;
  }
  if (digits.length === 9) {
    return `https://wa.me/94${digits}`;
  }
  return `https://wa.me/${digits}`;
}

export default function ConcertPaymentAdmin() {
  const [sessionChecked, setSessionChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [engine, setEngine] = useState("");

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginPending, setLoginPending] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [orderFeedback, setOrderFeedback] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const [activeView, setActiveView] = useState("orders");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [classFilter, setClassFilter] = useState("ALL");

  const [savingId, setSavingId] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [modalNotes, setModalNotes] = useState("");
  const [modalStatus, setModalStatus] = useState("PENDING");
  const [modalPhotoConfirmed, setModalPhotoConfirmed] = useState(false);
  const [modalPhotoEdited, setModalPhotoEdited] = useState(false);
  const [modalItemNotes, setModalItemNotes] = useState([]);
  const [modalSaving, setModalSaving] = useState(false);
  const [modalFeedback, setModalFeedback] = useState("");
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [deletionPendingId, setDeletionPendingId] = useState(null);
  const [deletionError, setDeletionError] = useState("");
  const deleteDialogRef = useRef(null);
  const pageTabsRef = useRef(null);
  const deleteTriggerRef = useRef(null);
  const listRequestVersion = useRef(0);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Concert Orders Admin | NuraNova";

    let robotsMeta = document.querySelector('meta[name="robots"]');
    const hadRobots = Boolean(robotsMeta);
    const prevRobots = robotsMeta?.getAttribute("content") ?? "";
    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.setAttribute("name", "robots");
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute("content", "noindex, nofollow");

    return () => {
      document.title = prevTitle;
      if (hadRobots) {
        robotsMeta.setAttribute("content", prevRobots);
      } else {
        robotsMeta.remove();
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    getOrdersAdminSession()
      .then((res) => {
        if (!active) return;
        setAuthenticated(Boolean(res?.authenticated));
        setEngine(res?.engine || "");
      })
      .catch(() => {
        if (!active) return;
        setAuthenticated(false);
      })
      .finally(() => {
        if (active) setSessionChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const isDeletedView = activeView === "deleted";

  useEffect(() => {
    if (!authenticated) return;
    const request = new AbortController();
    const version = ++listRequestVersion.current;
    const timer = window.setTimeout(async () => {
      if (version !== listRequestVersion.current) return;
      setLoading(true);
      setLoadError("");
      try {
        const data = await listAdminOrders({
          search,
          status: isDeletedView ? "ALL" : statusFilter,
          studentClass: isDeletedView ? "ALL" : classFilter,
          deleted: isDeletedView,
          photoConfirmed: activeView === "confirmed",
          photoEdited: activeView === "edited",
          signal: request.signal,
        });
        if (request.signal.aborted || version !== listRequestVersion.current) return;
        setOrders(data.orders || []);
        setStats(data.stats || null);
        if (data.engine) setEngine(data.engine);
      } catch (error) {
        if (request.signal.aborted || version !== listRequestVersion.current) return;
        if (error.status === 401) setAuthenticated(false);
        else setLoadError(error.message || "Could not load orders.");
      } finally {
        if (!request.signal.aborted && version === listRequestVersion.current) {
          setLoading(false);
        }
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      request.abort();
    };
  }, [authenticated, search, statusFilter, classFilter, activeView, isDeletedView, refreshVersion]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (orderToDelete && dialog && !dialog.open) dialog.showModal();
  }, [orderToDelete]);

  useEffect(() => {
    if (!activeOrder) return;
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setActiveOrder(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeOrder]);

  function refreshOrders() {
    listRequestVersion.current += 1;
    setRefreshVersion((version) => version + 1);
  }

  function switchOrderView(nextView) {
    if (nextView === activeView) return;
    listRequestVersion.current += 1;
    setActiveView(nextView);
    setSearch("");
    setOrders([]);
    setLoading(true);
    setLoadError("");
    setOrderFeedback("");
  }

  async function handleLogin(event) {
    event.preventDefault();
    setLoginPending(true);
    setLoginError("");
    try {
      const res = await loginOrdersAdmin(password);
      setAuthenticated(Boolean(res?.authenticated));
      setEngine(res?.engine || "");
      setPassword("");
    } catch (error) {
      setLoginError(error.message || "Login failed.");
    } finally {
      setLoginPending(false);
    }
  }

  async function handleLogout() {
    listRequestVersion.current += 1;
    await logoutOrdersAdmin().catch(() => {});
    setAuthenticated(false);
    setOrders([]);
    setStats(null);
    setActiveOrder(null);
    setOrderToDelete(null);
    setActiveView("orders");
    setSearch("");
    setLoadError("");
    setOrderFeedback("");
  }

  async function handleInlineStatusChange(orderId, nextStatus) {
    setSavingId(orderId);
    try {
      const res = await updateAdminOrder(orderId, { status: nextStatus });
      setOrders((prev) =>
        prev.map((item) => (item.id === orderId ? res.order : item))
      );
      if (activeOrder?.id === orderId) {
        setActiveOrder(res.order);
        setModalStatus(res.order.status);
      }
      refreshOrders();
    } catch (error) {
      if (error.status === 401) {
        setActiveOrder(null);
        setOrderToDelete(null);
        setAuthenticated(false);
      } else {
        setLoadError(error.message || "Failed to update status.");
      }
    } finally {
      setSavingId(null);
    }
  }

  async function handleTogglePhotoFlag(orderId, field, nextValue) {
    setSavingId(orderId);
    setLoadError("");
    try {
      const res = await updateAdminOrder(orderId, { [field]: nextValue });
      setOrders((prev) => {
        if (
          (activeView === "confirmed" && !res.order.photoConfirmed) ||
          (activeView === "edited" && !res.order.photoEdited)
        ) {
          return prev.filter((item) => item.id !== orderId);
        }
        return prev.map((item) => (item.id === orderId ? res.order : item));
      });
      if (activeOrder?.id === orderId) {
        setActiveOrder(res.order);
        setModalPhotoConfirmed(Boolean(res.order.photoConfirmed));
        setModalPhotoEdited(Boolean(res.order.photoEdited));
      }
      refreshOrders();
    } catch (error) {
      if (error.status === 401) {
        setActiveOrder(null);
        setOrderToDelete(null);
        setAuthenticated(false);
      } else {
        setLoadError(error.message || "Failed to update photo status.");
      }
    } finally {
      setSavingId(null);
    }
  }

  function openOrderModal(order) {
    setActiveOrder(order);
    setModalStatus(order.status);
    setModalNotes(order.adminNotes || "");
    setModalPhotoConfirmed(Boolean(order.photoConfirmed));
    setModalPhotoEdited(Boolean(order.photoEdited));
    setModalItemNotes(getOrderItems(order).map((item) => item.note || ""));
    setModalFeedback("");
  }

  async function handleModalSave(event) {
    event.preventDefault();
    if (!activeOrder) return;
    setModalSaving(true);
    setModalFeedback("");
    try {
      const res = await updateAdminOrder(activeOrder.id, {
        status: modalStatus,
        adminNotes: modalNotes,
        photoConfirmed: modalPhotoConfirmed,
        photoEdited: modalPhotoEdited,
        itemNotes: modalItemNotes,
      });
      setActiveOrder(res.order);
      setModalItemNotes(getOrderItems(res.order).map((item) => item.note || ""));
      setOrders((prev) =>
        prev.map((item) => (item.id === res.order.id ? res.order : item))
      );
      setModalFeedback("Saved changes.");
      refreshOrders();
    } catch (error) {
      if (error.status === 401) {
        setActiveOrder(null);
        setOrderToDelete(null);
        setAuthenticated(false);
      } else {
        setModalFeedback(error.message || "Could not save changes.");
      }
    } finally {
      setModalSaving(false);
    }
  }

  function openDeleteDialog(order, trigger) {
    deleteTriggerRef.current = trigger;
    setDeletionError("");
    setOrderToDelete(order);
  }

  function closeDeleteDialog(moved = false) {
    deleteDialogRef.current?.close();
    setOrderToDelete(null);
    const target = moved
      ? pageTabsRef.current?.querySelector('[aria-pressed="true"]')
      : deleteTriggerRef.current;
    target?.focus();
    deleteTriggerRef.current = null;
  }

  async function handleOrderDeletion(order, deleted) {
    if (deletionPendingId !== null) return;
    setDeletionPendingId(order.id);
    setDeletionError("");
    setLoadError("");
    setOrderFeedback("");
    try {
      await setAdminOrderDeleted(order.id, deleted);
      refreshOrders();
      setOrders((previous) => previous.filter((item) => item.id !== order.id));
      setOrderFeedback(deleted
        ? `${order.orderCode} moved to the Recycle Bin.`
        : `${order.orderCode} restored to Orders.`);
      if (deleted) closeDeleteDialog(true);
      else pageTabsRef.current?.querySelector('[aria-pressed="true"]')?.focus();
    } catch (error) {
      if (error.status === 401) {
        closeDeleteDialog();
        setAuthenticated(false);
      } else {
        const message = error.message || "Could not update the order.";
        if (deleted) setDeletionError(message);
        else setLoadError(message);
      }
    } finally {
      setDeletionPendingId(null);
    }
  }

  const hasClasses = (stats?.classes?.length || 0) > 0;
  const exportUrl = getAdminExportCsvUrl({
    search,
    status: statusFilter,
    studentClass: hasClasses ? classFilter : "ALL",
    photoConfirmed: activeView === "confirmed",
    photoEdited: activeView === "edited",
  });

  if (!sessionChecked) {
    return (
      <main className="cpa-page">
        <div className="cpa-login-card">Checking admin session...</div>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="cpa-page cpa-page--centered">
        <section className="cpa-login-card">
          <div className="cpa-login-logos">
            <img src={CONCERT_EVENT.preschoolLogo} alt={CONCERT_EVENT.schoolName} />
            <img src={CONCERT_EVENT.photographerLogo} alt="Photographer" />
          </div>
          <h1>Concert Orders Admin</h1>
          <p>Sign in with your admin password to manage orders, receipts &amp; CSV exports.</p>

          <form className="cpa-login-form" onSubmit={handleLogin}>
            <label>
              <span>Admin Password</span>
              <div className="cpa-password-row">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                />
                <button
                  type="button"
                  className="cpa-btn cpa-btn--ghost"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </label>

            {loginError && (
              <div className="cpa-alert cpa-alert--error" role="alert">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              className="cpa-btn cpa-btn--primary"
              disabled={loginPending}
            >
              {loginPending ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="cpa-page">
      <div className="cpa-shell">
        <header className="cpa-topbar">
          <div className="cpa-topbar-brand">
            <img
              src={CONCERT_EVENT.preschoolLogo}
              alt={CONCERT_EVENT.schoolName}
              className="cpa-topbar-logo"
            />
            <div>
              <h1>Concert Photo Orders — Admin</h1>
              <p>
                {CONCERT_EVENT.schoolName}
                {engine ? ` · DB: ${engine}` : ""}
              </p>
            </div>
          </div>

          <div className="cpa-topbar-actions">
            <a
              className="cpa-btn cpa-btn--ghost"
              href="/payment"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Client Form ↗
            </a>
            {!isDeletedView && (
              <a className="cpa-btn cpa-btn--emerald" href={exportUrl}>
                Export CSV (Excel)
              </a>
            )}
            <button
              type="button"
              className="cpa-btn cpa-btn--ghost"
              onClick={refreshOrders}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
            <button
              type="button"
              className="cpa-btn cpa-btn--danger"
              onClick={handleLogout}
            >
              Log Out
            </button>
          </div>
        </header>

        <nav className="cpa-view-switch" aria-label="Order views" ref={pageTabsRef}>
          <button
            type="button"
            className="cpa-view-button"
            aria-pressed={activeView === "orders"}
            onClick={() => switchOrderView("orders")}
          >
            Orders
            {stats?.totalOrders > 0 && <span className="cpa-view-count">{stats.totalOrders}</span>}
          </button>
          <button
            type="button"
            className="cpa-view-button"
            aria-pressed={activeView === "confirmed"}
            onClick={() => switchOrderView("confirmed")}
          >
            Photo Confirmed
            {stats?.photoConfirmedCount > 0 && (
              <span className="cpa-view-count">{stats.photoConfirmedCount}</span>
            )}
          </button>
          <button
            type="button"
            className="cpa-view-button"
            aria-pressed={activeView === "edited"}
            onClick={() => switchOrderView("edited")}
          >
            Photo Edited
            {stats?.photoEditedCount > 0 && (
              <span className="cpa-view-count">{stats.photoEditedCount}</span>
            )}
          </button>
          <button
            type="button"
            className="cpa-view-button"
            aria-pressed={isDeletedView}
            onClick={() => switchOrderView("deleted")}
          >
            Recycle Bin
            {stats?.deletedCount > 0 && <span className="cpa-view-count">{stats.deletedCount}</span>}
          </button>
        </nav>

        {!isDeletedView && stats && (
          <section className="cpa-stats-grid" aria-label="Order metrics">
            <article className="cpa-stat-card">
              <span>Total Orders</span>
              <strong>{stats.totalOrders}</strong>
              <small>{stats.totalFrames} framed photos</small>
            </article>
            <article className="cpa-stat-card is-amber">
              <span>Pending Payment</span>
              <strong>{stats.pendingCount}</strong>
              <small>Awaiting slip</small>
            </article>
            <article className="cpa-stat-card is-blue">
              <span>Slip Uploaded</span>
              <strong>{stats.slipUploadedCount}</strong>
              <small>Needs verification</small>
            </article>
            <article className="cpa-stat-card is-emerald">
              <span>Confirmed / Paid</span>
              <strong>{stats.confirmedCount}</strong>
              <small>
                Half: {stats.halfPaidCount || 0} · Full/Deliv: {stats.fullPaidCount || 0}
              </small>
            </article>
            <article className="cpa-stat-card is-received">
              <span>Received (Confirmed)</span>
              <strong>{formatLkr(stats.receivedAmount || 0)}</strong>
              <small>Balance due: {formatLkr(stats.balanceDue ?? Math.max(0, (stats.totalRevenue || 0) - (stats.receivedAmount || 0)))}</small>
            </article>
            <article className="cpa-stat-card is-navy">
              <span>Expected Total</span>
              <strong>{formatLkr(stats.totalRevenue)}</strong>
              <small>50% Advance: {formatLkr(stats.expectedAdvance)}</small>
            </article>
          </section>
        )}

        <section
          className={
            isDeletedView
              ? "cpa-toolbar cpa-toolbar--bin"
              : hasClasses
                ? "cpa-toolbar"
                : "cpa-toolbar cpa-toolbar--no-class"
          }
        >
          <input
            type="search"
            value={search}
            onChange={(event) => {
              listRequestVersion.current += 1;
              setSearch(event.target.value);
            }}
            placeholder={
              isDeletedView
                ? "Search deleted orders by ID or name"
                : hasClasses
                  ? "Search by Order ID, Student Name, Parent, WhatsApp, Class, Note..."
                  : "Search by Order ID, Student Name, Parent, WhatsApp, Note..."
            }
            aria-label={isDeletedView ? "Search deleted orders" : "Search orders"}
          />

          {!isDeletedView && (
            <>
              <select
                value={statusFilter}
                onChange={(event) => {
                  listRequestVersion.current += 1;
                  setStatusFilter(event.target.value);
                }}
                aria-label="Filter by status"
              >
                <option value="ALL">All Statuses</option>
                {CONCERT_ORDER_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
              {hasClasses && (
                <select
                  value={classFilter}
                  onChange={(event) => {
                    listRequestVersion.current += 1;
                    setClassFilter(event.target.value);
                  }}
                  aria-label="Filter by class"
                >
                  <option value="ALL">All Classes</option>
                  {(stats?.classes || []).map((cls) => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </select>
              )}
            </>
          )}
        </section>

        {loadError && (
          <div className="cpa-alert cpa-alert--error" role="alert">
            {loadError}
          </div>
        )}
        {orderFeedback && (
          <div className="cpa-alert cpa-alert--info" role="status">
            {orderFeedback}
          </div>
        )}

        <section className="cpa-table-wrap" aria-label={isDeletedView ? "Deleted orders" : "Active orders"}>
          {orders.length === 0 ? (
            <div className="cpa-empty">
              {loading
                ? "Loading orders..."
                : isDeletedView && !search.trim()
                  ? "The Recycle Bin is empty."
                  : activeView === "confirmed" && !search.trim()
                    ? "No Photo Confirmed orders yet."
                    : activeView === "edited" && !search.trim()
                      ? "No Photo Edited orders yet."
                      : "No orders match your current filters."}
            </div>
          ) : (
            <table className="cpa-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>{hasClasses ? "Student & Class" : "Student"}</th>
                  <th>Parent &amp; WhatsApp</th>
                  <th>Frames &amp; Notes</th>
                  <th>Total / Paid</th>
                  <th>Receipt</th>
                  <th>Status</th>
                  {!isDeletedView && <th>Photo Work</th>}
                  {isDeletedView && <th>Deleted</th>}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const statusMeta = getOrderStatusMeta(order.status);
                  const orderItems = getOrderItems(order);
                  const received = computeOrderReceivedAmount(order);
                  return (
                    <tr key={order.id}>
                      <td>
                        <strong className="cpa-order-code">{order.orderCode}</strong>
                        <small className="cpa-date">{formatShortDate(order.createdAt)}</small>
                      </td>
                      <td>
                        <strong>{order.fullName}</strong>
                        {order.studentClass && <small className="cpa-sub">Class: {order.studentClass}</small>}
                        <small className="cpa-sub cpa-address">{order.address}</small>
                      </td>
                      <td>
                        <div>{order.parentName}</div>
                        <a
                          className="cpa-phone-link"
                          href={buildDirectWhatsappLink(order.whatsappNumber)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {order.whatsappNumber}
                        </a>
                      </td>
                      <td>
                        <div className="cpa-frames-cell">
                          {orderItems.map((item, idx) => (
                            <div key={`${item.frameSizeId}-${idx}`} className="cpa-frame-line">
                              <span>
                                {orderItems.length > 1 ? `F${idx + 1}: ` : ""}
                                <strong>{item.frameSizeLabel}</strong> × {item.imageCount}
                              </span>
                              {item.note && (
                                <small className="cpa-frame-note" title={item.note}>
                                  Note: {item.note}
                                </small>
                              )}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td>
                        <strong>{formatLkr(order.totalAmount)}</strong>
                        <small className="cpa-sub">
                          Half: {formatLkr(order.halfPaymentAmount)}
                        </small>
                        {received > 0 && (
                          <span className="cpa-paid-tag">
                            Paid: {received >= order.totalAmount ? "Full" : formatLkr(received)}
                          </span>
                        )}
                      </td>
                      <td>
                        {order.hasReceipt ? (
                          <button
                            type="button"
                            className="cpa-chip cpa-chip--blue"
                            onClick={() => openOrderModal(order)}
                          >
                            View Slip
                          </button>
                        ) : (
                          <span className="cpa-chip cpa-chip--muted">No slip</span>
                        )}
                      </td>
                      <td>
                        <select
                          className={`cpa-status-select cpa-tone--${statusMeta.tone}`}
                          value={order.status}
                          disabled={isDeletedView || savingId === order.id}
                          aria-label={`Status for ${order.orderCode}`}
                          onChange={(e) =>
                            handleInlineStatusChange(order.id, e.target.value)
                          }
                        >
                          {CONCERT_ORDER_STATUSES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      {!isDeletedView && (
                        <td>
                          <div className="cpa-photo-checks">
                            <label className="cpa-check-pill">
                              <input
                                type="checkbox"
                                checked={Boolean(order.photoConfirmed)}
                                disabled={savingId === order.id}
                                onChange={(e) =>
                                  handleTogglePhotoFlag(
                                    order.id,
                                    "photoConfirmed",
                                    e.target.checked
                                  )
                                }
                              />
                              <span>Confirmed</span>
                            </label>
                            <label className="cpa-check-pill">
                              <input
                                type="checkbox"
                                checked={Boolean(order.photoEdited)}
                                disabled={savingId === order.id}
                                onChange={(e) =>
                                  handleTogglePhotoFlag(
                                    order.id,
                                    "photoEdited",
                                    e.target.checked
                                  )
                                }
                              />
                              <span>Edited</span>
                            </label>
                          </div>
                        </td>
                      )}
                      {isDeletedView && <td>{formatShortDate(order.deletedAt)}</td>}
                      <td>
                        <div className="cpa-row-actions">
                          <button
                            type="button"
                            className="cpa-mini-btn"
                            onClick={() => openOrderModal(order)}
                          >
                            Details
                          </button>
                          {isDeletedView ? (
                            <button
                              type="button"
                              className="cpa-mini-btn cpa-mini-btn--restore"
                              aria-label={`Restore ${order.orderCode}`}
                              disabled={deletionPendingId !== null}
                              onClick={() => handleOrderDeletion(order, false)}
                            >
                              {deletionPendingId === order.id ? "Restoring..." : "Restore"}
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="cpa-mini-btn"
                                onClick={() => downloadConcertOrderPdf(order)}
                              >
                                PDF
                              </button>
                              <button
                                type="button"
                                className="cpa-mini-btn cpa-mini-btn--danger"
                                aria-label={`Delete ${order.orderCode}`}
                                disabled={deletionPendingId !== null}
                                onClick={(event) => openDeleteDialog(order, event.currentTarget)}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {orderToDelete && (
        <dialog
          className="cpa-delete-dialog"
          ref={deleteDialogRef}
          aria-labelledby="cpa-delete-title"
          aria-describedby="cpa-delete-description"
          onClick={(event) => {
            if (event.target === event.currentTarget && deletionPendingId === null) {
              closeDeleteDialog();
            }
          }}
          onCancel={(event) => {
            event.preventDefault();
            if (deletionPendingId === null) closeDeleteDialog();
          }}
        >
          <form onSubmit={(event) => {
            event.preventDefault();
            handleOrderDeletion(orderToDelete, true);
          }}>
            <h2 id="cpa-delete-title">Delete {orderToDelete.orderCode}?</h2>
            <p id="cpa-delete-description">
              {orderToDelete.fullName}&rsquo;s order will move to the Recycle Bin. You can restore it later.
            </p>
            {deletionError && (
              <div className="cpa-alert cpa-alert--error" role="alert">{deletionError}</div>
            )}
            <div className="cpa-modal-actions">
              <button
                type="button"
                className="cpa-btn cpa-btn--ghost"
                onClick={() => closeDeleteDialog()}
                disabled={deletionPendingId !== null}
              >
                Cancel
              </button>
              <button type="submit" className="cpa-btn cpa-btn--danger" disabled={deletionPendingId !== null}>
                {deletionPendingId === null ? "Move to Recycle Bin" : "Moving..."}
              </button>
            </div>
          </form>
        </dialog>
      )}

      {activeOrder && (
        <div
          className="cpa-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cpa-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveOrder(null);
          }}
        >
          <div className="cpa-modal">
            <header className="cpa-modal-head">
              <div>
                <span className="cpa-order-code">{activeOrder.orderCode}</span>
                <h2 id="cpa-modal-title">
                  {activeOrder.fullName}
                  {activeOrder.studentClass && ` — ${activeOrder.studentClass}`}
                </h2>
              </div>
              <button
                type="button"
                className="cpa-btn cpa-btn--ghost"
                aria-label="Close order details"
                onClick={() => setActiveOrder(null)}
              >
                Close ✕
              </button>
            </header>

            <div className="cpa-modal-body">
              <div className="cpa-modal-details">
                <dl>
                  {activeOrder.deletedAt && (
                    <div>
                      <dt>Moved to Recycle Bin</dt>
                      <dd>{formatShortDate(activeOrder.deletedAt)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Parent Name</dt>
                    <dd>{activeOrder.parentName}</dd>
                  </div>
                  <div>
                    <dt>WhatsApp</dt>
                    <dd>
                      <a
                        className="cpa-phone-link"
                        href={buildDirectWhatsappLink(activeOrder.whatsappNumber)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {activeOrder.whatsappNumber}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt>Address</dt>
                    <dd>{activeOrder.address}</dd>
                  </div>
                  {getOrderItems(activeOrder).map((item, idx, arr) => (
                    <div key={`${item.frameSizeId}-${idx}`}>
                      <dt>{arr.length > 1 ? `Frame ${idx + 1}` : "Frame & Count"}</dt>
                      <dd>
                        <div>
                          {item.frameSizeLabel} × {item.imageCount} ({formatLkr(item.unitPrice)} each)
                        </div>
                        {activeOrder.deletedAt && item.note && (
                          <small className="cpa-sub">Note: {item.note}</small>
                        )}
                      </dd>
                    </div>
                  ))}
                  <div>
                    <dt>Total / 50% Half</dt>
                    <dd>
                      <strong>{formatLkr(activeOrder.totalAmount)}</strong> / Half:{" "}
                      <strong>{formatLkr(activeOrder.halfPaymentAmount)}</strong>
                    </dd>
                  </div>
                  <div>
                    <dt>Received (Confirmed)</dt>
                    <dd>
                      <strong>{formatLkr(computeOrderReceivedAmount(activeOrder))}</strong>
                    </dd>
                  </div>
                </dl>

                {activeOrder.deletedAt ? (
                  modalNotes && (
                    <dl>
                      <div>
                        <dt>Admin Notes</dt>
                        <dd>{modalNotes}</dd>
                      </div>
                    </dl>
                  )
                ) : (
                  <form className="cpa-modal-form" onSubmit={handleModalSave}>
                    <label>
                      <span>Order Status</span>
                      <select
                        value={modalStatus}
                        onChange={(e) => setModalStatus(e.target.value)}
                      >
                        {CONCERT_ORDER_STATUSES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="cpa-modal-checks">
                      <label className="cpa-check-pill">
                        <input
                          type="checkbox"
                          checked={modalPhotoConfirmed}
                          onChange={(e) => setModalPhotoConfirmed(e.target.checked)}
                        />
                        <span>Photo Confirmed</span>
                      </label>
                      <label className="cpa-check-pill">
                        <input
                          type="checkbox"
                          checked={modalPhotoEdited}
                          onChange={(e) => setModalPhotoEdited(e.target.checked)}
                        />
                        <span>Photo Edited</span>
                      </label>
                    </div>

                    <div className="cpa-modal-frame-notes">
                      {getOrderItems(activeOrder).map((item, idx, arr) => (
                        <label key={`${item.frameSizeId}-${idx}`}>
                          <span>
                            {arr.length > 1
                              ? `Frame ${idx + 1} Photo Note (${item.frameSizeLabel} × ${item.imageCount})`
                              : `Photo Note (${item.frameSizeLabel} × ${item.imageCount})`}
                          </span>
                          <input
                            type="text"
                            maxLength={250}
                            value={modalItemNotes[idx] ?? ""}
                            onChange={(e) => {
                              const nextValue = e.target.value;
                              setModalItemNotes((prev) =>
                                prev.map((val, i) => (i === idx ? nextValue : val))
                              );
                            }}
                            placeholder="Photo file number, pose, or frame-specific note..."
                          />
                        </label>
                      ))}
                    </div>

                    <label>
                      <span>Admin Notes (General / Payment Ref / Delivery)</span>
                      <textarea
                        rows={2}
                        value={modalNotes}
                        onChange={(e) => setModalNotes(e.target.value)}
                        placeholder="Transfer reference, delivery notes..."
                      />
                    </label>

                    {modalFeedback && (
                      <div className="cpa-alert cpa-alert--info">{modalFeedback}</div>
                    )}

                    <div className="cpa-modal-actions">
                      <button
                        type="submit"
                        className="cpa-btn cpa-btn--primary"
                        disabled={modalSaving}
                      >
                        {modalSaving ? "Saving..." : "Save Changes"}
                      </button>
                      <button
                        type="button"
                        className="cpa-btn cpa-btn--ghost"
                        onClick={() => downloadConcertOrderPdf(activeOrder)}
                      >
                        Download PDF
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="cpa-modal-receipt">
                <h3>Uploaded Bank Receipt</h3>
                {activeOrder.hasReceipt ? (
                  <>
                    <div className="cpa-receipt-meta">
                      <span>{activeOrder.receiptOriginalName}</span>
                      <a
                        href={getAdminReceiptUrl(activeOrder.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open Full File ↗
                      </a>
                    </div>
                    {activeOrder.receiptMimeType === "application/pdf" ? (
                      <iframe
                        title={`Receipt for ${activeOrder.orderCode}`}
                        src={getAdminReceiptUrl(activeOrder.id)}
                        className="cpa-receipt-pdf"
                      />
                    ) : (
                      <img
                        src={getAdminReceiptUrl(activeOrder.id)}
                        alt={`Payment slip for ${activeOrder.orderCode}`}
                        className="cpa-receipt-img"
                      />
                    )}
                  </>
                ) : (
                  <div className="cpa-receipt-empty">
                    No receipt uploaded yet.
                    {!activeOrder.deletedAt && (
                      <> Parent can upload at <code>/payment</code> or send via WhatsApp.</>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
