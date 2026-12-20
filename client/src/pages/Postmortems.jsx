import { useState } from 'react';
import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { incidentApi, postmortemApi } from '../services/api.js';
import { DemoTag, PostmortemBadge, SeverityBadge } from '../components/Badges.jsx';
import Icon from '../components/ui/Icon.jsx';
import SegmentedControl from '../components/ui/SegmentedControl.jsx';
import { EmptyState, ErrorBox, TableSkeleton } from '../components/States.jsx';
import { POSTMORTEM_STATUSES } from '../constants.js';
import { formatDuration, incidentRef, timeAgo } from '../utils/format.js';

export default function Postmortems() {
  const [filter, setFilter] = useState('All');
  const pm = useFetch(() => postmortemApi.list(), []);
  const resolved = useFetch(() => incidentApi.list({ status: 'Resolved' }), []);

  const loading = (pm.loading && !pm.data) || (resolved.loading && !resolved.data);
  const error = pm.error || resolved.error;
  const reloadAll = () => { pm.reload(); resolved.reload(); };

  const documented = new Set((pm.data || []).map((p) => String(p.incident._id)));
  const waiting = (resolved.data || []).filter((i) => !documented.has(String(i._id)));
  const shown = (pm.data || []).filter((p) => filter === 'All' || p.status === filter);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Postmortems</h1>
          <p className="lede">Written reviews of what went wrong and what the team will change. Start one from a resolved incident.</p>
        </div>
      </div>

      {error ? (
        <ErrorBox error={error} onRetry={reloadAll} />
      ) : loading ? (
        <div className="panel flush"><TableSkeleton /></div>
      ) : (
        <div className="stack">
          {waiting.length > 0 && (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Waiting for a postmortem</h2>
                  <div className="sub">{waiting.length} resolved incident{waiting.length === 1 ? '' : 's'} not documented yet</div>
                </div>
              </div>
              <div className="list-rows">
                {waiting.map((i) => (
                  <div key={i._id} className="list-row">
                    <SeverityBadge severity={i.severity} />
                    <div className="grow">
                      <Link to={`/incidents/${i._id}`} className="title">{i.title}</Link>
                      <span className="muted small"><span className="ref">{incidentRef(i._id)}</span> - resolved {timeAgo(i.resolvedAt)}</span>
                    </div>
                    <Link to={`/incidents/${i._id}/postmortem`} className="btn btn-ghost btn-sm"><Icon name="doc" size={15} />Write postmortem</Link>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="panel flush">
            <div className="panel-head">
              <h2>All postmortems</h2>
              <SegmentedControl label="Filter by status" value={filter} options={['All', ...POSTMORTEM_STATUSES]} onChange={setFilter} />
            </div>

            {pm.data.length === 0 ? (
              <EmptyState icon="doc" title="No postmortems yet" text="Resolve an incident, then document its root cause, lessons learned and follow-up actions.">
                <Link to="/incidents" className="btn btn-primary">Go to incidents</Link>
              </EmptyState>
            ) : shown.length === 0 ? (
              <EmptyState icon="search" title={`No ${filter} postmortems`} />
            ) : (
              <div className="table-wrap" style={{ marginTop: 12 }}>
                <table className="table stack-sm">
                  <thead>
                    <tr><th>Severity</th><th>Incident</th><th>Report status</th><th>Actions done</th><th>Updated</th></tr>
                  </thead>
                  <tbody>
                    {shown.map((p) => {
                      const total = p.actionItems.length;
                      const done = p.actionItems.filter((a) => a.done).length;
                      const resolveMs = p.incident.resolvedAt ? new Date(p.incident.resolvedAt) - new Date(p.incident.createdAt) : null;
                      return (
                        <tr key={p._id} className={`sev-rail rail-${p.incident.severity.toLowerCase()}`}>
                          <td><SeverityBadge severity={p.incident.severity} /></td>
                          <td className="cell-main">
                            <Link to={`/incidents/${p.incident._id}/postmortem`} className="row-link">{p.incident.title}</Link>{' '}
                            {p.isDemo && <DemoTag />}
                            <div className="row-sub">
                              <span className="ref">{incidentRef(p.incident._id)}</span>
                              {resolveMs !== null && ` - resolved in ${formatDuration(resolveMs)}`}
                            </div>
                          </td>
                          <td><PostmortemBadge status={p.status} /></td>
                          <td style={{ minWidth: 140 }}>
                            {total === 0 ? (
                              <span className="muted">No actions</span>
                            ) : (
                              <>
                                <div className="progress" aria-hidden="true"><span style={{ width: `${(done / total) * 100}%` }} /></div>
                                <div className="muted small" style={{ marginTop: 4 }}>{done} of {total}</div>
                              </>
                            )}
                          </td>
                          <td className="muted nowrap">{timeAgo(p.updatedAt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
