const BASE_URL = '/api';

function getHeaders() {
  const token = localStorage.getItem('telc_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function parseAuthJson(res, fallbackMsg, requestToken = null) {
  let data = {};
  try {
    data = await res.json();
  } catch (e) {}
  const tokenMatches = requestToken === null || localStorage.getItem('telc_token') === requestToken;
  if (res.status === 401 && data?.sessionInvalidated && tokenMatches) {
    window.dispatchEvent(new CustomEvent('telc-session-invalidated', {
      detail: data.error || 'Ihre Sitzung wurde beendet, da sich dieses Konto auf einem anderen Gerät angemeldet hat.'
    }));
  }
  if (!res.ok) {
    const err = new Error(data.error || fallbackMsg);
    err.status = res.status;
    err.sessionInvalidated = Boolean(data?.sessionInvalidated);
    throw err;
  }
  return data;
}

export const api = {
  // Auth
  login: async (email, password) => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: (email || '').trim().toLowerCase(), password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login fehlgeschlagen');
    return data;
  },

  register: async (userData) => {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registrierung fehlgeschlagen');
    return data;
  },

  demoLogin: async (role) => {
    const res = await fetch(`${BASE_URL}/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Demo-Login fehlgeschlagen');
    return data;
  },

  logout: async () => {
    const token = localStorage.getItem('telc_token');
    if (!token) return;
    await fetch(`${BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: getHeaders()
    });
  },

  getMe: async () => {
    const token = localStorage.getItem('telc_token');
    const res = await fetch(`${BASE_URL}/auth/me`, { headers: getHeaders(), cache: 'no-store' });
    return parseAuthJson(res, 'Nicht autorisiert', token);
  },

  // Admin
  getUsers: async () => {
    const res = await fetch(`${BASE_URL}/admin/users`, { headers: getHeaders(), cache: 'no-store' });
    const data = await parseAuthJson(res, 'Fehler beim Laden der Benutzer');
    return data.users;
  },

  createUser: async (userData) => {
    const res = await fetch(`${BASE_URL}/admin/users`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(userData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Fehler beim Erstellen des Benutzers');
    return data;
  },

  updateUserRole: async (userId, role) => {
    const res = await fetch(`${BASE_URL}/admin/users/${userId}/role`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ role })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Fehler beim Ändern der Berechtigung');
    return data;
  },

  toggleUserStatus: async (userId) => {
    const res = await fetch(`${BASE_URL}/admin/users/${userId}/toggle-status`, {
      method: 'PATCH',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Fehler beim Ändern des Status');
    return data;
  },

  updateUserStatus: async (userId, status) => {
    const res = await fetch(`${BASE_URL}/admin/users/${userId}/status`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ status })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Fehler beim Ändern des Status');
    return data;
  },

  deleteUser: async (userId) => {
    const res = await fetch(`${BASE_URL}/admin/users/${userId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Fehler beim Löschen des Benutzers');
    return data;
  },

  getExams: async () => {
    const res = await fetch(`${BASE_URL}/admin/exams`, { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Fehler beim Laden der Prüfungen');
    return data.exams || [];
  },

  saveExam: async (examData) => {
    const res = await fetch(`${BASE_URL}/admin/exams`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(examData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Fehler beim Speichern der Prüfung');
    return data;
  },

  deleteExam: async (examId) => {
    const res = await fetch(`${BASE_URL}/admin/exams/${examId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Fehler beim Löschen der Prüfung');
    return data;
  },

  getAllSubmissions: async () => {
    const res = await fetch(`${BASE_URL}/admin/submissions`, { headers: getHeaders(), cache: 'no-store' });
    const data = await parseAuthJson(res, 'Fehler beim Laden der Abgaben');
    return data.submissions || [];
  },

  getMySubmissions: async () => {
    const res = await fetch(`${BASE_URL}/submissions/mine`, { headers: getHeaders(), cache: 'no-store' });
    const data = await parseAuthJson(res, 'Fehler beim Laden Ihrer Ergebnisse');
    return data.submissions || [];
  },

  getAdminStats: async () => {
    const res = await fetch(`${BASE_URL}/admin/stats`, { headers: getHeaders(), cache: 'no-store' });
    return parseAuthJson(res, 'Fehler beim Laden der Statistiken');
  },

  getDatabaseStatus: async () => {
    const res = await fetch(`${BASE_URL}/admin/database/status`, { headers: getHeaders(), cache: 'no-store' });
    return parseAuthJson(res, 'Fehler beim Abrufen des Datenbankstatus');
  },

  exportDatabase: async () => {
    const res = await fetch(`${BASE_URL}/admin/database/export`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Fehler beim Exportieren der Datenbank');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `telc-c1-database-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },

  importDatabase: async (jsonData) => {
    const res = await fetch(`${BASE_URL}/admin/database/import`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(jsonData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Fehler beim Importieren');
    return data;
  },

  digitizePaper: async (formData) => {
    const token = localStorage.getItem('telc_token');
    const res = await fetch(`${BASE_URL}/admin/digitize-paper`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Digitalisierungsfehler');
    return data;
  },

  // Topics & Instant Practice
  getTopicsData: async () => {
    const res = await fetch(`${BASE_URL}/topics`, { headers: getHeaders(), cache: 'no-store' });
    const data = await parseAuthJson(res, 'Fehler beim Laden der Themen');
    return data.topicsData;
  },

  getSingleTopic: async (section, subteil, topicId) => {
    const res = await fetch(`${BASE_URL}/topics/${section}/${subteil}/${topicId}`, { headers: getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Thema nicht gefunden');
    return data;
  },

  evaluateInstant: async (payload) => {
    const res = await fetch(`${BASE_URL}/evaluate-instant`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await parseAuthJson(res, 'Fehler bei der Auswertung');
    return data.scorecard;
  },

  gradeEssayWithAI: async (payload) => {
    const res = await fetch(`${BASE_URL}/ai/grade-essay`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return parseAuthJson(res, 'KI-Bewertungsfehler');
  },

  createAdminTopic: async (section, subteil, newTopicData) => {
    const res = await fetch(`${BASE_URL}/admin/topics/${section}/${subteil}`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(newTopicData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Fehler beim Erstellen des Themas');
    return data;
  },

  updateAdminTopic: async (section, subteil, topicId, updatedTopicData) => {
    const res = await fetch(`${BASE_URL}/admin/topics/${section}/${subteil}/${topicId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(updatedTopicData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Fehler beim Speichern der Änderungen');
    return data;
  },

  deleteAdminTopic: async (section, subteil, topicId) => {
    const res = await fetch(`${BASE_URL}/admin/topics/${section}/${subteil}/${topicId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Fehler beim Löschen');
    return data;
  }
};
