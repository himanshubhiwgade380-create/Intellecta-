// Staff & Subject Assignment Management Page (Live Cloud Functions + Firestore)
import { useState, useEffect, useMemo } from 'react';
import {
  HiOutlineUserAdd,
  HiOutlineSearch,
  HiOutlineBookOpen,
  HiOutlineX,
  HiOutlinePlus,
  HiOutlineTrash,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { COLLECTIONS, ROLES } from '../../utils/constants';
import {
  subscribeCollection,
  callCreateStaff,
  callAssignSubjectToTeacher,
  callRemoveSubjectFromTeacher,
  deleteStaffRecord,
} from '../../services/academicService';

const INITIAL_STAFF_FORM = {
  name: '',
  email: '',
  password: '',
  staffId: '',
  department: '',
  designation: 'Assistant Professor',
  phone: '',
  qualification: '',
  subjectIds: [],
};

const StaffPage = () => {
  const { userRole } = useAuth();
  const canDelete = userRole === ROLES.SYSTEM_ADMIN;

  const [staffList, setStaffList] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [mappings, setMappings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Create Staff modal
  const [createOpen, setCreateOpen] = useState(false);
  const [staffForm, setStaffForm] = useState(INITIAL_STAFF_FORM);
  const [submittingStaff, setSubmittingStaff] = useState(false);

  // Assign Subject modal
  const [assignModalTeacher, setAssignModalTeacher] = useState(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [assignSemester, setAssignSemester] = useState('');
  const [submittingAssign, setSubmittingAssign] = useState(false);

  useEffect(() => {
    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 3) setLoading(false);
    };

    const unsubStaff = subscribeCollection(
      COLLECTIONS.STAFF,
      (data) => {
        setStaffList(data);
        markLoaded();
      },
      () => markLoaded()
    );
    const unsubSubjects = subscribeCollection(
      COLLECTIONS.SUBJECTS,
      (data) => {
        setSubjects(data);
        markLoaded();
      },
      () => markLoaded()
    );
    const unsubMappings = subscribeCollection(
      COLLECTIONS.TEACHER_SUBJECTS,
      (data) => {
        setMappings(data);
        markLoaded();
      },
      () => markLoaded()
    );

    return () => {
      unsubStaff();
      unsubSubjects();
      unsubMappings();
    };
  }, []);

  const subjectMap = useMemo(() => {
    const map = {};
    subjects.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [subjects]);

  const mappingsByTeacher = useMemo(() => {
    const grouped = {};
    mappings.forEach((m) => {
      if (!grouped[m.teacherUid]) grouped[m.teacherUid] = [];
      grouped[m.teacherUid].push(m);
    });
    return grouped;
  }, [mappings]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staffList;
    return staffList.filter((s) =>
      [s.name, s.email, s.staffId, s.department, s.designation]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [staffList, search]);

  const toggleInitialSubject = (subjectId) => {
    setStaffForm((prev) => {
      const exists = prev.subjectIds.includes(subjectId);
      return {
        ...prev,
        subjectIds: exists
          ? prev.subjectIds.filter((id) => id !== subjectId)
          : [...prev.subjectIds, subjectId],
      };
    });
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setSubmittingStaff(true);
    try {
      const res = await callCreateStaff(staffForm);
      toast.success(res?.message || 'Staff account created!');
      setStaffForm(INITIAL_STAFF_FORM);
      setCreateOpen(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingStaff(false);
    }
  };

  const handleAssignSubject = async (e) => {
    e.preventDefault();
    if (!assignModalTeacher || !selectedSubjectId) {
      toast.error('Select a subject to assign');
      return;
    }

    setSubmittingAssign(true);
    try {
      const res = await callAssignSubjectToTeacher({
        teacherUid: assignModalTeacher.uid || assignModalTeacher.id,
        subjectId: selectedSubjectId,
        department: assignModalTeacher.department,
        semester: assignSemester.trim() || null,
      });
      toast.success(res?.message || 'Subject assigned!');
      setAssignModalTeacher(null);
      setSelectedSubjectId('');
      setAssignSemester('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingAssign(false);
    }
  };

  const handleRemoveSubject = async (mappingId, subjectLabel) => {
    try {
      const res = await callRemoveSubjectFromTeacher(mappingId);
      toast.success(res?.message || `Removed ${subjectLabel}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteStaff = async (member, teacherMappings) => {
    if (!window.confirm(`Delete the staff record for ${member.name || member.email}?`)) return;

    try {
      await deleteStaffRecord(
        member.uid || member.id,
        teacherMappings.map((mapping) => mapping.id)
      );
      toast.success('Staff record deleted');
    } catch (err) {
      toast.error(err.message || 'Failed to delete staff record');
    }
  };

  return (
    <div>
      <div className="dashboard-welcome">
        <h1>Staff &amp; Teachers</h1>
        <p>Create teacher accounts and manage subject assignments via Cloud Functions.</p>
      </div>

      {/* Toolbar */}
      <div className="page-toolbar">
        <div className="input-with-icon page-toolbar-search">
          <HiOutlineSearch className="input-icon" />
          <input
            type="text"
            className="input-field"
            placeholder="Search by name, ID, email, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setCreateOpen(true)}
        >
          <HiOutlineUserAdd /> Add Staff Member
        </button>
      </div>

      {/* Staff Table */}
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
                  <th>Name &amp; Email</th>
                  <th>Staff ID</th>
                  <th>Department</th>
                  <th>Assigned Subjects</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStaff.length > 0 ? (
                  filteredStaff.map((member) => {
                    const teacherId = member.uid || member.id;
                    const teacherMappings = mappingsByTeacher[teacherId] || [];

                    return (
                      <tr key={member.id}>
                        <td>
                          <div style={{ fontWeight: 'var(--font-weight-semibold)' }}>{member.name}</div>
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                            {member.email} • {member.designation}
                          </div>
                        </td>
                        <td style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                          {member.staffId}
                        </td>
                        <td>{member.department}</td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {teacherMappings.length > 0 ? (
                              teacherMappings.map((m) => {
                                const subj = subjectMap[m.subjectId];
                                const label = subj ? `${subj.code} (${subj.name})` : m.subjectId;
                                return (
                                  <span
                                    key={m.id}
                                    className="status-pill status-pill--info"
                                    style={{ gap: 6 }}
                                  >
                                    {label}
                                    <button
                                      type="button"
                                      aria-label={`Remove ${label}`}
                                      onClick={() => handleRemoveSubject(m.id, label)}
                                      style={{
                                        color: 'inherit',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                      }}
                                    >
                                      <HiOutlineX />
                                    </button>
                                  </span>
                                );
                              })
                            ) : (
                              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                                No subjects assigned
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setAssignModalTeacher(member);
                              setSelectedSubjectId(subjects[0]?.id || '');
                            }}
                          >
                            <HiOutlinePlus /> Assign Subject
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteStaff(member, teacherMappings)}
                              aria-label={`Delete ${member.name || 'staff member'}`}
                              title="Delete staff record"
                            >
                              <HiOutlineTrash />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 'var(--space-10)', color: 'var(--text-tertiary)' }}>
                      No staff members found yet. Click &ldquo;Add Staff Member&rdquo; to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Staff Modal */}
      {createOpen && (
        <div className="modal-backdrop" onClick={() => setCreateOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Add Staff Member">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
              <h3 style={{ fontSize: 'var(--font-size-xl)' }}>Create Staff Account</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setCreateOpen(false)} aria-label="Close modal">
                <HiOutlineX />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div className="input-group">
                <label className="input-label" htmlFor="staff-name">Full Name *</label>
                <input
                  id="staff-name"
                  type="text"
                  className="input-field"
                  placeholder="Dr. Priya Nair"
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label" htmlFor="staff-email">Email Address *</label>
                <input
                  id="staff-email"
                  type="email"
                  className="input-field"
                  placeholder="priya@college.edu"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label" htmlFor="staff-password">Temporary Password *</label>
                <input
                  id="staff-password"
                  type="password"
                  className="input-field"
                  placeholder="Min. 6 characters"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  minLength={6}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-3)' }}>
                <div className="input-group">
                  <label className="input-label" htmlFor="staff-id">Staff ID *</label>
                  <input
                    id="staff-id"
                    type="text"
                    className="input-field"
                    placeholder="STF-101"
                    value={staffForm.staffId}
                    onChange={(e) => setStaffForm({ ...staffForm, staffId: e.target.value })}
                    required
                  />
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="staff-dept">Department *</label>
                  <input
                    id="staff-dept"
                    type="text"
                    className="input-field"
                    placeholder="Computer Science"
                    value={staffForm.department}
                    onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-3)' }}>
                <div className="input-group">
                  <label className="input-label" htmlFor="staff-designation">Designation *</label>
                  <input
                    id="staff-designation"
                    type="text"
                    className="input-field"
                    placeholder="Assistant Professor"
                    value={staffForm.designation}
                    onChange={(e) => setStaffForm({ ...staffForm, designation: e.target.value })}
                    required
                  />
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="staff-phone">Phone</label>
                  <input
                    id="staff-phone"
                    type="text"
                    className="input-field"
                    placeholder="+91 9876543210"
                    value={staffForm.phone}
                    onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="input-group">
                <label className="input-label" htmlFor="staff-qual">Qualification</label>
                <input
                  id="staff-qual"
                  type="text"
                  className="input-field"
                  placeholder="Ph.D. in Computer Science"
                  value={staffForm.qualification}
                  onChange={(e) => setStaffForm({ ...staffForm, qualification: e.target.value })}
                />
              </div>

              {subjects.length > 0 && (
                <div className="input-group">
                  <span className="input-label">Assign Subjects (Optional)</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {subjects.map((subj) => {
                      const active = staffForm.subjectIds.includes(subj.id);
                      return (
                        <button
                          key={subj.id}
                          type="button"
                          className={`filter-pill ${active ? 'active' : ''}`}
                          onClick={() => toggleInitialSubject(subj.id)}
                        >
                          {subj.code} — {subj.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submittingStaff}>
                  {submittingStaff ? 'Creating...' : 'Create Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Subject Modal */}
      {assignModalTeacher && (
        <div className="modal-backdrop" onClick={() => setAssignModalTeacher(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Assign Subject">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
              <h3 style={{ fontSize: 'var(--font-size-xl)' }}>
                Assign Subject to {assignModalTeacher.name}
              </h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setAssignModalTeacher(null)} aria-label="Close modal">
                <HiOutlineX />
              </button>
            </div>

            {subjects.length === 0 ? (
              <div style={{ padding: 'var(--space-4)', color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                <HiOutlineBookOpen style={{ marginRight: 6, verticalAlign: 'middle' }} />
                No subjects exist yet. Create a subject on the Subjects page first.
              </div>
            ) : (
              <form onSubmit={handleAssignSubject} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div className="input-group">
                  <label className="input-label" htmlFor="assign-subject-select">Subject *</label>
                  <select
                    id="assign-subject-select"
                    className="select-field"
                    value={selectedSubjectId}
                    onChange={(e) => setSelectedSubjectId(e.target.value)}
                    required
                  >
                    <option value="">Select a subject...</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name} ({s.department})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="assign-semester">Semester (Optional)</label>
                  <input
                    id="assign-semester"
                    type="text"
                    className="input-field"
                    placeholder="e.g. Fall 2026 / Sem 3"
                    value={assignSemester}
                    onChange={(e) => setAssignSemester(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setAssignModalTeacher(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submittingAssign}>
                    {submittingAssign ? 'Assigning...' : 'Assign Subject'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffPage;
