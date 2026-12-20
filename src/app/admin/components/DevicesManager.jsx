'use client';

import { useState } from 'react';

export default function DevicesManager({
  devices,
  orgs,
  sites,
  selectedSiteId,
  siteForm,
  onCreateDevice,
  onUpdateDevice,
  onDeleteDevice,
  onQueueConfig,
  onCopy
}) {
  const [form, setForm] = useState({
    org_id: orgs[0]?.id || '',
    site_id: selectedSiteId || '',
    name: '',
    model: 'RouterBOARD 2011iL',
    serial_number: '',
    ip_address: '192.168.10.1',
    hotspot_user: 'invitado_wifi',
    hotspot_pass: 'Tec2026*'
  });

  const buildConfigScript = (site) => {
    const rate = `${site?.bandwidth_up || '2M'}/${site?.bandwidth_down || '5M'}`;
    const st = site?.session_timeout === 'none' ? '0s' : (site?.session_timeout || '2h');
    const ka = site?.keepalive_timeout || '1h';
    const su = site?.shared_users || 50;
    const cl = site?.cookie_lifetime || '3d';
    return [
      `/ip hotspot user profile set [ find name="default" ] rate-limit="${rate}" session-timeout=${st} keepalive-timeout=${ka} shared-users=${su} add-mac-cookie=yes mac-cookie-timeout=${cl}`,
      `/ip hotspot profile set [ find name="hsprof1" ] http-cookie-lifetime=${cl}`
    ].join('\n');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onCreateDevice({ ...form, site_id: form.site_id || selectedSiteId });
    setForm((p) => ({ ...p, name: '', serial_number: '' }));
  };

  return (
    <div className="card panel" style={{ gap: '1rem' }}>
      <div className="panel-title">Módulo de Dispositivos (Asignación, Edición, Borrado y Config)</div>

      <form onSubmit={handleSubmit} className="grid-3">
        <select value={form.org_id} onChange={(e) => setForm({ ...form, org_id: e.target.value })} className="form-select">
          {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <select value={form.site_id || selectedSiteId} onChange={(e) => setForm({ ...form, site_id: e.target.value })} className="form-select">
          {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input required placeholder="Nombre router" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="form-input" />
        <input placeholder="Modelo" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="form-input" />
        <input placeholder="IP gestión / Hotspot" value={form.ip_address} onChange={(e) => setForm({ ...form, ip_address: e.target.value })} className="form-input" />
        <button type="submit" className="btn-accent">Agregar Router</button>
      </form>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Router</th>
              <th>Cliente / Sede</th>
              <th>IP</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((d) => {
              const site = sites.find((s) => s.id === d.site_id) || siteForm;
              return (
                <tr key={d.id}>
                  <td>
                    <input value={d.name || ''} onChange={(e) => onUpdateDevice(d.id, { name: e.target.value }, false)} className="form-input" />
                  </td>
                  <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <select value={d.org_id || ''} onChange={(e) => onUpdateDevice(d.id, { org_id: e.target.value }, true)} className="form-select">
                      <option value="">Sin cliente</option>
                      {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                    <select value={d.site_id || ''} onChange={(e) => onUpdateDevice(d.id, { site_id: e.target.value }, true)} className="form-select">
                      {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </td>
                  <td><input value={d.ip_address || ''} onChange={(e) => onUpdateDevice(d.id, { ip_address: e.target.value }, false)} className="form-input" /></td>
                  <td><span className="badge badge-emerald">{d.status || 'online'}</span></td>
                  <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <button type="button" onClick={() => onQueueConfig(d, buildConfigScript(site))} className="btn-accent">Aplicar Config</button>
                    <button type="button" onClick={() => onUpdateDevice(d.id, { name: d.name, ip_address: d.ip_address }, true)} className="btn-emerald">Guardar</button>
                    <button type="button" onClick={() => onCopy(buildConfigScript(site), 'Script')} className="btn-dark">Script</button>
                    <button type="button" onClick={() => onDeleteDevice(d.id)} className="btn-dark">Borrar</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}