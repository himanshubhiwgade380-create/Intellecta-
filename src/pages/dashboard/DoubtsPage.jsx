// Live Student Doubts & Replies Page — Role-scoped Firestore queries
import { useState, useEffect, useMemo } from 'react';
import {
  HiOutlinePlus,
  HiOutlineChatAlt2,
  HiOutlineCheckCircle,
  HiOutlineTrash,
  HiOutlineX,
  HiOutlinePaperAirplane,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { COLLECTIONS, ROLES, isAdminRole } from '../../utils/constants';
import { timeAgo } from '../../utils/helpers';
import { subscribeCollection } from '../../services/academicService';
import {
  subscribeToDoubts,
  createDoubt,
  updateDoubtStatus,
  deleteDoubt,
  subscribeToDoubtReplies,
  addDoubtReply,
  deleteDoubtReply,
} from '../../services/doubtService';

const STATUS_PILLS = {
  open: 'status-pill status-pill--warning',
  answered: 'status-pill status-pill--info',
  resolved: 'status-pill status-pill--success',
};

const DoubtsPage = () => {
  const { currentUser, userProfile, userRole } = useAuth();
  const isStudent = userRole === ROLES.STUDENT;
  const isAdmin = isAdminRole(userRole);

  const [doubts, setDoubts] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedDoubtId, setSelectedDoubtId] = useState(null);
  const [replies, setReplies] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Ask Doubt modal (students only)
  const [askOpen, setAskOpen] = useState(false);
  const [doubtForm, setDoubtForm] = useState({
    subjectId: '',
    teacherUid: '',
    title: '',
    description: '',
  });
  const [creatingDoubt, setCreatingDoubt] = useState(false);

  useEffect(() => {
    if (!currentUser?.uid || !userRole) return;

    const unsubDoubts = subscribeToDoubts(
      currentUser.uid,
      userRole,
      (list) => {
        setDoubts(list);
        setLoading(false);
      },
      () => setLoading(false)
    );

    const unsubSubjects = subscribeCollection(COLLECTIONS.SUBJECTS, setSubjects);
    const unsubStaff = subscribeCollection(COLLECTIONS.STAFF, setStaffList);

    return () => {
      unsubDoubts();
      unsubSubjects();
      unsubStaff();
    };
  }, [currentUser?.uid, userRole]);

  const filteredDoubts = useMemo(() => {
    if (statusFilter === 'all') return doubts;
    return doubts.filter((d) => (d.status || 'open') === statusFilter);
  }, [doubts, statusFilter]);

  const activeDoubt = useMemo(
    () => doubts.find((d) => d.id === selectedDoubtId) || filteredDoubts[0] || null,
    [doubts, filteredDoubts, selectedDoubtId]
  );

  useEffect(() => {
    if (!activeDoubt?.id) {
      setReplies([]);
      return;
    }
    const unsub = subscribeToDoubtReplies(activeDoubt.id, setReplies);
    return () => unsub();
  }, [activeDoubt?.id]);

  const openAskModal = () => {
    setDoubtForm({
      subjectId: subjects[0]?.id || '',
      teacherUid: staffList[0] ? (staffList[0].uid || staffList[0].id) : '',
      title: '',
      description: '',
    });
    setAskOpen(true);
  };

  const handleCreateDoubt = async (e) => {
    e.preventDefault();
    if (!doubtForm.teacherUid) {
      toast.error('Please select a teacher to ask');
      return;
    }
    if (!doubtForm.title.trim() || !doubtForm.description.trim()) {
      toast.error('Please enter a title and description');
      return;
    }

    const subj = subjects.find((s) => s.id === doubtForm.subjectId);
    const teacher = staffList.find((t) => (t.uid || t.id) === doubtForm.teacherUid);

    setCreatingDoubt(true);
    try {
      const newId = await createDoubt({
        studentUid: currentUser.uid,
        studentName: userProfile?.displayName || currentUser.displayName || 'Student',
        studentNumber: userProfile?.studentNumber || '',
        teacherUid: doubtForm.teacherUid,
        teacherName: teacher?.name || 'Teacher',
        subjectId: doubtForm.subjectId || '',
        subjectName: subj ? `${subj.code} — ${subj.name}` : 'General',
        title: doubtForm.title.trim(),
        description: doubtForm.description.trim(),
      });
      setSelectedDoubtId(newId);
      setAskOpen(false);
      toast.success('Doubt submitted to teacher!');
    } catch (err) {
      toast.error(err.message || 'Failed to submit doubt');
    } finally {
      setCreatingDoubt(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!activeDoubt || !replyText.trim()) return;

    setSendingReply(true);
    try {
      await addDoubtReply({
        doubtId: activeDoubt.id,
        message: replyText.trim(),
        authorUid: currentUser.uid,
        authorName: userProfile?.displayName || currentUser.displayName || 'User',
        authorRole: userRole,
      });
      setReplyText('');
    } catch (err) {
      toast.error(err.message || 'Failed to send reply');
    } finally {
      setSendingReply(false);
    }
  };

  const handleToggleResolve = async (doubt) => {
    const nextStatus = doubt.status === 'resolved' ? 'open' : 'resolved';
    try {
      await updateDoubtStatus(doubt.id, nextStatus);
      toast.success(`Doubt marked as ${nextStatus}`);
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleDeleteDoubt = async (doubtId) => {
    if (!window.confirm('Delete this doubt and its conversation?')) return;

    try {
      await deleteDoubt(doubtId);
      if (selectedDoubtId === doubtId) setSelectedDoubtId(null);
      toast.success('Doubt deleted');
    } catch (err) {
      toast.error(err.message || 'Failed to delete doubt');
    }
  };

  const handleDeleteReply = async (replyId) => {
    try {
      await deleteDoubtReply(replyId);
      toast.success('Reply deleted');
    } catch (err) {
      toast.error(err.message || 'Failed to delete reply');
    }
  };

  return (
    <div>
      <div className="dashboard-welcome">
        <h1>Student Doubts</h1>
        <p>
          {isStudent
            ? 'Ask subject questions directly to your teachers and track replies live.'
            : 'Review student questions assigned to you and reply in real time.'}
        </p>
      </div>

      {/* Toolbar */}
      <div className="page-toolbar">
        <div className="filter-pills">
          {['all', 'open', 'answered', 'resolved'].map((st) => (
            <button
              key={st}
              type="button"
              className={`filter-pill ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
              style={{ textTransform: 'capitalize' }}
            >
              {st}
            </button>
          ))}
        </div>

        {isStudent && (
          <button type="button" className="btn btn-primary" onClick={openAskModal}>
            <HiOutlinePlus /> Ask a Doubt
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ padding: 'var(--space-10)', display: 'flex', justifyContent: 'center' }}>
          <div className="spinner" />
        </div>
      ) : (
        <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1.35fr' }}>
          {/* Doubts List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {filteredDoubts.length > 0 ? (
              filteredDoubts.map((d) => {
                const isActive = activeDoubt?.id === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedDoubtId(d.id)}
                    className="glass-card interactive-card"
                    style={{
                      padding: 'var(--space-4)',
                      textAlign: 'left',
                      width: '100%',
                      borderColor: isActive ? 'var(--primary-500)' : undefined,
                      background: isActive ? 'rgba(99, 102, 241, 0.14)' : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--primary-300)', fontWeight: 'var(--font-weight-semibold)' }}>
                        {d.subjectName || 'General'}
                      </span>
                      <span className={STATUS_PILLS[d.status || 'open']} style={{ textTransform: 'capitalize' }}>
                        {d.status || 'open'}
                      </span>
                    </div>
                    <div style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-sm)', color: 'var(--text-primary)', marginBottom: 4 }}>
                      {d.title}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                      {isStudent ? `To: ${d.teacherName || 'Teacher'}` : `From: ${d.studentName || 'Student'}`}
                      {d.createdAt ? ` • ${timeAgo(d.createdAt)}` : ''}
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="glass-card empty-state" style={{ padding: 'var(--space-10)' }}>
                <HiOutlineChatAlt2 className="empty-state-icon" style={{ fontSize: '2.5rem', marginBottom: 'var(--space-3)' }} />
                <div className="empty-state-title" style={{ fontSize: 'var(--font-size-base)' }}>No doubts yet</div>
                <p className="empty-state-text">
                  {isStudent
                    ? 'Click "Ask a Doubt" to send a question to a teacher.'
                    : 'Questions assigned to you will appear here.'}
                </p>
              </div>
            )}
          </div>

          {/* Doubt Thread */}
          <div className="glass-card" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', minHeight: 360 }}>
            {activeDoubt ? (
              <>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-3)', paddingBottom: 'var(--space-4)', borderBottom: '1px solid var(--border-color-subtle)', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--primary-300)', marginBottom: 4 }}>
                      {activeDoubt.subjectName || 'General'} • Teacher: {activeDoubt.teacherName}
                    </div>
                    <h3 style={{ fontSize: 'var(--font-size-xl)', marginBottom: 4 }}>{activeDoubt.title}</h3>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                      Asked by {activeDoubt.studentName} {activeDoubt.studentNumber ? `(${activeDoubt.studentNumber})` : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleToggleResolve(activeDoubt)}
                    >
                      <HiOutlineCheckCircle />
                      {activeDoubt.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteDoubt(activeDoubt.id)}
                        aria-label="Delete doubt"
                      >
                        <HiOutlineTrash />
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ padding: 'var(--space-4) 0', color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)', lineHeight: 'var(--line-height-relaxed)', borderBottom: '1px solid var(--border-color-subtle)' }}>
                  {activeDoubt.description}
                </div>

                {/* Replies */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', padding: 'var(--space-4) 0', maxHeight: 320, overflowY: 'auto' }}>
                  {replies.length > 0 ? (
                    replies.map((reply) => {
                      const canDeleteReply = isAdmin || reply.authorUid === currentUser?.uid;
                      return (
                        <div
                          key={reply.id}
                          style={{
                            padding: 'var(--space-3) var(--space-4)',
                            borderRadius: 'var(--radius-lg)',
                            background: reply.authorUid === currentUser?.uid
                              ? 'rgba(99, 102, 241, 0.14)'
                              : 'rgba(255, 255, 255, 0.04)',
                            border: '1px solid var(--glass-border)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                            <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--primary-300)' }}>
                              {reply.authorName} ({reply.authorRole})
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                                {reply.createdAt ? timeAgo(reply.createdAt) : 'Just now'}
                              </span>
                              {canDeleteReply && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteReply(reply.id)}
                                  aria-label="Delete reply"
                                  style={{ color: 'var(--danger-400)', fontSize: 'var(--font-size-sm)' }}
                                >
                                  <HiOutlineTrash />
                                </button>
                              )}
                            </div>
                          </div>
                          <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-primary)' }}>
                            {reply.message}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div style={{ color: 'var(--text-tertiary)', fontSize: 'var(--font-size-sm)', textAlign: 'center', padding: 'var(--space-6)' }}>
                      No replies yet. Start the discussion below.
                    </div>
                  )}
                </div>

                {/* Reply Form */}
                <form onSubmit={handleSendReply} style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'auto', paddingTop: 'var(--space-3)' }}>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Write a reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-primary" disabled={sendingReply}>
                    <HiOutlinePaperAirplane /> Send
                  </button>
                </form>
              </>
            ) : (
              <div className="empty-state" style={{ padding: 'var(--space-10)' }}>
                <div className="empty-state-title" style={{ fontSize: 'var(--font-size-base)' }}>
                  Select a doubt to view conversation
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Ask Doubt Modal */}
      {askOpen && (
        <div className="modal-backdrop" onClick={() => setAskOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Ask a Doubt">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
              <h3 style={{ fontSize: 'var(--font-size-xl)' }}>Ask a Teacher</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setAskOpen(false)} aria-label="Close modal">
                <HiOutlineX />
              </button>
            </div>

            <form onSubmit={handleCreateDoubt} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div className="input-group">
                <label className="input-label" htmlFor="doubt-teacher">Teacher *</label>
                <select
                  id="doubt-teacher"
                  className="select-field"
                  value={doubtForm.teacherUid}
                  onChange={(e) => setDoubtForm({ ...doubtForm, teacherUid: e.target.value })}
                  required
                >
                  <option value="">Select a teacher...</option>
                  {staffList.map((t) => {
                    const uid = t.uid || t.id;
                    return (
                      <option key={uid} value={uid}>
                        {t.name} ({t.department})
                      </option>
                    );
                  })}
                </select>
                {staffList.length === 0 && (
                  <span className="input-helper">
                    No staff profiles available yet — an admin needs to create a staff member first.
                  </span>
                )}
              </div>

              {subjects.length > 0 && (
                <div className="input-group">
                  <label className="input-label" htmlFor="doubt-subject">Subject</label>
                  <select
                    id="doubt-subject"
                    className="select-field"
                    value={doubtForm.subjectId}
                    onChange={(e) => setDoubtForm({ ...doubtForm, subjectId: e.target.value })}
                  >
                    <option value="">General</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="input-group">
                <label className="input-label" htmlFor="doubt-title">Question Title *</label>
                <input
                  id="doubt-title"
                  type="text"
                  className="input-field"
                  placeholder="e.g. Time complexity of Merge Sort"
                  value={doubtForm.title}
                  onChange={(e) => setDoubtForm({ ...doubtForm, title: e.target.value })}
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label" htmlFor="doubt-desc">Details *</label>
                <textarea
                  id="doubt-desc"
                  rows={4}
                  className="input-field"
                  placeholder="Describe where you are stuck..."
                  value={doubtForm.description}
                  onChange={(e) => setDoubtForm({ ...doubtForm, description: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setAskOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creatingDoubt}>
                  {creatingDoubt ? 'Submitting...' : 'Submit Doubt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoubtsPage;
