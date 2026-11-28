import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { isNotificationVisibleToUser } from '../services/notificationService';
import { fmtDateTime } from '../utils/format';
import { Icon } from './Icon';

export function NotificationBell() {
  const {
    user,
    notifications,
    setTab,
    setPage,
    markNotificationRead,
    markAllNotificationsRead,
  } = useApp();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const myNotifs = useMemo(() => {
    if (!user) return [];
    return notifications
      .filter((n) => isNotificationVisibleToUser(n, user))
      .sort((a, b) => b.at - a.at);
  }, [notifications, user]);

  const unreadCount = useMemo(
    () => (user ? myNotifs.filter((n) => !n.readBy.includes(user.id)).length : 0),
    [myNotifs, user]
  );

  const handleItemClick = async (notif) => {
    await markNotificationRead(notif.id);
    setOpen(false);
    if (user.role === 'admin') {
      const targetPage =
        notif.navTab === 'reports'
          ? 'reports'
          : notif.navTab === 'schedule'
            ? 'schedules'
            : notif.navTab === 'home'
              ? 'announcements'
              : 'dashboard';
      setPage(targetPage);
    } else if (notif.navTab) {
      setTab(notif.navTab);
    }
  };

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className="notif-btn"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Icon name="bell" />
        {unreadCount > 0 ? (
          <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        ) : null}
      </button>

      {open ? (
        <div className="notif-popover" role="region" aria-label="Notifications">
          <div className="row" style={{ marginBottom: 10 }}>
            <b style={{ fontSize: 14 }}>Notifications ({unreadCount} unread)</b>
            <div className="btn-group">
              {unreadCount > 0 ? (
                <button
                  type="button"
                  className="btn link small"
                  style={{ padding: 0 }}
                  onClick={markAllNotificationsRead}
                >
                  Mark all read
                </button>
              ) : null}
              <button
                type="button"
                className="btn link sm"
                aria-label="Close notifications"
                style={{ padding: '2px 6px' }}
                onClick={() => setOpen(false)}
              >
                ✕
              </button>
            </div>
          </div>

          {myNotifs.length > 0 ? (
            <div className="notif-list">
              {myNotifs.slice(0, 12).map((n) => {
                const isRead = user && n.readBy.includes(user.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    className={`notif-item${isRead ? '' : ' unread'}`}
                    onClick={() => handleItemClick(n)}
                  >
                    <div className="row">
                      <span className="title" style={{ fontSize: 13 }}>
                        {n.title}
                      </span>
                      {!isRead ? <span className="notif-dot" aria-label="Unread" /> : null}
                    </div>
                    <div className="muted small" style={{ marginTop: 3 }}>
                      {n.message}
                    </div>
                    <div className="muted small" style={{ marginTop: 4, fontSize: 11 }}>
                      {fmtDateTime(n.at)}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="empty" style={{ padding: 18 }}>
              No notifications yet.
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
