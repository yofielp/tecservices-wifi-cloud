const ALLOWED_LINES = [
  /^\/ip hotspot user profile set \[ find name="default" \] rate-limit="[0-9A-Za-z.]+\/[0-9A-Za-z.]+" session-timeout=(0s|[0-9]+[smhd]) keepalive-timeout=[0-9]+[smhd] shared-users=[0-9]{1,3} add-mac-cookie=(yes|no) mac-cookie-timeout=[0-9]+[smhd]$/,
  /^\/ip hotspot profile set \[ find name="hsprof1" \] http-cookie-lifetime=[0-9]+[smhd]$/
];

export function validateHotspotScript(script) {
  if (typeof script !== 'string' || !script.trim()) {
    return { ok: false, error: 'Script vacío' };
  }

  const lines = script
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0 || lines.length > 2) {
    return { ok: false, error: 'Cantidad de comandos no permitida' };
  }

  for (const line of lines) {
    if (line.includes(';') || line.includes('$(') || line.includes('`')) {
      return { ok: false, error: 'Caracteres no permitidos en el comando' };
    }
    const matches = ALLOWED_LINES.some((rx) => rx.test(line));
    if (!matches) {
      return { ok: false, error: `Comando fuera de lista blanca: ${line}` };
    }
  }

  return { ok: true, normalizedScript: lines.join('\n') };
}