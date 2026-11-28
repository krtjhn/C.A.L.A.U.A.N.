import { useEffect, useState } from 'react';
import { Icon } from './Icon';
import { Logos } from './Logos';
import { NotificationBell } from './NotificationBell';

export function WebShell({
  user,
  userSub = '',
  navItems,
  activeTab,
  onTabChange,
  onLogout,
  onProfileClick = null,
  title,
  subtitle,
  headerAction = null,
  children,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleSelectTab = (key) => {
    setMenuOpen(false);
    onTabChange(key);
  };

  return (
    <div className="adm">
      <header className="mob-bar">
        <button
          type="button"
          className="mob-menu-btn"
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          aria-controls="app-sidebar"
          onClick={() => setMenuOpen(true)}
        >
          <Icon name="menu" />
        </button>
        <div className="brand">
          <Logos />
          <div>
            <b>C.A.L.A.U.A.N.</b>
            <small>Calauan, Laguna</small>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <div
          className="side-backdrop"
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <aside
        id="app-sidebar"
        className={`side${menuOpen ? ' open' : ''}`}
        aria-label="Sidebar navigation"
      >
        <div className="brand">
          <Logos />
          <div className="grow">
            <b>C.A.L.A.U.A.N.</b>
            <small>Calauan, Laguna</small>
          </div>
          <button
            type="button"
            className="side-close"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
          >
            ✕
          </button>
        </div>

        {navItems.map(([key, label, iconName]) => (
          <button
            key={key}
            type="button"
            className={activeTab === key ? 'on' : ''}
            aria-current={activeTab === key ? 'page' : undefined}
            onClick={() => handleSelectTab(key)}
          >
            <Icon name={iconName} />
            {label}
          </button>
        ))}

        <div className="sp" />
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            onLogout();
          }}
        >
          <Icon name="logout" />
          Log out
        </button>
      </aside>

      <main className="main">
        <div className="top">
          <div>
            <h1>{title}</h1>
            {subtitle ? (
              <div className="muted small" style={{ marginTop: 4 }}>
                {subtitle}
              </div>
            ) : null}
          </div>
          <div className="top-actions">
            {headerAction}
            <NotificationBell />
            {onProfileClick ? (
              <button
                type="button"
                className="who who-btn"
                onClick={onProfileClick}
                title="Open account settings"
              >
                <span className="who-text">
                  {user.name}
                  {userSub ? <span className="muted"> · {userSub}</span> : null}
                </span>
                <span className="av" aria-hidden="true">
                  {user.name[0]?.toUpperCase() || '?'}
                </span>
              </button>
            ) : (
              <div className="who">
                <span className="who-text">
                  {user.name}
                  {userSub ? <span className="muted"> · {userSub}</span> : null}
                </span>
                <span className="av" aria-hidden="true">
                  {user.name[0]?.toUpperCase() || '?'}
                </span>
              </div>
            )}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
