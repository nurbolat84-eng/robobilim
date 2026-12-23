export interface ExportableCredential {
  name: string;
  roleLabel?: string;
  grade?: string;
  school?: string;
  username: string;
  email?: string;
  password?: string;
}

function escapeCsvCell(value: string): string {
  // Neutralize spreadsheet formula injection while keeping text readable
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function sanitizeFilenamePart(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9а-яәіңғүұқөһ_-]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'account';
}

export function downloadCredentialsCsv(
  credentials: ExportableCredential[],
  filenamePrefix = 'robobilim_login',
): void {
  const includeRole = credentials.some((c) => Boolean(c.roleLabel));
  const includeGrade = credentials.some((c) => Boolean(c.grade));
  const includeSchool = credentials.some((c) => Boolean(c.school));
  const includeEmail = credentials.some((c) => Boolean(c.email));

  const header: string[] = ['Аты-жөні'];
  if (includeRole) header.push('Рөлі');
  if (includeGrade) header.push('Сыныбы');
  if (includeSchool) header.push('Мектебі');
  header.push('Логин');
  if (includeEmail) header.push('Email');
  header.push('Құпиясөз');

  const rows = credentials.map((c) => {
    const row: string[] = [c.name];
    if (includeRole) row.push(c.roleLabel ?? '');
    if (includeGrade) row.push(c.grade ?? '');
    if (includeSchool) row.push(c.school ?? '');
    row.push(c.username);
    if (includeEmail) row.push(c.email ?? '');
    row.push(c.password ?? '');
    return row;
  });

  const csv = [header, ...rows]
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(';'))
    .join('\r\n');

  const date = new Date().toISOString().slice(0, 10);
  const suffix = credentials.length === 1 ? `_${sanitizeFilenamePart(credentials[0].username || credentials[0].name)}` : '';
  triggerFileDownload(
    `\uFEFF${csv}`,
    `${filenamePrefix}${suffix}_${date}.csv`,
    'text/csv;charset=utf-8;',
  );
}

export function downloadCredentialsTxt(
  credentials: ExportableCredential[],
  filenamePrefix = 'robobilim_login',
): void {
  const date = new Date().toLocaleDateString('kk-KZ', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const blocks = credentials.map((c, idx) => {
    const lines: string[] = [];
    if (credentials.length > 1) {
      lines.push(`${idx + 1}) ${c.name}`);
    } else {
      lines.push(`Аты-жөні: ${c.name}`);
    }
    if (c.roleLabel) lines.push(`Рөлі: ${c.roleLabel}`);
    if (c.grade) lines.push(`Сыныбы: ${c.grade}`);
    if (c.school) lines.push(`Мектебі: ${c.school}`);
    lines.push(`Логин: ${c.username}`);
    if (c.email) lines.push(`Email: ${c.email}`);
    if (c.password) {
      lines.push(`Құпиясөз: ${c.password}`);
    } else {
      lines.push('Құпиясөз: (қауіпсіздік үшін сақталмайды — өзіңіз орнатқан құпиясөзді қолданыңыз)');
    }
    return lines.join('\r\n');
  });

  const header = [
    'RoboBilim — Кіру деректері',
    `Жасалған күні: ${date}`,
    '================================',
  ].join('\r\n');

  const content = `${header}\r\n\r\n${blocks.join('\r\n\r\n--------------------------------\r\n\r\n')}\r\n`;
  const isoDate = new Date().toISOString().slice(0, 10);
  const suffix = credentials.length === 1 ? `_${sanitizeFilenamePart(credentials[0].username || credentials[0].name)}` : '';
  triggerFileDownload(
    `\uFEFF${content}`,
    `${filenamePrefix}${suffix}_${isoDate}.txt`,
    'text/plain;charset=utf-8;',
  );
}
