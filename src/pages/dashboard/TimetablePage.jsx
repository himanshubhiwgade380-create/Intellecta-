// Live Timetable Page — Firestore real-time schedule with role-based create/edit/delete
import { useState, useEffect, useMemo } from 'react';
import {
  HiOutlinePlus,
  HiOutlineSearch,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineX,
  HiOutlineClock,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { COLLECTIONS, ROLES, isAdminRole } from '../../utils/constants';
import {
  subscribeCollection,
  createTimetableSlot,
  updateTimetableSlot,
  deleteTimetableSlot,
} from '../../services/academicService';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const INITIAL_SLOT = {
  day: 'Monday',
  startTime: '09:00',
  endTime: '10:00',
  subjectId: '',
  subjectName: '',
  subjectCode: '',
  teacherUid: '',
  teacherName: '',
  department: '',
  semester: '',
  room: '',
};

const TimetablePage = () => {
  const { currentUser, userRole } = useAuth();
  const canEdit = isAdminRole(userRole) || userRole === ROLES.TEACHER;
  const canDelete = isAdminRole(userRole);

  const [slots, setSlots] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedDay, setSelectedDay] = useState('All');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [form, setForm] = useState(INITIAL_SLOT);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let loaded = 0;
    const done = () => {
      loaded += 1;
      if (loaded >= 3) setLoading(false);
    };

    const unsub1 = subscribeCollection(
      COLLECTIONS.TIMETABLE,
      (data) => {
        setSlots(data);
        done();
      },
      () => done()
    );
    const unsub2 = subscribeCollection(
      COLLECTIONS.SUBJECTS,
      (data) => {
        setSubjects(data);
        done();
      },
      () => done()
    );
    const unsub3 = subscribeCollection(
      COLLECTIONS.STAFF,
      (data) => {
        setStaffList(data);
        done();
      },
      () => done()
    );

    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, []);

  const filteredSlots = useMemo(() => {
    const q = search.trim().toLowerCase();
    return slots
      .filter((s) => (selectedDay === 'All' ? true : s.day === selectedDay))
      .filter((s) =>
        !q ||
        [s.subjectName, s.subjectCode, s.teacherName, s.room, s.department, s.day]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      )
      .sort((a, b) => {
        const dayDiff = DAYS.indexOf(a.day) - DAYS.indexOf(b.day);
        if (dayDiff !== 0) return dayDiff;
        return (a.startTime || '').localeCompare(b.startTime || '');
      });
  }, [slots, selectedDay, search]);

  const openCreateModal = () => {
    const defaultSubject = subjects[0];
    const defaultTeacher = staffList[0];
    setEditingSlotId(null);
    setForm({
      ...INITIAL_SLOT,
      subjectId: defaultSubject?.id || '',
      subjectName: defaultSubject?.name || '',
      subjectCode: defaultSubject?.code || '',
      department: defaultSubject?.department || '',
      semester: defaultSubject?.semester || '',
      teacherUid: defaultTeacher ? (defaultTeacher.uid || defaultTeacher.id) : '',
      teacherName: defaultTeacher?.name || '',
    });
    setModalOpen(true);
  };

  const openEditModal = (slot) => {
    setEditingSlotId(slot.id);
    setForm({
      day: slot.day || 'Monday',
      startTime: slot.startTime || '09:00',
      endTime: slot.endTime || '10:00',
      subjectId: slot.subjectId || '',
      subjectName: slot.subjectName || '',
      subjectCode: slot.subjectCode || '',
      teacherUid: slot.teacherUid || '',
      teacherName: slot.teacherName || '',
      department: slot.department || '',
      semester: slot.semester || '',
      room: slot.room || '',
    });
    setModalOpen(true);
  };

  const handleSubjectSelect = (subjectId) => {
    const subj = subjects.find((s) => s.id === subjectId);
    setForm((prev) => ({
      ...prev,
      subjectId,
      subjectName: subj?.name || prev.subjectName,
      subjectCode: subj?.code || prev.subjectCode,
      department: subj?.department || prev.department,
      semester: subj?.semester || prev.semester,
    }));
  };

  const handleTeacherSelect = (teacherUid) => {
    const teacher = staffList.find((t) => (t.uid || t.id) === teacherUid);
    setForm((prev) => ({
      ...prev,
      teacherUid,
      teacherName: teacher?.name || prev.teacherName,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.subjectName.trim() || !form.room.trim()) {
      toast.error('Subject and room are required');
      return;
    }

    setSaving(true);
    try {
      if (editingSlotId) {
        await updateTimetableSlot(editingSlotId, form);
        toast.success('Timetable slot updated!');
      } else {
        await createTimetableSlot(form, currentUser.uid);
        toast.success('Timetable slot added!');
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message || 'Failed to save timetable slot');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slotId) => {
    if (!window.confirm('Delete this timetable slot?')) return;

    try {
      await deleteTimetableSlot(slotId);
      toast.success('Timetable slot removed');
    } catch (err) {
      toast.error(err.message || 'Failed to delete slot');
    }
  };

  return (
    <div>
      <div className="dashboard-welcome">
        <h1>Timetable</h1>
        <p>Weekly class schedule synced live with Firestore.</p>
      </div>

      {/* Toolbar */}
      <div className="page-toolbar">
        <div className="input-with-icon page-toolbar-search">
          <HiOutlineSearch className="input-icon" />
          <input
            type="text"
            className="input-field"
            placeholder="Search subject, teacher, room..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-pills">
          {['All', ...DAYS].map((day) => (
            <button
              key={day}
              type="button"
              className={`filter-pill ${selectedDay === day ? 'active' : ''}`}
              onClick={() => setSelectedDay(day)}
            >
              {day}
            </button>
          ))}
        </div>

        {canEdit && (
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
            <HiOutlinePlus /> Add Slot
          </button>
        )}
      </div>

      {/* Table */}
      <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 'var(--space-10)', display: 'flex', justifyContent: 'center' }}>
            <div className="spinner" />
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Time</th>
                  <th>Subject</th>
                  <th>Teacher</th>
                  <th>Room / Dept</th>
                  {(canEdit || canDelete) && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredSlots.length > 0 ? (
                  filteredSlots.map((slot) => (
                    <tr key={slot.id}>
                      <td>
                        <span className="status-pill status-pill--info">{slot.day}</span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                        <HiOutlineClock style={{ verticalAlign: 'middle', marginRight: 6 }} />
                        {slot.startTime} – {slot.endTime}
                      </td>
                      <td>
                        <div style={{ fontWeight: 'var(--font-weight-semibold)' }}>
                          {slot.subjectCode ? `${slot.subjectCode}: ` : ''}
                          {slot.subjectName}
                        </div>
                        {slot.semester && (
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                            {slot.semester}
                          </div>
                        )}
                      </td>
                      <td>{slot.teacherName || 'TBA'}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {slot.room} {slot.department ? `• ${slot.department}` : ''}
                      </td>
                      {(canEdit || canDelete) && (
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {canEdit && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openEditModal(slot)}
                                aria-label="Edit slot"
                              >
                                <HiOutlinePencil />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDelete(slot.id)}
                                aria-label="Delete slot"
                              >
                                <HiOutlineTrash />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={canEdit || canDelete ? 6 : 5} style={{ textAlign: 'center', padding: 'var(--space-10)', color: 'var(--text-tertiary)' }}>
                      No timetable entries found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Timetable Slot">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
              <h3 style={{ fontSize: 'var(--font-size-xl)' }}>
                {editingSlotId ? 'Edit Timetable Slot' : 'Add Timetable Slot'}
              </h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setModalOpen(false)} aria-label="Close modal">
                <HiOutlineX />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 'var(--space-3)' }}>
                <div className="input-group">
                  <label className="input-label" htmlFor="tt-day">Day *</label>
                  <select
                    id="tt-day"
                    className="select-field"
                    value={form.day}
                    onChange={(e) => setForm({ ...form, day: e.target.value })}
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="tt-start">Start Time *</label>
                  <input
                    id="tt-start"
                    type="time"
                    className="input-field"
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    required
                  />
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="tt-end">End Time *</label>
                  <input
                    id="tt-end"
                    type="time"
                    className="input-field"
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    required
                  />
                </div>
              </div>

              {subjects.length > 0 ? (
                <div className="input-group">
                  <label className="input-label" htmlFor="tt-subject-select">Subject *</label>
                  <select
                    id="tt-subject-select"
                    className="select-field"
                    value={form.subjectId}
                    onChange={(e) => handleSubjectSelect(e.target.value)}
                  >
                    <option value="">Select subject...</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="input-group">
                  <label className="input-label" htmlFor="tt-subject-text">Subject Name *</label>
                  <input
                    id="tt-subject-text"
                    type="text"
                    className="input-field"
                    placeholder="e.g. Data Structures"
                    value={form.subjectName}
                    onChange={(e) => setForm({ ...form, subjectName: e.target.value })}
                    required
                  />
                </div>
              )}

              {staffList.length > 0 ? (
                <div className="input-group">
                  <label className="input-label" htmlFor="tt-teacher-select">Teacher</label>
                  <select
                    id="tt-teacher-select"
                    className="select-field"
                    value={form.teacherUid}
                    onChange={(e) => handleTeacherSelect(e.target.value)}
                  >
                    <option value="">Select teacher...</option>
                    {staffList.map((t) => {
                      const uid = t.uid || t.id;
                      return (
                        <option key={uid} value={uid}>
                          {t.name} ({t.department})
                        </option>
                      );
                    })}
                  </select>
                </div>
              ) : (
                <div className="input-group">
                  <label className="input-label" htmlFor="tt-teacher-text">Teacher Name</label>
                  <input
                    id="tt-teacher-text"
                    type="text"
                    className="input-field"
                    placeholder="e.g. Dr. Alan Smith"
                    value={form.teacherName}
                    onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
                  />
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 'var(--space-3)' }}>
                <div className="input-group">
                  <label className="input-label" htmlFor="tt-room">Room *</label>
                  <input
                    id="tt-room"
                    type="text"
                    className="input-field"
                    placeholder="e.g. Lab 2B"
                    value={form.room}
                    onChange={(e) => setForm({ ...form, room: e.target.value })}
                    required
                  />
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="tt-dept">Department</label>
                  <input
                    id="tt-dept"
                    type="text"
                    className="input-field"
                    placeholder="Computer Science"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimetablePage;
