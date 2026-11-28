import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as authService from '../services/authService';
import * as scheduleService from '../services/scheduleService';
import * as reportService from '../services/reportService';
import * as announcementService from '../services/announcementService';
import * as userService from '../services/userService';
import * as notificationService from '../services/notificationService';

const AppContext = createContext(null);

const ROLE_LABELS = {
  resident: 'Resident',
  collector: 'Collector',
  admin: 'Admin',
};

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [collected, setCollected] = useState({});
  const [scheduleOverrides, setScheduleOverrides] = useState([]);
  const [collectionLogs, setCollectionLogs] = useState({});
  const [reports, setReports] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [users, setUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [tab, setTabState] = useState('home');
  const [page, setPageState] = useState('dashboard');
  const [screen, setScreen] = useState(null);
  const [editingReportId, setEditingReportId] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState(null);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [mapPreview, setMapPreview] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
    }, 2600);
  }, []);

  const syncNotifications = useCallback(async () => {
    const next = await notificationService.getNotifications();
    setNotifications(next);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitialData() {
      try {
        const [schedData, reportList, annList, userList, notifList] = await Promise.all([
          scheduleService.getSchedules(),
          reportService.getReports(),
          announcementService.getAnnouncements(),
          userService.getUsers(),
          notificationService.getNotifications(),
        ]);
        if (!active) return;
        setSchedules(schedData.schedules);
        setCollected(schedData.collected);
        setScheduleOverrides(schedData.scheduleOverrides || []);
        setCollectionLogs(schedData.collectionLogs || {});
        setReports(reportList);
        setAnnouncements(annList);
        setUsers(userList);
        setNotifications(notifList);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    loadInitialData();
    return () => {
      active = false;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const resetScroll = () => window.scrollTo(0, 0);

  const setTab = useCallback((nextTab) => {
    setTabState(nextTab);
    setScreen(null);
    setEditingReportId(null);
    resetScroll();
  }, []);

  const setPage = useCallback((nextPage) => {
    setPageState(nextPage);
    resetScroll();
  }, []);

  const openNewReport = useCallback(() => {
    setEditingReportId(null);
    setScreen('newReport');
    resetScroll();
  }, []);

  const openEditReport = useCallback((reportId) => {
    setEditingReportId(reportId);
    setScreen('newReport');
    resetScroll();
  }, []);

  const cancelNewReport = useCallback(() => {
    setEditingReportId(null);
    setScreen(null);
    resetScroll();
  }, []);

  const toggleReg = useCallback(() => {
    setIsRegistering((prev) => !prev);
    resetScroll();
  }, []);

  const openLightbox = useCallback((src, title = '', subtitle = '') => {
    if (!src) return;
    setLightboxPhoto({ src, title, subtitle });
  }, []);

  const closeLightbox = useCallback(() => setLightboxPhoto(null), []);

  const openMapPreview = useCallback((pin, title = '', subtitle = '') => {
    if (!pin) return;
    setMapPreview({ pin, title, subtitle });
  }, []);

  const closeMapPreview = useCallback(() => setMapPreview(null), []);

  const login = useCallback(async (username, password) => {
    try {
      const loggedInUser = await authService.login(username, password);
      setUser(loggedInUser);
      setTabState('home');
      setPageState('dashboard');
      setScreen(null);
      setEditingReportId(null);
      resetScroll();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message || 'Login failed.' };
    }
  }, []);

  const sendRegisterOtp = useCallback(async (contact) => {
    try {
      const data = await authService.sendRegisterOtp(contact);
      return { ok: true, ...data };
    } catch (err) {
      return { ok: false, error: err.message || 'Could not send verification code.' };
    }
  }, []);

  const register = useCallback(
    async ({ name, username, password, brgy, contact, otpCode }) => {
      try {
        const createdUser = await authService.register({
          name,
          username,
          password,
          brgy,
          contact,
          otpCode,
        });
        const latestUsers = await userService.getUsers();
        setUsers(latestUsers);
        setUser(createdUser);
        setTabState('home');
        setIsRegistering(false);
        resetScroll();
        showToast('Account verified & created. Welcome!');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Registration failed.' };
      }
    },
    [showToast]
  );

  const requestPasswordReset = useCallback(async ({ username, contact }) => {
    try {
      const data = await authService.requestPasswordReset({ username, contact });
      return { ok: true, ...data };
    } catch (err) {
      return { ok: false, error: err.message || 'Unable to send reset code.' };
    }
  }, []);

  const resetPassword = useCallback(
    async ({ username, otpCode, newPassword }) => {
      try {
        await authService.resetPassword({ username, otpCode, newPassword });
        showToast('Password updated. You can now log in.');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Password reset failed.' };
      }
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    setTabState('home');
    setPageState('dashboard');
    setScreen(null);
    setEditingReportId(null);
    setIsRegistering(false);
    setEditingScheduleId(null);
    setLightboxPhoto(null);
    setMapPreview(null);
    resetScroll();
  }, []);

  const submitReport = useCallback(
    async ({ brgy, type, location, pin, photo, details }) => {
      if (!user) return { ok: false, error: 'Not signed in.' };
      try {
        const nextReports = await reportService.createReport({
          userId: user.id,
          brgy,
          type,
          location,
          pin,
          photo,
          details,
        });
        setReports(nextReports);
        await syncNotifications();
        setEditingReportId(null);
        setScreen(null);
        setTabState('reports');
        resetScroll();
        showToast('Report sent. Salamat!');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Could not submit report.' };
      }
    },
    [user, showToast, syncNotifications]
  );

  const editReport = useCallback(
    async (id, payload) => {
      try {
        const nextReports = await reportService.updateReport(id, payload, user);
        setReports(nextReports);
        setEditingReportId(null);
        setScreen(null);
        setTabState('reports');
        resetScroll();
        showToast('Report updated');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Could not update report.' };
      }
    },
    [user, showToast]
  );

  const removeReport = useCallback(
    async (id, toastText = 'Report cancelled') => {
      try {
        const nextReports = await reportService.deleteReport(id, user);
        setReports(nextReports);
        showToast(toastText);
        return { ok: true };
      } catch (err) {
        showToast(err.message || 'Action failed');
        return { ok: false, error: err.message };
      }
    },
    [user, showToast]
  );

  const updateMyProfile = useCallback(
    async (payload) => {
      if (!user) return { ok: false, error: 'Not signed in.' };
      try {
        const result = await userService.updateProfile(user.id, payload);
        setUser(result.user);
        setUsers(result.users);
        showToast(payload.newPassword ? 'Password updated' : 'Profile updated');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Unable to update profile.' };
      }
    },
    [user, showToast]
  );

  const toggleCollected = useCallback(
    async (barangayId) => {
      try {
        const result = await scheduleService.toggleCollected(barangayId, user);
        setCollected(result.collected);
        setCollectionLogs(result.collectionLogs);
        await syncNotifications();
        return { ok: true };
      } catch (err) {
        showToast(err.message || 'Could not update collection status.');
        return { ok: false, error: err.message };
      }
    },
    [user, showToast, syncNotifications]
  );

  const saveSchedule = useCallback(
    async (id, { days, time }) => {
      try {
        const nextSchedules = await scheduleService.updateSchedule(id, { days, time }, user);
        setSchedules(nextSchedules);
        await syncNotifications();
        setEditingScheduleId(null);
        showToast('Schedule saved');
        return { ok: true };
      } catch (err) {
        showToast(err.message || 'Could not save schedule.');
        return { ok: false, error: err.message || 'Could not save schedule.' };
      }
    },
    [user, showToast, syncNotifications]
  );

  const saveScheduleOverride = useCallback(
    async (payload) => {
      try {
        const nextOverrides = await scheduleService.saveScheduleOverride(payload, user);
        setScheduleOverrides(nextOverrides);
        await syncNotifications();
        showToast('Schedule override saved');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Could not save schedule override.' };
      }
    },
    [user, showToast, syncNotifications]
  );

  const deleteScheduleOverride = useCallback(
    async (id) => {
      try {
        const nextOverrides = await scheduleService.deleteScheduleOverride(id, user);
        setScheduleOverrides(nextOverrides);
        showToast('Override removed');
        return { ok: true };
      } catch (err) {
        showToast(err.message || 'Could not remove override.');
        return { ok: false, error: err.message };
      }
    },
    [user, showToast]
  );

  const updateReportStatus = useCallback(
    async (id, status, toastPrefix = 'Report marked: ') => {
      try {
        const nextReports = await reportService.updateReportStatus(id, status, user);
        setReports(nextReports);
        await syncNotifications();
        showToast(
          toastPrefix === 'Status updated' ? 'Status updated' : `${toastPrefix}${status}`
        );
        return { ok: true };
      } catch (err) {
        showToast(err.message || 'Could not update status');
        return { ok: false, error: err.message };
      }
    },
    [user, showToast, syncNotifications]
  );

  const saveReportNote = useCallback(
    async (id, adminNote) => {
      try {
        const nextReports = await reportService.updateReportNote(id, adminNote, user);
        setReports(nextReports);
        await syncNotifications();
        showToast('Admin note saved');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Could not save note.' };
      }
    },
    [user, showToast, syncNotifications]
  );

  const createAnnouncement = useCallback(
    async ({ title, message, targetBrgy = null }) => {
      try {
        const nextAnnouncements = await announcementService.createAnnouncement(
          {
            title,
            message,
            targetBrgy,
            authorId: user?.id || null,
            authorRole: user?.role || 'admin',
            authorName: user?.name || 'Barangay Admin',
          },
          user
        );
        setAnnouncements(nextAnnouncements);
        await syncNotifications();
        showToast(user?.role === 'collector' ? 'Route update posted' : 'Announcement posted');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Could not post announcement.' };
      }
    },
    [user, showToast, syncNotifications]
  );

  const editAnnouncement = useCallback(
    async (id, payload) => {
      try {
        const nextAnnouncements = await announcementService.updateAnnouncement(id, payload, user);
        setAnnouncements(nextAnnouncements);
        showToast('Announcement updated');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Could not update announcement.' };
      }
    },
    [user, showToast]
  );

  const deleteAnnouncement = useCallback(
    async (id) => {
      try {
        const nextAnnouncements = await announcementService.deleteAnnouncement(id, user);
        setAnnouncements(nextAnnouncements);
        showToast('Announcement deleted');
        return { ok: true };
      } catch (err) {
        showToast(err.message || 'Could not delete announcement.');
        return { ok: false, error: err.message };
      }
    },
    [user, showToast]
  );

  const addUser = useCallback(
    async (payload) => {
      try {
        const nextUsers = await userService.addUser(payload, user);
        setUsers(nextUsers);
        showToast(`${ROLE_LABELS[payload.role] || 'User'} added`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Unable to add user.' };
      }
    },
    [user, showToast]
  );

  const editUser = useCallback(
    async (userId, payload) => {
      try {
        const result = await userService.updateUser(userId, payload, user);
        setUsers(result.users);
        if (user && user.id === result.user.id) {
          setUser(result.user);
        }
        showToast('User updated');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Unable to update user.' };
      }
    },
    [user, showToast]
  );

  const removeUser = useCallback(
    async (userId) => {
      try {
        const nextUsers = await userService.deleteUser(userId, user);
        setUsers(nextUsers);
        showToast('User deleted');
        return { ok: true };
      } catch (err) {
        showToast(err.message || 'Could not delete user.');
        return { ok: false, error: err.message };
      }
    },
    [user, showToast]
  );

  const markNotificationRead = useCallback(
    async (id) => {
      if (!user) return;
      const next = await notificationService.markNotificationRead(id, user.id);
      setNotifications(next);
    },
    [user]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!user) return;
    const next = await notificationService.markAllNotificationsRead(user);
    setNotifications(next);
  }, [user]);

  const openScheduleModal = useCallback((id) => setEditingScheduleId(id), []);
  const closeScheduleModal = useCallback(() => setEditingScheduleId(null), []);

  const value = useMemo(
    () => ({
      user,
      schedules,
      collected,
      scheduleOverrides,
      collectionLogs,
      reports,
      announcements,
      users,
      notifications,
      tab,
      page,
      screen,
      editingReportId,
      isRegistering,
      editingScheduleId,
      lightboxPhoto,
      mapPreview,
      toastMessage,
      isLoading,
      setTab,
      setPage,
      openNewReport,
      openEditReport,
      cancelNewReport,
      toggleReg,
      openLightbox,
      closeLightbox,
      openMapPreview,
      closeMapPreview,
      login,
      sendRegisterOtp,
      register,
      requestPasswordReset,
      resetPassword,
      logout,
      submitReport,
      editReport,
      removeReport,
      updateMyProfile,
      toggleCollected,
      saveSchedule,
      saveScheduleOverride,
      deleteScheduleOverride,
      updateReportStatus,
      saveReportNote,
      createAnnouncement,
      editAnnouncement,
      deleteAnnouncement,
      addUser,
      editUser,
      removeUser,
      markNotificationRead,
      markAllNotificationsRead,
      openScheduleModal,
      closeScheduleModal,
    }),
    [
      user,
      schedules,
      collected,
      scheduleOverrides,
      collectionLogs,
      reports,
      announcements,
      users,
      notifications,
      tab,
      page,
      screen,
      editingReportId,
      isRegistering,
      editingScheduleId,
      lightboxPhoto,
      mapPreview,
      toastMessage,
      isLoading,
      setTab,
      setPage,
      openNewReport,
      openEditReport,
      cancelNewReport,
      toggleReg,
      openLightbox,
      closeLightbox,
      openMapPreview,
      closeMapPreview,
      login,
      sendRegisterOtp,
      register,
      requestPasswordReset,
      resetPassword,
      logout,
      submitReport,
      editReport,
      removeReport,
      updateMyProfile,
      toggleCollected,
      saveSchedule,
      saveScheduleOverride,
      deleteScheduleOverride,
      updateReportStatus,
      saveReportNote,
      createAnnouncement,
      editAnnouncement,
      deleteAnnouncement,
      addUser,
      editUser,
      removeUser,
      markNotificationRead,
      markAllNotificationsRead,
      openScheduleModal,
      closeScheduleModal,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
