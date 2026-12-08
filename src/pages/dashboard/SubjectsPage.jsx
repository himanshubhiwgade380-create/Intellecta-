// Subjects Management Page (Live Cloud Functions + Firestore)
import { useState, useEffect, useMemo } from 'react';
import {
  HiOutlinePlus,
  HiOutlineSearch,
  HiOutlineX,
  HiOutlineUserAdd,
  HiOutlineTrash,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { COLLECTIONS, ROLES, isAdminRole } from '../../utils/constants';
import {
  subscribeCollection,
  callCreateSubject,
  callAssignSubjectToTeacher,
  deleteSubjectRecord,
} from '../../services/academicService';

const INITIAL_SUBJECT_FORM = {
  code: '',
  name: '',
  department: '',
  semester: '',
  credits: '',
  description: '',
};

const SubjectsPage = () => {
  const { userRole } = useAuth();
  const canManage = isAdminRole(userRole);
  const canDelete = userRole === ROLES.SYSTEM_ADMIN;

  const [subjects, setSubjects] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [mappings, setMappings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Create Subject modal
  const [createOpen, setCreateOpen] = useState(false);
  const [subjectForm, setSubjectForm] = useState(INITIAL_SUBJECT_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Assign Teacher modal
  const [assignSubject, setAssignSubject] = useState(null);
  const [selectedTeacherUid, setSelectedTeacherUid] = useState('');
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    let loaded = 0;
    const done = () => {
      loaded += 1;
      if (loaded >= 3) setLoading(false);
    };

    const unsub1 = subscribeCollection(
      COLLECTIONS.SUBJECTS,
      (data) => {
        setSubjects(data);
        done();
      },
      () => done()
    );
    const unsub2 = subscribeCollection(
      COLLECTIONS.STAFF,
      (data) => {
        setStaffList(data);
        done();
      },
      () => done()
    );
    const unsub3 = subscribeCollection(
      COLLECTIONS.TEACHER_SUBJECTS,
      (data) => {
        setMappings(data);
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

  const staffByUid = useMemo(() => {
    const map = {};
    staffList.forEach((s) => {
      map[s.uid || s.id] = s;
    });
    return map;
  }, [staffList]);

  const teachersBySubject = useMemo(() => {
    const grouped = {};
    mappings.forEach((m) => {
      if (!grouped[m.subjectId]) grouped[m.subjectId] = [];
      const teacher = staffByUid[m.teacherUid];
      if (teacher) grouped[m.subjectId].push(teacher);
    });
    return grouped;
  }, [mappings, staffByUid]);

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter((s) =>
      [s.code, s.name, s.department, s.semester]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [subjects, search]);

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...subjectForm,
        credits: subjectForm.credits ? Number(subjectForm.credits) : null,
      };
      const res = await callCreateSubject(payload);
      toast.success(res?.message || 'Subject created!');
      setSubjectForm(INITIAL_SUBJECT_FORM);
      setCreateOpen(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignTeacher = async (e) => {
    e.preventDefault();
    if (!assignSubject || !selectedTeacherUid) {
      toast.error('Please select a teacher');
      return;
    }

    setAssigning(true);
    try {
      const res = await callAssignSubjectToTeacher({
        teacherUid: selectedTeacherUid,
        subjectId: assignSubject.id,
        department: assignSubject.department,
        semester: assignSubject.semester || null,
      });
      toast.success(res?.message || 'Teacher assigned to subject!');
      setAssignSubject(null);
      setSelectedTeacherUid('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAssigning(false);
    }
  };

  const handleDeleteSubject = async (subject) => {
    if (!window.confirm(`Delete subject ${subject.code || subject.name}?`)) return;

    try {
      const subjectMappings = mappings
        .filter((mapping) => mapping.subjectId === subject.id)
        .map((mapping) => mapping.id);
      await deleteSubjectRecord(subject.id, subjectMappings);
      toast.success('Subject deleted');
    } catch (err) {
      toast.error(err.message || 'Failed to delete subject');
    }
  };

  return (
    <div>
      <div className="dashboard-welcome">
        <h1>Subjects</h1>
        <p>Browse live curriculum subjects and assigned faculty.</p>
      </div>

      {/* Toolbar */}
      <div className="page-toolbar">
        <div className="input-with-icon page-toolbar-search">
          <HiOutlineSearch className="input-icon" />
          <input
            type="text"
            className="input-field"
            placeholder="Search by code, name, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {canManage && (
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <HiOutlinePlus /> Create Subject
          </button>
        )}
      </div>

      {/* Subjects Table */}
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
                  <th>Code</th>
                  <th>Subject Name</th>
                  <th>Department</th>
                  <th>Semester / Credits</th>
                  <th>Assigned Teachers</th>
                  {canManage && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.length > 0 ? (
                  filteredSubjects.map((subj) => {
                    const assigned = teachersBySubject[subj.id] || [];
                    return (
                      <tr key={subj.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 'var(--font-weight-semibold)', color: 'var(--primary-300)' }}>
                          {subj.code}
                        </td>
                        <td>
                          <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{subj.name}</div>
                          {subj.description && (
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                              {subj.description}
                            </div>
                          )}
                        </td>
                        <td>{subj.department}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {subj.semester || '—'} {subj.credits ? `• ${subj.credits} cr` : ''}
                        </td>
                        <td>
                          {assigned.length > 0 ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              {assigned.map((t) => (
                                <span key={t.id} className="status-pill status-pill--success">
                                  {t.name}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                              Unassigned
                            </span>
                          )}
                        </td>
                        {canManage && (
                          <td>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setAssignSubject(subj);
                                setSelectedTeacherUid(staffList[0] ? (staffList[0].uid || staffList[0].id) : '');
                              }}
                            >
                              <HiOutlineUserAdd /> Assign Teacher
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDeleteSubject(subj)}
                                aria-label={`Delete ${subj.name || 'subject'}`}
                                title="Delete subject"
                              >
                                <HiOutlineTrash />
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={canManage ? 6 : 5} style={{ textAlign: 'center', padding: 'var(--space-10)', color: 'var(--text-tertiary)' }}>
                      No subjects found in Firestore yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Subject Modal */}
      {createOpen && (
        <div className="modal-backdrop" onClick={() => setCreateOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Create Subject">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
              <h3 style={{ fontSize: 'var(--font-size-xl)' }}>Create Subject</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setCreateOpen(false)} aria-label="Close modal">
                <HiOutlineX />
              </button>
            </div>

            <form onSubmit={handleCreateSubject} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-3)' }}>
                <div className="input-group">
                  <label className="input-label" htmlFor="subj-code">Subject Code *</label>
                  <input
                    id="subj-code"
                    type="text"
                    className="input-field"
                    placeholder="CS-301"
                    value={subjectForm.code}
                    onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                    required
                  />
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="subj-dept">Department *</label>
                  <input
                    id="subj-dept"
                    type="text"
                    className="input-field"
                    placeholder="Computer Science"
                    value={subjectForm.department}
                    onChange={(e) => setSubjectForm({ ...subjectForm, department: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="input-group">
                <label className="input-label" htmlFor="subj-name">Subject Name *</label>
                <input
                  id="subj-name"
                  type="text"
                  className="input-field"
                  placeholder="Data Structures & Algorithms"
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-3)' }}>
                <div className="input-group">
                  <label className="input-label" htmlFor="subj-sem">Semester</label>
                  <input
                    id="subj-sem"
                    type="text"
                    className="input-field"
                    placeholder="Sem 3"
                    value={subjectForm.semester}
                    onChange={(e) => setSubjectForm({ ...subjectForm, semester: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="subj-credits">Credits</label>
                  <input
                    id="subj-credits"
                    type="number"
                    min="1"
                    max="10"
                    className="input-field"
                    placeholder="4"
                    value={subjectForm.credits}
                    onChange={(e) => setSubjectForm({ ...subjectForm, credits: e.target.value })}
                  />
                </div>
              </div>

              <div className="input-group">
                <label className="input-label" htmlFor="subj-desc">Description</label>
                <textarea
                  id="subj-desc"
                  rows={3}
                  className="input-field"
                  placeholder="Brief syllabus overview..."
                  value={subjectForm.description}
                  onChange={(e) => setSubjectForm({ ...subjectForm, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Teacher Modal */}
      {assignSubject && (
        <div className="modal-backdrop" onClick={() => setAssignSubject(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Assign Teacher">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
              <h3 style={{ fontSize: 'var(--font-size-xl)' }}>
                Assign Teacher to {assignSubject.code}
              </h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setAssignSubject(null)} aria-label="Close modal">
                <HiOutlineX />
              </button>
            </div>

            {staffList.length === 0 ? (
              <div style={{ padding: 'var(--space-4)', color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                No staff accounts found yet. Add a staff member on the Staff &amp; Teachers page first.
              </div>
            ) : (
              <form onSubmit={handleAssignTeacher} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div className="input-group">
                  <label className="input-label" htmlFor="assign-teacher-select">Teacher *</label>
                  <select
                    id="assign-teacher-select"
                    className="select-field"
                    value={selectedTeacherUid}
                    onChange={(e) => setSelectedTeacherUid(e.target.value)}
                    required
                  >
                    <option value="">Select a teacher...</option>
                    {staffList.map((t) => {
                      const uid = t.uid || t.id;
                      return (
                        <option key={uid} value={uid}>
                          {t.name} ({t.staffId} • {t.department})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setAssignSubject(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={assigning}>
                    {assigning ? 'Assigning...' : 'Assign Teacher'}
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

export default SubjectsPage;
