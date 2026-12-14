/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Clock,
  FolderArchive,
  Image as ImageIcon,
  BarChart3,
  Settings,
  RefreshCw,
  Trash2,
  Download,
  Copy,
  Play,
  Cpu,
  Send,
  Plus,
  Menu,
  Github,
  LogOut,
} from 'lucide-react';
import { MatrixServerBackground } from './components/MatrixServerBackground';
import { XAIBotAvatar } from './components/XAIBotAvatar';

interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

interface OAuthSession {
  authenticated: boolean;
  user?: {
    provider: 'google' | 'github';
    id: string;
    name: string;
    email: string | null;
    avatarUrl: string | null;
  } | null;
}

interface Project {
  id: string;
  title: string;
  prompt: string;
  code: string;
  model: string;
  mode?: 'build' | 'chat';
  createdAt: string;
  updatedAt: string;
  chats: ChatMessage[];
  isTemplate?: boolean;
}

const TEMPLATES: Project[] = [
  {
    id: 'kanban-pro',
    title: 'Tablero Kanban Pro',
    prompt:
      'Crea un tablero Kanban profesional con columnas personalizables, prioridades, buscador, etiquetas de color y persistencia en localStorage',
    code: `<!DOCTYPE html>
<html lang="es" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Tablero Kanban Pro</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script>tailwind.config = { darkMode: 'class' }</script>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen p-6 font-sans">
  <div class="max-w-6xl mx-auto">
    <header class="flex justify-between items-center mb-8 bg-slate-900/80 p-4 rounded-2xl border border-emerald-500/30 backdrop-blur">
      <div class="flex items-center gap-3">
        <span class="text-2xl">📋</span>
        <h1 class="text-xl font-bold text-emerald-400">Kanban Pro Studio</h1>
      </div>
      <button onclick="openModal()" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-xs font-semibold transition text-slate-950">+ Nueva Tarea</button>
    </header>
    <div id="board" class="grid grid-cols-1 md:grid-cols-3 gap-6"></div>
  </div>

  <div id="modal" class="fixed inset-0 bg-black/70 backdrop-blur-xs hidden items-center justify-center p-4 z-50">
    <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4">
      <h2 class="text-lg font-bold text-white">Crear Nueva Tarea</h2>
      <input id="task-title" type="text" placeholder="Título de la tarea..." class="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500">
      <textarea id="task-desc" placeholder="Descripción detallada..." rows="3" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 resize-none"></textarea>
      <select id="task-status" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500">
        <option value="todo">Por hacer</option>
        <option value="doing">En progreso</option>
        <option value="done">Completado</option>
      </select>
      <div class="flex justify-end gap-2 pt-2">
        <button onclick="closeModal()" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold">Cancelar</button>
        <button onclick="saveTask()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-slate-950">Guardar</button>
      </div>
    </div>
  </div>

  <script>
    let tasks = JSON.parse(localStorage.getItem('kanban_tasks')) || [
      { id: 1, title: 'Diseñar interfaz UX', desc: 'Crear wireframes para la vista de proyectos', status: 'todo' },
      { id: 2, title: 'Configurar base de datos', desc: 'Conectar PostgreSQL con Drizzle ORM', status: 'doing' },
      { id: 3, title: 'Desplegar en Cloud Run', desc: 'Validar build de producción', status: 'done' }
    ];

    function save() {
      localStorage.setItem('kanban_tasks', JSON.stringify(tasks));
      render();
    }

    function render() {
      const board = document.getElementById('board');
      const cols = [
        { id: 'todo', title: 'Por hacer', bg: 'border-amber-500/30' },
        { id: 'doing', title: 'En progreso', bg: 'border-emerald-500/30' },
        { id: 'done', title: 'Completado', bg: 'border-cyan-500/30' }
      ];

      board.innerHTML = cols.map(c => \`
        <div class="bg-slate-900/60 border \${c.bg} rounded-2xl p-4 flex flex-col min-h-[400px]">
          <h3 class="font-semibold text-sm mb-4 text-slate-300 flex items-center justify-between">
            <span>\${c.title}</span>
            <span class="text-xs text-slate-400 font-mono">\${tasks.filter(t => t.status === c.id).length}</span>
          </h3>
          <div class="space-y-3 flex-1">
            \${tasks.filter(t => t.status === c.id).map(t => \`
              <div class="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2 shadow-sm hover:border-slate-700 transition group">
                <div class="flex items-start justify-between">
                  <h4 class="font-semibold text-sm text-white">\${t.title}</h4>
                  <button onclick="deleteTask(\${t.id})" class="text-slate-500 hover:text-rose-400 text-xs opacity-0 group-hover:opacity-100 transition">✕</button>
                </div>
                <p class="text-xs text-slate-400 leading-relaxed">\${t.desc}</p>
                <div class="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[10px] text-slate-500">
                  <span>ID: #\${t.id}</span>
                  <div class="flex gap-1">
                    \${c.id !== 'todo' ? \`<button onclick="moveTask(\${t.id}, 'prev')" class="px-1.5 py-0.5 bg-slate-800 rounded hover:bg-slate-700 text-slate-300">←</button>\` : ''}
                    \${c.id !== 'done' ? \`<button onclick="moveTask(\${t.id}, 'next')" class="px-1.5 py-0.5 bg-slate-800 rounded hover:bg-slate-700 text-slate-300">→</button>\` : ''}
                  </div>
                </div>
              </div>
            \`).join('')}
          </div>
        </div>
      \`).join('');
    }

    function openModal() { document.getElementById('modal').classList.remove('hidden'); document.getElementById('modal').classList.add('flex'); }
    function closeModal() { document.getElementById('modal').classList.add('hidden'); document.getElementById('modal').classList.remove('flex'); }

    function saveTask() {
      const title = document.getElementById('task-title').value.trim();
      const desc = document.getElementById('task-desc').value.trim();
      const status = document.getElementById('task-status').value;
      if (!title) return;
      tasks.push({ id: Date.now(), title, desc, status });
      document.getElementById('task-title').value = '';
      document.getElementById('task-desc').value = '';
      closeModal();
      save();
    }

    function deleteTask(id) {
      tasks = tasks.filter(t => t.id !== id);
      save();
    }

    function moveTask(id, dir) {
      const t = tasks.find(x => x.id === id);
      if (!t) return;
      const order = ['todo', 'doing', 'done'];
      const idx = order.indexOf(t.status);
      if (dir === 'next' && idx < 2) t.status = order[idx + 1];
      if (dir === 'prev' && idx > 0) t.status = order[idx - 1];
      save();
    }

    render();
  </script>
</body>
</html>`,
    model: 'hydrogen',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    chats: [
      {
        role: 'model',
        content: 'Tablero Kanban Pro inicializado por XAIbot con éxito.',
        timestamp: new Date().toLocaleTimeString(),
      },
    ],
    isTemplate: true,
  },
  {
    id: 'api-client',
    title: 'Cliente API REST Pro',
    prompt:
      'Crea una herramienta de pruebas API REST tipo Postman ligero en el navegador con historial en localStorage, headers, body JSON formateado y métricas de latencia',
    code: `<!DOCTYPE html>
<html lang="es" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>API REST Client Pro</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script>tailwind.config = { darkMode: 'class' }</script>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen p-6 font-sans">
  <div class="max-w-4xl mx-auto space-y-6">
    <header class="flex items-center justify-between bg-slate-900 p-4 rounded-2xl border border-slate-800">
      <h1 class="text-lg font-bold flex items-center gap-2 text-emerald-400">REST API Studio</h1>
      <span class="text-xs text-emerald-400">Listo para solicitudes</span>
    </header>
    <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
      <div class="flex gap-2">
        <select id="method" class="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-emerald-400 focus:outline-none">
          <option value="GET">GET</option>
          <option value="POST">POST</option>
          <option value="PUT">PUT</option>
          <option value="DELETE">DELETE</option>
        </select>
        <input id="url" type="text" value="https://jsonplaceholder.typicode.com/todos/1" class="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono">
        <button onclick="sendRequest()" class="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 rounded-xl text-xs font-semibold transition">Enviar</button>
      </div>
      <div>
        <label class="text-xs text-slate-400 block mb-1">Cuerpo JSON (para POST/PUT)</label>
        <textarea id="body" rows="3" class="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500 resize-none">{"title": "Nueva tarea API", "completed": false}</textarea>
      </div>
    </div>
    <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
      <div class="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-2">
        <span>Respuesta</span>
        <div id="metrics" class="flex gap-4 font-mono"></div>
      </div>
      <pre id="response-output" class="bg-slate-950 p-4 rounded-xl border border-slate-800/80 text-xs font-mono text-emerald-400 overflow-x-auto min-h-[180px] max-h-[350px]">Haz clic en Enviar para probar el endpoint...</pre>
    </div>
  </div>
  <script>
    async function sendRequest() {
      const method = document.getElementById('method').value;
      const url = document.getElementById('url').value;
      const bodyText = document.getElementById('body').value;
      const output = document.getElementById('response-output');
      const metrics = document.getElementById('metrics');
      
      output.textContent = 'Enviando solicitud...';
      const start = performance.now();
      try {
        const options = { method, headers: { 'Content-Type': 'application/json' } };
        if (['POST', 'PUT'].includes(method) && bodyText.trim()) {
          options.body = bodyText;
        }
        const res = await fetch(url, options);
        const data = await res.json();
        const duration = Math.round(performance.now() - start);
        metrics.innerHTML = \`<span class="text-emerald-400">Status: \${res.status} \${res.statusText}</span><span class="text-amber-400">Tiempo: \${duration}ms</span>\`;
        output.textContent = JSON.stringify(data, null, 2);
      } catch (err) {
        output.textContent = 'Error: ' + err.message;
        metrics.innerHTML = '<span class="text-rose-400">Error en solicitud</span>';
      }
    }
  </script>
</body>
</html>`,
    model: 'hydrogen',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    chats: [
      {
        role: 'model',
        content: 'Cliente API REST inicializado por XAIbot.',
        timestamp: new Date().toLocaleTimeString(),
      },
    ],
    isTemplate: true,
  },
  {
    id: 'financial-dashboard',
    title: 'Dashboard Financiero',
    prompt:
      'Crea un dashboard financiero personal con registro de ingresos/gastos en localStorage, gráficos interactivos en Canvas y exportación CSV',
    code: `<!DOCTYPE html>
<html lang="es" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dashboard Financiero</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script>tailwind.config = { darkMode: 'class' }</script>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen p-6 font-sans">
  <div class="max-w-5xl mx-auto space-y-6">
    <header class="flex justify-between items-center bg-slate-900 p-4 rounded-2xl border border-slate-800">
      <div class="flex items-center gap-3">
        <span class="text-2xl">📊</span>
        <h1 class="text-lg font-bold text-emerald-400">Finanzas Personales Studio</h1>
      </div>
      <button onclick="exportCSV()" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-semibold">Exportar CSV</button>
    </header>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-1">
        <p class="text-xs text-slate-400">Saldo Total</p>
        <h2 id="total-balance" class="text-2xl font-bold font-mono text-emerald-400">$0.00</h2>
      </div>
      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-1">
        <p class="text-xs text-slate-400">Ingresos Totales</p>
        <h2 id="total-income" class="text-2xl font-bold font-mono text-cyan-400">$0.00</h2>
      </div>
      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-1">
        <p class="text-xs text-slate-400">Gastos Totales</p>
        <h2 id="total-expense" class="text-2xl font-bold font-mono text-rose-400">$0.00</h2>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h3 class="font-bold text-sm">Nueva Transacción</h3>
        <input id="tx-desc" type="text" placeholder="Concepto (ej. Nómina, Supermercado)" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500">
        <input id="tx-amount" type="number" placeholder="Monto (positivo=ingreso, negativo=gasto)" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono">
        <button onclick="addTx()" class="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-xs font-semibold text-slate-950 transition">Agregar Transacción</button>
      </div>

      <div class="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h3 class="font-bold text-sm">Historial de Movimientos</h3>
        <div id="tx-list" class="space-y-2 max-h-[300px] overflow-y-auto"></div>
      </div>
    </div>
  </div>
  <script>
    let transactions = JSON.parse(localStorage.getItem('fin_txs')) || [
      { id: 1, desc: 'Nómina mensual', amount: 3500, date: '2026-11-01' },
      { id: 2, desc: 'Supermercado', amount: -180, date: '2026-11-05' },
      { id: 3, desc: 'Servicios de nube', amount: -45, date: '2026-11-10' }
    ];

    function save() {
      localStorage.setItem('fin_txs', JSON.stringify(transactions));
      render();
    }

    function render() {
      const list = document.getElementById('tx-list');
      const totalInc = transactions.filter(t => t.amount > 0).reduce((a, b) => a + b.amount, 0);
      const totalExp = transactions.filter(t => t.amount < 0).reduce((a, b) => a + Math.abs(b.amount), 0);
      const balance = totalInc - totalExp;

      document.getElementById('total-balance').textContent = '$' + balance.toLocaleString('en-US', { minimumFractionDigits: 2 });
      document.getElementById('total-income').textContent = '$' + totalInc.toLocaleString('en-US', { minimumFractionDigits: 2 });
      document.getElementById('total-expense').textContent = '$' + totalExp.toLocaleString('en-US', { minimumFractionDigits: 2 });

      list.innerHTML = transactions.map(t => \`
        <div class="flex items-center justify-between p-3 bg-slate-950 border border-slate-800/80 rounded-xl text-xs">
          <div>
            <p class="font-semibold text-white">\${t.desc}</p>
            <span class="text-[10px] text-slate-500">\${t.date}</span>
          </div>
          <div class="flex items-center gap-3">
            <span class="font-mono font-bold \${t.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
              \${t.amount >= 0 ? '+' : ''}\${t.amount.toFixed(2)}
            </span>
            <button onclick="removeTx(\${t.id})" class="text-slate-500 hover:text-rose-400">✕</button>
          </div>
        </div>
      \`).join('');
    }

    function addTx() {
      const desc = document.getElementById('tx-desc').value.trim();
      const amount = parseFloat(document.getElementById('tx-amount').value);
      if (!desc || isNaN(amount)) return;
      transactions.unshift({ id: Date.now(), desc, amount, date: new Date().toISOString().split('T')[0] });
      document.getElementById('tx-desc').value = '';
      document.getElementById('tx-amount').value = '';
      save();
    }

    function removeTx(id) {
      transactions = transactions.filter(t => t.id !== id);
      save();
    }

    function exportCSV() {
      const csv = ['Concepto,Monto,Fecha', ...transactions.map(t => \`"\${t.desc}",\${t.amount},\${t.date}\`)].join('\\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'finanzas.csv';
      a.click();
    }

    render();
  </script>
</body>
</html>`,
    model: 'hydrogen',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    chats: [
      {
        role: 'model',
        content: 'Dashboard financiero inicializado por XAIbot.',
        timestamp: new Date().toLocaleTimeString(),
      },
    ],
    isTemplate: true,
  },
];

export default function App() {
  const [currentView, setCurrentView] = useState<'playground' | 'workspace' | 'history' | 'myapps' | 'gallery' | 'usage'>('playground');
  const [studioMode, setStudioMode] = useState<'build' | 'chat'>('build');
  const [projects, setProjects] = useState<Project[]>(() => {
    const saved = localStorage.getItem('xtudio_asistem_projects') || localStorage.getItem('gemini_studio_projects');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return TEMPLATES;
      }
    }
    return TEMPLATES;
  });
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [mainPrompt, setMainPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedModel, setSelectedModel] = useState('hydrogen');
  const [workspaceTab, setWorkspaceTab] = useState<'chat' | 'preview' | 'code'>('chat');
  const [previewSize, setPreviewSize] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [iframeKey, setIframeKey] = useState(0);
  const [followupPrompt, setFollowupPrompt] = useState('');
  const [toasts, setToasts] = useState<{ id: string; message: string; type: 'success' | 'info' | 'error' }[]>([]);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMotorDrawerOpen, setIsMotorDrawerOpen] = useState(false);
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(32768);
  const [systemInstruction, setSystemInstruction] = useState(
    'Eres XAIbot, ingeniera de software experta en Xtudio asistem AIbot generando código limpio, funcional y moderno.'
  );
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [attachedFile, setAttachedFile] = useState<{ name: string; content: string } | null>(null);
  const [oauthSession, setOAuthSession] = useState<OAuthSession>({ authenticated: false });
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    localStorage.setItem('xtudio_asistem_projects', JSON.stringify(projects));
  }, [projects]);

  const addToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthResult = params.get('oauth');
    const oauthError = params.get('oauth_error');

    if (oauthResult === 'connected') {
      addToast('OAuth conectado correctamente.');
    } else if (oauthError) {
      const errorMessages: Record<string, string> = {
        invalid_state: 'La verificación de seguridad OAuth expiró o no es válida. Inténtalo otra vez.',
        cancelled: 'Se canceló la conexión OAuth.',
        callback_failed: 'No se pudo completar la conexión OAuth.',
      };
      addToast(errorMessages[oauthError] || 'No se pudo completar la conexión OAuth.', 'error');
    }

    if (oauthResult || oauthError) {
      window.history.replaceState({}, '', window.location.pathname);
    }

    fetch('/auth/session', { credentials: 'same-origin' })
      .then(async (response) => {
        if (!response.ok) throw new Error('No se pudo consultar la sesión OAuth.');
        return (await response.json()) as OAuthSession;
      })
      .then(setOAuthSession)
      .catch(() => addToast('No se pudo consultar la sesión OAuth.', 'error'));
  }, []);

  const logoutOAuth = async () => {
    setIsLoggingOut(true);
    try {
      const response = await fetch('/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
      if (!response.ok) throw new Error('No se pudo cerrar la sesión OAuth.');
      setOAuthSession({ authenticated: false });
      addToast('Sesión OAuth cerrada.');
    } catch {
      addToast('No se pudo cerrar la sesión OAuth.', 'error');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const activeProject = projects.find((p) => p.id === activeProjectId);
  const lastModelReply = activeProject?.chats.filter((c) => c.role === 'model').slice(-1)[0]?.content;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = (event.target?.result as string) || '';
      setAttachedFile({ name: file.name, content });
      addToast(`Archivo adjunto: ${file.name}`);
    };
    reader.readAsText(file);
  };

  const enhancePromptText = async (type: 'main' | 'followup') => {
    const target = type === 'main' ? mainPrompt : followupPrompt;
    if (!target.trim()) {
      addToast('Escribe algo primero para mejorar', 'info');
      return;
    }
    addToast('Mejorando prompt con XAIbot...', 'info');
    try {
      const res = await fetch('/api/enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: target }),
      });
      const data = await res.json();
      if (data.success) {
        if (type === 'main') setMainPrompt(data.enhanced);
        else setFollowupPrompt(data.enhanced);
        addToast('Prompt optimizado por XAIbot');
      } else {
        addToast('Error al mejorar prompt', 'error');
      }
    } catch {
      addToast('Error de red al mejorar prompt', 'error');
    }
  };

  const handleGenerate = async (promptOverride?: string) => {
    const promptToUse = promptOverride || mainPrompt;
    if (!promptToUse.trim()) {
      addToast('Describe tu aplicación o envía tu código para XAIbot', 'info');
      return;
    }

    setIsGenerating(true);
    let finalPrompt = promptToUse;
    if (attachedFile) {
      finalPrompt += `\n\n[Contexto del archivo adjunto "${attachedFile.name}":\n${attachedFile.content}\n]`;
    }

    const newProjId = Date.now().toString();
    const titlePrompt = promptToUse.length > 32 ? promptToUse.substring(0, 32) + '...' : promptToUse;

    const newProject: Project = {
      id: newProjId,
      title: titlePrompt,
      prompt: finalPrompt,
      code:
        studioMode === 'build'
          ? '<!-- XAIbot está compilando tu aplicación... -->'
          : '',
      model: selectedModel,
      mode: studioMode,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      chats: [
        { role: 'user', content: finalPrompt, timestamp: new Date().toLocaleTimeString() },
      ],
    };

    setProjects((prev) => [newProject, ...prev]);
    setActiveProjectId(newProjId);
    setCurrentView('workspace');
    setWorkspaceTab('chat');
    setMainPrompt('');
    setAttachedFile(null);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: finalPrompt,
          mode: studioMode,
          model: selectedModel,
          temperature,
          maxOutputTokens: maxTokens,
          systemInstruction,
        }),
      });

      const data = await res.json();
      if (data.success) {
        const textResponse = data.response;
        const explanation = data.explanation || 'Listo, he procesado tu solicitud.';

        setProjects((prev) =>
          prev.map((p) => {
            if (p.id === newProjId) {
              return {
                ...p,
                code: textResponse || p.code,
                chats: [
                  ...p.chats,
                  { role: 'model', content: explanation, timestamp: new Date().toLocaleTimeString() },
                ],
                updatedAt: new Date().toISOString(),
              };
            }
            return p;
          })
        );
        addToast('XAIbot respondió con éxito');
        if (studioMode === 'build' && textResponse) {
          setWorkspaceTab('preview');
        }
      } else {
        throw new Error(data.error || 'Error de generación');
      }
    } catch (err: any) {
      addToast(err.message || 'Error al conectar con el servidor', 'error');
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id === newProjId) {
            return {
              ...p,
              code: '<div class="p-8 text-rose-400">Error al generar la aplicación. Intenta de nuevo.</div>',
              chats: [
                ...p.chats,
                {
                  role: 'model',
                  content: 'Error en la generación: ' + err.message,
                  timestamp: new Date().toLocaleTimeString(),
                },
              ],
            };
          }
          return p;
        })
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFollowup = async () => {
    if (!followupPrompt.trim() || !activeProject) return;
    const promptText = followupPrompt;
    setFollowupPrompt('');
    setIsGenerating(true);

    const updatedChats = [
      ...activeProject.chats,
      { role: 'user' as const, content: promptText, timestamp: new Date().toLocaleTimeString() },
    ];

    setProjects((prev) => prev.map((p) => (p.id === activeProject.id ? { ...p, chats: updatedChats } : p)));

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          currentCode: activeProject.code,
          mode: activeProject.mode || 'build',
          model: activeProject.model,
          history: activeProject.chats,
          temperature,
          maxOutputTokens: maxTokens,
          systemInstruction,
        }),
      });

      const data = await res.json();
      if (data.success) {
        const textResponse = data.response;
        const explanation = data.explanation || 'Aplicación actualizada por XAIbot.';

        setProjects((prev) =>
          prev.map((p) => {
            if (p.id === activeProject.id) {
              return {
                ...p,
                code: textResponse || p.code,
                chats: [
                  ...updatedChats,
                  { role: 'model', content: explanation, timestamp: new Date().toLocaleTimeString() },
                ],
                updatedAt: new Date().toISOString(),
              };
            }
            return p;
          })
        );
        addToast('XAIbot actualizó el proyecto');
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      addToast('Error al actualizar: ' + err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const deleteProject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (activeProjectId === id) setActiveProjectId(null);
    addToast('Proyecto eliminado');
  };

  const renameProject = (id: string) => {
    const p = projects.find((x) => x.id === id);
    if (!p) return;
    const newTitle = window.prompt('Nuevo nombre para el proyecto:', p.title);
    if (newTitle && newTitle.trim()) {
      setProjects((prev) => prev.map((x) => (x.id === id ? { ...x, title: newTitle.trim() } : x)));
      addToast('Proyecto renombrado');
    }
  };

  const downloadCode = () => {
    if (!activeProject) return;
    const blob = new Blob([activeProject.code], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.html`;
    a.click();
    addToast('Código descargado como HTML');
  };

  const copyCode = () => {
    if (!activeProject) return;
    navigator.clipboard.writeText(activeProject.code);
    addToast('Código copiado al portapapeles');
  };

  const openInNewTab = () => {
    if (!activeProject) return;
    const blob = new Blob([activeProject.code], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const saveToGallery = () => {
    if (!activeProject) return;
    setProjects((prev) => prev.map((p) => (p.id === activeProject.id ? { ...p, isTemplate: true } : p)));
    addToast('Guardado en la Galería como plantilla');
  };

  return (
    <div className="relative h-screen flex flex-col overflow-hidden text-emerald-50 selection:bg-[#00ff41]/30 selection:text-white">
      {/* Matrix Neon Green Public Server & DBZ Dragon Balls Background */}
      <MatrixServerBackground />

      {/* Toast Notification Container */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl border text-xs shadow-2xl backdrop-blur-md transition ${
              t.type === 'error'
                ? 'bg-rose-950/90 border-rose-500/60 text-rose-100'
                : t.type === 'info'
                ? 'bg-[#041409]/90 border-[#00ff41]/50 text-[#a7f3d0]'
                : 'bg-[#041a0a]/90 border-[#00ff41]/70 text-[#00ff41]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>

      {/* Top Header (3-Zone Contract) */}
      <header className="relative z-30 h-14 px-4 sm:px-6 flex items-center justify-between gap-6 shrink-0 bg-[#030a05]/88 backdrop-blur-md border-b border-[#00ff41]/25">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 rounded-xl hover:bg-[#00ff41]/15 text-[#00ff41] transition shrink-0 lg:hidden"
            title="Mostrar/Ocultar barra lateral"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            onClick={() => setCurrentView('playground')}
            className="font-display font-bold text-base sm:text-lg tracking-tight text-[#00ff41] matrix-glow-text whitespace-nowrap shrink-0 cursor-pointer"
          >
            Xtudio asistem AIbot
          </button>
          {activeProject && (
            <button
              onClick={() => renameProject(activeProject.id)}
              className="hidden md:inline-flex items-center gap-1.5 text-xs text-emerald-200/80 hover:text-[#00ff41] truncate max-w-[220px] transition whitespace-nowrap"
              title="Clic para renombrar proyecto"
            >
              <span aria-hidden="true">/</span>
              <span className="truncate">{activeProject.title}</span>
            </button>
          )}
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-emerald-100/75">
          <button
            onClick={() => setCurrentView('playground')}
            className={`whitespace-nowrap shrink-0 hover:text-[#00ff41] transition ${
              currentView === 'playground' ? 'text-[#00ff41] underline underline-offset-4' : ''
            }`}
          >
            Playground
          </button>
          <button
            onClick={() => setCurrentView('myapps')}
            className={`whitespace-nowrap shrink-0 hover:text-[#00ff41] transition ${
              currentView === 'myapps' ? 'text-[#00ff41] underline underline-offset-4' : ''
            }`}
          >
            Mis apps
          </button>
          <button
            onClick={() => setCurrentView('gallery')}
            className={`whitespace-nowrap shrink-0 hover:text-[#00ff41] transition ${
              currentView === 'gallery' ? 'text-[#00ff41] underline underline-offset-4' : ''
            }`}
          >
            Galería
          </button>
          <button
            onClick={() => setIsMotorDrawerOpen(true)}
            className="whitespace-nowrap shrink-0 hover:text-[#00ff41] transition"
          >
            Motor XAIbot
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              setActiveProjectId(null);
              setCurrentView('playground');
            }}
            className="px-4 py-2 bg-[#00ff41] hover:bg-[#39ff14] text-[#020803] text-xs rounded-xl font-bold transition shadow-[0_0_16px_rgba(0,255,65,0.35)] whitespace-nowrap shrink-0"
          >
            + Nueva app
          </button>
        </div>
      </header>

      <div className="relative z-10 flex-1 flex overflow-hidden">
        {isSidebarOpen && (
          <div
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs z-40 lg:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 w-72 bg-[#030a05]/92 backdrop-blur-md border-r border-[#00ff41]/25 z-50 transform ${
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          } transition-transform duration-200 flex flex-col justify-between p-4 shrink-0`}
        >
          <div className="flex flex-col h-full overflow-y-auto space-y-5 pr-1">
            <div className="flex lg:hidden items-center justify-between px-1 pb-3 border-b border-[#00ff41]/20">
              <span className="font-bold text-[#00ff41] text-sm font-display">Xtudio asistem AIbot</span>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#00ff41]/15 text-emerald-200 hover:text-[#00ff41]"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1">
              <p className="px-2.5 text-[11px] font-semibold text-emerald-300/60 mb-1.5">Explorar</p>
              <button
                onClick={() => {
                  setCurrentView('playground');
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                  currentView === 'playground'
                    ? 'bg-[#00ff41]/15 text-[#00ff41] border border-[#00ff41]/40'
                    : 'text-emerald-100/80 hover:bg-[#00ff41]/10 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-[#00ff41]" /> Playground
                </span>
              </button>
              <button
                onClick={() => {
                  setCurrentView('history');
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                  currentView === 'history'
                    ? 'bg-[#00ff41]/15 text-[#00ff41] border border-[#00ff41]/40'
                    : 'text-emerald-100/80 hover:bg-[#00ff41]/10 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#00ff41]" /> Historial
                </span>
                <span className="text-[11px] text-emerald-300/70 font-mono">{projects.length}</span>
              </button>
            </div>

            <div className="space-y-1">
              <p className="px-2.5 text-[11px] font-semibold text-emerald-300/60 mb-1.5">Construir</p>
              <button
                onClick={() => {
                  setActiveProjectId(null);
                  setCurrentView('playground');
                  setIsSidebarOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-emerald-100/80 hover:bg-[#00ff41]/10 border border-transparent transition"
              >
                <span className="flex items-center gap-2.5">
                  <Plus className="w-4 h-4 text-[#00ff41]" /> Nueva app
                </span>
              </button>
              <button
                onClick={() => {
                  setCurrentView('myapps');
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                  currentView === 'myapps'
                    ? 'bg-[#00ff41]/15 text-[#00ff41] border border-[#00ff41]/40'
                    : 'text-emerald-100/80 hover:bg-[#00ff41]/10 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <FolderArchive className="w-4 h-4 text-[#00ff41]" /> Mis apps
                </span>
                <span className="text-[11px] text-emerald-300/70 font-mono">
                  {projects.filter((p) => !p.isTemplate).length}
                </span>
              </button>
              <button
                onClick={() => {
                  setCurrentView('gallery');
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                  currentView === 'gallery'
                    ? 'bg-[#00ff41]/15 text-[#00ff41] border border-[#00ff41]/40'
                    : 'text-emerald-100/80 hover:bg-[#00ff41]/10 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <ImageIcon className="w-4 h-4 text-[#00ff41]" /> Galería
                </span>
                <span className="text-[11px] text-emerald-300/70 font-mono">
                  {projects.filter((p) => p.isTemplate).length}
                </span>
              </button>
            </div>

            <div className="space-y-1">
              <p className="px-2.5 text-[11px] font-semibold text-emerald-300/60 mb-1.5">Administrar</p>
              <button
                onClick={() => {
                  setCurrentView('usage');
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                  currentView === 'usage'
                    ? 'bg-[#00ff41]/15 text-[#00ff41] border border-[#00ff41]/40'
                    : 'text-emerald-100/80 hover:bg-[#00ff41]/10 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <BarChart3 className="w-4 h-4 text-[#00ff41]" /> Panel de uso
                </span>
              </button>
            </div>

            <div className="pt-3 border-t border-[#00ff41]/20 flex-1 flex flex-col min-h-[120px]">
              <div className="flex items-center justify-between px-2 mb-2">
                <p className="text-[11px] font-semibold text-emerald-300/60">Recientes</p>
                <button
                  onClick={() => {
                    setCurrentView('history');
                    setIsSidebarOpen(false);
                  }}
                  className="text-[11px] text-[#00ff41] hover:underline"
                >
                  Ver todo
                </button>
              </div>
              <div className="space-y-1 overflow-y-auto flex-1">
                {projects.slice(0, 5).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setActiveProjectId(p.id);
                      setCurrentView('workspace');
                      setIsSidebarOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-emerald-100/80 hover:bg-[#00ff41]/10 hover:text-[#00ff41] truncate transition flex items-center justify-between group"
                  >
                    <span className="truncate">{p.title}</span>
                    <span className="text-[10px] text-[#00ff41] opacity-0 group-hover:opacity-100">Abrir</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-3 mt-2 border-t border-[#00ff41]/20 space-y-2.5 shrink-0">
            <button
              onClick={() => setIsMotorDrawerOpen(true)}
              className="w-full text-left px-3 py-2.5 rounded-xl bg-[#06180a]/85 hover:bg-[#0a2610] border border-[#00ff41]/25 transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#00ff41]">XAIbot Engine</span>
                <Cpu className="w-3.5 h-3.5 text-[#00ff41]" />
              </div>
              <p className="text-[11px] text-emerald-200/70 mt-1 leading-snug">
                Asistente inteligente de Xtudio asistem AIbot
              </p>
            </button>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-[#00ff41]/10 transition text-left"
            >
              <XAIBotAvatar variant="mini" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-emerald-100 truncate">XAIbot Studio</div>
                <div className="text-[10px] text-emerald-300/60">Xtudio asistem AIbot</div>
              </div>
              <Settings className="w-4 h-4 text-[#00ff41]/80" />
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col overflow-hidden relative min-w-0">
          {/* VIEW 1: Playground / Home */}
          {currentView === 'playground' && (
            <section className="w-full h-full overflow-y-auto flex items-center justify-center p-4 md:p-8">
              <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 items-center my-auto">
                <div className="flex flex-col items-center lg:items-start text-center lg:text-left space-y-5">
                  {/* Studio Mode Switcher */}
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#041207]/90 border border-[#00ff41]/30 text-xs">
                    <button
                      onClick={() => setStudioMode('build')}
                      className={`px-3.5 py-1.5 rounded-lg font-semibold transition whitespace-nowrap ${
                        studioMode === 'build'
                          ? 'bg-[#00ff41] text-[#020803]'
                          : 'text-emerald-200/75 hover:text-[#00ff41]'
                      }`}
                    >
                      Construir App Web
                    </button>
                    <button
                      onClick={() => setStudioMode('chat')}
                      className={`px-3.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${
                        studioMode === 'chat'
                          ? 'bg-[#00ff41] text-[#020803] font-semibold'
                          : 'text-emerald-200/75 hover:text-[#00ff41]'
                      }`}
                    >
                      Consultar Código a XAIbot
                    </button>
                  </div>

                  <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-tight font-display">
                    Construye con{' '}
                    <span className="text-[#00ff41] matrix-glow-text">XAIbot</span>
                    <br />
                    en tiempo real
                  </h1>
                  <p className="text-sm text-emerald-100/80 max-w-xl">
                    Bienvenido a Xtudio asistem AIbot. Envíale código o describe la aplicación que deseas crear y XAIbot contestará al instante.
                  </p>

                  <div className="w-full matrix-panel rounded-2xl p-4 flex flex-col gap-3">
                    <textarea
                      rows={4}
                      value={mainPrompt}
                      onChange={(e) => setMainPrompt(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleGenerate();
                      }}
                      placeholder={
                        studioMode === 'build'
                          ? 'Describe la aplicación web, dashboard o herramienta que deseas crear... (Ctrl+Enter para enviar)'
                          : 'Pega aquí tu código o hazle una pregunta técnica a XAIbot...'
                      }
                      className="w-full bg-transparent text-emerald-50 placeholder-emerald-300/45 text-sm focus:outline-none resize-none leading-relaxed"
                    />

                    {attachedFile && (
                      <div className="flex items-center justify-between bg-[#06180a] border border-[#00ff41]/30 rounded-xl px-3 py-1.5 text-xs text-emerald-100">
                        <span className="truncate font-mono text-[#00ff41]">{attachedFile.name}</span>
                        <button
                          onClick={() => setAttachedFile(null)}
                          className="text-emerald-300 hover:text-rose-400 ml-2"
                        >
                          ✕
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#00ff41]/20">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#071a0b] hover:bg-[#0c2912] border border-[#00ff41]/25 text-xs text-emerald-100 cursor-pointer transition whitespace-nowrap">
                          <span>Adjuntar archivo</span>
                          <input type="file" onChange={handleFileUpload} className="hidden" />
                        </label>
                        <button
                          onClick={() => enhancePromptText('main')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#071a0b] hover:bg-[#0c2912] border border-[#00ff41]/25 text-xs text-[#00ff41] transition whitespace-nowrap"
                          title="Mejorar prompt con XAIbot"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Mejorar</span>
                        </button>
                        <select
                          value={selectedModel}
                          onChange={(e) => setSelectedModel(e.target.value)}
                          className="bg-[#071a0b] text-xs text-emerald-100 border border-[#00ff41]/25 rounded-xl px-3 py-1.5 focus:outline-none focus:border-[#00ff41] font-medium"
                        >
                          <option value="hydrogen">XAIbot Flash (Rápido)</option>
                          <option value="gemini-3.8-flash">XAIbot 3.8 Flash</option>
                          <option value="gemini-2.5-pro">XAIbot Pro (Avanzado)</option>
                        </select>
                      </div>
                      <button
                        onClick={() => handleGenerate()}
                        disabled={isGenerating}
                        className="px-5 py-2 bg-[#00ff41] hover:bg-[#39ff14] disabled:opacity-50 text-[#020803] rounded-xl font-bold text-xs transition shadow-[0_0_18px_rgba(0,255,65,0.35)] flex items-center gap-2 whitespace-nowrap"
                      >
                        <span>{isGenerating ? 'XAIbot trabajando...' : studioMode === 'build' ? 'Generar App' : 'Enviar a XAIbot'}</span>
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Prompts */}
                  <div className="flex flex-wrap justify-center lg:justify-start gap-2 w-full pt-1">
                    {TEMPLATES.map((tmpl) => (
                      <button
                        key={tmpl.id}
                        onClick={() => handleGenerate(tmpl.prompt)}
                        className="px-3.5 py-2 rounded-xl bg-[#041207]/90 hover:bg-[#08220d] border border-[#00ff41]/25 hover:border-[#00ff41]/60 text-xs text-emerald-100 transition whitespace-nowrap"
                      >
                        {tmpl.title}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live XAIbot Video Avatar Dock */}
                <div className="w-full max-w-[300px] mx-auto lg:mx-0">
                  <XAIBotAvatar isGenerating={isGenerating} lastReplyText={lastModelReply} />
                </div>
              </div>
            </section>
          )}

          {/* VIEW 2: Workspace View */}
          {currentView === 'workspace' && activeProject && (
            <section className="w-full h-full flex flex-col p-3 md:p-5 gap-3 overflow-hidden max-w-7xl mx-auto">
              {/* Workspace Top Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#00ff41]/25 pb-2.5 shrink-0">
                <div className="flex items-center gap-1 bg-[#041207]/90 p-1 rounded-xl border border-[#00ff41]/25 text-xs">
                  <button
                    onClick={() => setWorkspaceTab('chat')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition whitespace-nowrap ${
                      workspaceTab === 'chat' ? 'bg-[#00ff41] text-[#020803]' : 'text-emerald-200/75 hover:text-[#00ff41]'
                    }`}
                  >
                    Chat con XAIbot
                  </button>
                  <button
                    onClick={() => setWorkspaceTab('preview')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition whitespace-nowrap ${
                      workspaceTab === 'preview' ? 'bg-[#00ff41] text-[#020803]' : 'text-emerald-200/75 hover:text-[#00ff41]'
                    }`}
                  >
                    Vista Previa
                  </button>
                  <button
                    onClick={() => setWorkspaceTab('code')}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition whitespace-nowrap ${
                      workspaceTab === 'code' ? 'bg-[#00ff41] text-[#020803]' : 'text-emerald-200/75 hover:text-[#00ff41]'
                    }`}
                  >
                    Código
                  </button>
                </div>

                {workspaceTab === 'preview' && (
                  <div className="flex items-center gap-1 bg-[#041207]/90 p-1 rounded-xl border border-[#00ff41]/25 text-xs">
                    <button
                      onClick={() => setPreviewSize('desktop')}
                      className={`px-2.5 py-1 rounded-lg ${
                        previewSize === 'desktop' ? 'bg-[#00ff41]/20 text-[#00ff41]' : 'text-emerald-200/70 hover:text-[#00ff41]'
                      }`}
                    >
                      Escritorio
                    </button>
                    <button
                      onClick={() => setPreviewSize('tablet')}
                      className={`px-2.5 py-1 rounded-lg ${
                        previewSize === 'tablet' ? 'bg-[#00ff41]/20 text-[#00ff41]' : 'text-emerald-200/70 hover:text-[#00ff41]'
                      }`}
                    >
                      Tablet
                    </button>
                    <button
                      onClick={() => setPreviewSize('mobile')}
                      className={`px-2.5 py-1 rounded-lg ${
                        previewSize === 'mobile' ? 'bg-[#00ff41]/20 text-[#00ff41]' : 'text-emerald-200/70 hover:text-[#00ff41]'
                      }`}
                    >
                      Móvil
                    </button>
                    <div className="w-px h-4 bg-[#00ff41]/25 mx-0.5" />
                    <button
                      onClick={() => setIframeKey((k) => k + 1)}
                      className="px-2 py-1 rounded-lg text-emerald-100 hover:bg-[#00ff41]/15"
                      title="Recargar vista previa"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={openInNewTab}
                      className="px-2 py-1 rounded-lg text-emerald-100 hover:bg-[#00ff41]/15"
                      title="Abrir en pestaña nueva"
                    >
                      Abrir
                    </button>
                    <button
                      onClick={saveToGallery}
                      className="px-2 py-1 rounded-lg text-[#00ff41] hover:bg-[#00ff41]/15"
                      title="Guardar en Galería"
                    >
                      Guardar plantilla
                    </button>
                  </div>
                )}

                {workspaceTab === 'code' && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={copyCode}
                      className="px-3 py-1.5 rounded-xl bg-[#071a0b] hover:bg-[#0c2912] border border-[#00ff41]/30 text-xs flex items-center gap-1.5 text-emerald-100"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#00ff41]" /> Copiar código
                    </button>
                    <button
                      onClick={downloadCode}
                      className="px-3 py-1.5 rounded-xl bg-[#00ff41] hover:bg-[#39ff14] text-[#020803] text-xs font-bold flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Descargar HTML
                    </button>
                  </div>
                )}

                <span className="hidden xl:inline text-xs text-emerald-200/70 font-mono">
                  {activeProject.code.split('\n').length} líneas · {activeProject.code.length} bytes
                </span>
              </div>

              {/* Tab 1: Chat and Prompt with XAIbot Avatar Dock */}
              {workspaceTab === 'chat' && (
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 overflow-hidden">
                  <div className="flex flex-col overflow-hidden gap-3">
                    <div className="flex-1 overflow-y-auto space-y-4 p-4 rounded-2xl matrix-panel">
                      {activeProject.chats.map((c, i) => (
                        <div
                          key={i}
                          className={`flex gap-3 max-w-3xl ${
                            c.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                          }`}
                        >
                          {c.role === 'model' && <XAIBotAvatar variant="mini" />}
                          <div className={`flex flex-col gap-1 ${c.role === 'user' ? 'items-end' : 'items-start'}`}>
                            <div className="flex items-center gap-2 text-[11px] text-emerald-300/70 px-1">
                              <span className="font-semibold text-[#00ff41]">
                                {c.role === 'user' ? 'Tú' : 'XAIbot'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{c.timestamp}</span>
                            </div>
                            <div
                              className={`p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                                c.role === 'user'
                                  ? 'bg-[#00ff41] text-[#020803] font-medium rounded-br-xs'
                                  : 'bg-[#06180a]/90 border border-[#00ff41]/25 text-emerald-50 rounded-bl-xs'
                              }`}
                            >
                              <div className="whitespace-pre-wrap">{c.content}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                      {isGenerating && (
                        <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#06180a]/90 border border-[#00ff41]/30 text-xs text-[#00ff41] w-fit">
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>XAIbot está analizando tu código y preparando la respuesta...</span>
                        </div>
                      )}
                    </div>

                    {/* Followup input */}
                    <div className="matrix-panel rounded-2xl p-3 flex gap-2 items-center">
                      <input
                        type="text"
                        value={followupPrompt}
                        onChange={(e) => setFollowupPrompt(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleFollowup();
                        }}
                        placeholder="Envía código, pide cambios o mejoras a XAIbot..."
                        className="flex-1 bg-transparent text-xs sm:text-sm text-emerald-50 placeholder-emerald-300/45 focus:outline-none px-2"
                      />
                      <button
                        onClick={() => enhancePromptText('followup')}
                        className="p-2 rounded-xl bg-[#071a0b] hover:bg-[#0c2912] border border-[#00ff41]/25 text-[#00ff41]"
                        title="Mejorar mensaje"
                      >
                        <Sparkles className="w-4 h-4" />
                      </button>
                      <button
                        onClick={handleFollowup}
                        disabled={isGenerating}
                        className="px-4 py-2 bg-[#00ff41] hover:bg-[#39ff14] disabled:opacity-50 text-[#020803] rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <span>Enviar</span>
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Persistent XAIbot Video Avatar Sidebar inside Workspace */}
                  <div className="hidden lg:flex flex-col gap-3">
                    <XAIBotAvatar isGenerating={isGenerating} lastReplyText={lastModelReply} />
                  </div>
                </div>
              )}

              {/* Tab 2: Preview */}
              {workspaceTab === 'preview' && (
                <div className="flex-1 flex items-center justify-center matrix-panel rounded-2xl overflow-hidden relative p-4">
                  <div
                    className={`h-full bg-black rounded-xl border border-[#00ff41]/35 overflow-hidden shadow-2xl transition-all duration-300 ${
                      previewSize === 'mobile' ? 'w-[375px]' : previewSize === 'tablet' ? 'w-[768px]' : 'w-full'
                    }`}
                  >
                    <iframe
                      key={iframeKey}
                      srcDoc={activeProject.code}
                      title={activeProject.title}
                      className="w-full h-full border-none bg-white"
                    />
                  </div>
                </div>
              )}

              {/* Tab 3: Code */}
              {workspaceTab === 'code' && (
                <div className="flex-1 matrix-panel rounded-2xl overflow-hidden flex flex-col">
                  <div className="bg-[#041207] px-4 py-2.5 border-b border-[#00ff41]/25 flex items-center justify-between text-xs text-emerald-200/80 font-mono">
                    <span>index.html</span>
                    <span>HTML5 · Tailwind · JavaScript</span>
                  </div>
                  <pre className="flex-1 p-4 overflow-auto text-xs font-mono text-[#00ff41] leading-relaxed bg-[#020703]/95">
                    <code>{activeProject.code}</code>
                  </pre>
                </div>
              )}
            </section>
          )}

          {/* VIEW 3: History */}
          {currentView === 'history' && (
            <section className="w-full h-full overflow-y-auto p-6 max-w-5xl mx-auto space-y-6">
              <div className="flex items-center justify-between border-b border-[#00ff41]/25 pb-4">
                <div>
                  <h1 className="text-xl font-bold text-[#00ff41] font-display">Historial de Aplicaciones</h1>
                  <p className="text-xs text-emerald-100/70">Proyectos procesados por XAIbot en Xtudio asistem AIbot.</p>
                </div>
                <span className="text-xs text-emerald-200/80 font-mono">{projects.length} proyectos</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {projects.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => {
                      setActiveProjectId(p.id);
                      setCurrentView('workspace');
                    }}
                    className="matrix-panel hover:border-[#00ff41]/60 rounded-2xl p-4 flex flex-col justify-between cursor-pointer transition group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between">
                        <h3 className="font-semibold text-sm text-white group-hover:text-[#00ff41] transition">
                          {p.title}
                        </h3>
                        <button
                          onClick={(e) => deleteProject(p.id, e)}
                          className="text-emerald-300/60 hover:text-rose-400 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-emerald-100/70 line-clamp-2">{p.prompt}</p>
                    </div>
                    <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#00ff41]/15 text-[11px] text-emerald-300/70 font-mono">
                      <span>Motor: XAIbot ({p.model})</span>
                      <span>{new Date(p.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* VIEW 4: My Apps */}
          {currentView === 'myapps' && (
            <section className="w-full h-full overflow-y-auto p-6 max-w-5xl mx-auto space-y-6">
              <div className="flex items-center justify-between border-b border-[#00ff41]/25 pb-4">
                <div>
                  <h1 className="text-xl font-bold text-[#00ff41] font-display">Mis Aplicaciones</h1>
                  <p className="text-xs text-emerald-100/70">Aplicaciones creadas con XAIbot y guardadas localmente.</p>
                </div>
                <button
                  onClick={() => {
                    setActiveProjectId(null);
                    setCurrentView('playground');
                  }}
                  className="px-4 py-2 bg-[#00ff41] hover:bg-[#39ff14] text-[#020803] rounded-xl text-xs font-bold transition"
                >
                  + Crear nueva app
                </button>
              </div>
              {projects.filter((p) => !p.isTemplate).length === 0 ? (
                <div className="matrix-panel rounded-2xl p-8 text-center space-y-3">
                  <p className="text-sm text-emerald-100">Aún no has creado aplicaciones personalizadas.</p>
                  <button
                    onClick={() => setCurrentView('playground')}
                    className="px-4 py-2 bg-[#00ff41] text-[#020803] rounded-xl text-xs font-bold"
                  >
                    Ir al Playground
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {projects
                    .filter((p) => !p.isTemplate)
                    .map((p) => (
                      <div
                        key={p.id}
                        onClick={() => {
                          setActiveProjectId(p.id);
                          setCurrentView('workspace');
                        }}
                        className="matrix-panel hover:border-[#00ff41]/60 rounded-2xl p-4 flex flex-col justify-between cursor-pointer transition group"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between">
                            <h3 className="font-semibold text-sm text-white truncate group-hover:text-[#00ff41]">
                              {p.title}
                            </h3>
                            <button
                              onClick={(e) => deleteProject(p.id, e)}
                              className="text-emerald-300/60 hover:text-rose-400 p-1"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-emerald-100/70 line-clamp-2">{p.prompt}</p>
                        </div>
                        <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#00ff41]/15 text-[11px] text-emerald-300/70 font-mono">
                          <span className="text-[#00ff41] font-semibold">Activa</span>
                          <span>{new Date(p.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </section>
          )}

          {/* VIEW 5: Gallery */}
          {currentView === 'gallery' && (
            <section className="w-full h-full overflow-y-auto p-6 max-w-5xl mx-auto space-y-6">
              <div className="flex items-center justify-between border-b border-[#00ff41]/25 pb-4">
                <div>
                  <h1 className="text-xl font-bold text-[#00ff41] font-display">Galería de Plantillas</h1>
                  <p className="text-xs text-emerald-100/70">
                    Plantillas listas en Xtudio asistem AIbot para abrir, probar y personalizar con XAIbot.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {projects
                  .filter((p) => p.isTemplate)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="matrix-panel rounded-2xl p-5 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-2">
                        <p className="text-[11px] font-medium text-[#00ff41]">Plantilla XAIbot</p>
                        <h3 className="font-bold text-base text-white">{p.title}</h3>
                        <p className="text-xs text-emerald-100/70 leading-relaxed">{p.prompt}</p>
                      </div>
                      <button
                        onClick={() => {
                          setActiveProjectId(p.id);
                          setCurrentView('workspace');
                          setWorkspaceTab('preview');
                        }}
                        className="w-full py-2.5 bg-[#00ff41] hover:bg-[#39ff14] text-[#020803] rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
                      >
                        <Play className="w-3.5 h-3.5" /> Abrir Plantilla
                      </button>
                    </div>
                  ))}
              </div>
            </section>
          )}

          {/* VIEW 6: Usage Dashboard */}
          {currentView === 'usage' && (
            <section className="w-full h-full overflow-y-auto p-6 max-w-4xl mx-auto space-y-6">
              <div className="border-b border-[#00ff41]/25 pb-4">
                <h1 className="text-xl font-bold text-[#00ff41] font-display">Panel de Uso — Xtudio asistem AIbot</h1>
                <p className="text-xs text-emerald-100/70">Métricas locales de generación y rendimiento de XAIbot.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="matrix-panel rounded-2xl p-5 space-y-1">
                  <p className="text-xs text-emerald-200/70">Aplicaciones Generadas</p>
                  <h3 className="text-2xl font-bold text-[#00ff41] font-mono">{projects.length}</h3>
                </div>
                <div className="matrix-panel rounded-2xl p-5 space-y-1">
                  <p className="text-xs text-emerald-200/70">Caracteres Procesados</p>
                  <h3 className="text-2xl font-bold text-[#00ff41] font-mono">
                    {projects.reduce((acc, p) => acc + p.code.length, 0).toLocaleString()}
                  </h3>
                </div>
                <div className="matrix-panel rounded-2xl p-5 space-y-1">
                  <p className="text-xs text-emerald-200/70">Estado de XAIbot</p>
                  <h3 className="text-2xl font-bold text-[#00ff41] font-mono">Operativa</h3>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="matrix-panel rounded-2xl p-6 w-full max-w-md space-y-5">
            <div className="flex items-center justify-between border-b border-[#00ff41]/25 pb-3">
              <h3 className="font-bold text-base text-[#00ff41] font-display">Configuración — Xtudio asistem AIbot</h3>
              <button onClick={() => setIsSettingsOpen(false)} className="text-emerald-200 hover:text-white">
                ✕
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-emerald-200/80 block mb-1">Plataforma</label>
                <div className="p-3 bg-[#06180a] border border-[#00ff41]/25 rounded-xl text-xs text-white font-semibold">
                  Xtudio asistem AIbot
                </div>
              </div>
              <div>
                <label className="text-xs text-emerald-200/80 block mb-1">Inteligencia Artificial</label>
                <div className="p-3 bg-[#06180a] border border-[#00ff41]/25 rounded-xl text-xs text-[#00ff41] font-mono">
                  XAIbot · Conectada en servidor
                </div>
              </div>
            </div>
            <section className="space-y-3 border-t border-[#00ff41]/25 pt-4">
              <div>
                <h4 className="text-sm font-bold text-white">Conexión OAuth</h4>
                <p className="mt-1 text-[11px] text-emerald-200/70">
                  Callback de este entorno:{' '}
                  <code className="break-all text-[#00ff41]">{window.location.origin}/auth/callback</code>
                </p>
              </div>
              {oauthSession.authenticated && oauthSession.user ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#00ff41]/25 bg-[#06180a] p-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">
                      Conectado con {oauthSession.user.provider === 'google' ? 'Google' : 'GitHub'}
                    </p>
                    <p className="truncate text-[11px] text-emerald-200/70">
                      {oauthSession.user.name}
                      {oauthSession.user.email ? ` · ${oauthSession.user.email}` : ''}
                    </p>
                  </div>
                  <button
                    onClick={logoutOAuth}
                    disabled={isLoggingOut}
                    className="flex shrink-0 items-center gap-1 rounded-lg border border-emerald-300/20 px-2.5 py-2 text-[11px] text-emerald-100 hover:border-[#00ff41]/50 disabled:opacity-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    {isLoggingOut ? 'Cerrando...' : 'Desconectar'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href="/auth/google"
                    className="flex items-center justify-center rounded-xl border border-[#00ff41]/30 bg-[#06180a] px-3 py-2.5 text-xs font-semibold text-white hover:border-[#00ff41] hover:text-[#00ff41]"
                  >
                    Conectar Google
                  </a>
                  <a
                    href="/auth/github"
                    className="flex items-center justify-center gap-2 rounded-xl border border-[#00ff41]/30 bg-[#06180a] px-3 py-2.5 text-xs font-semibold text-white hover:border-[#00ff41] hover:text-[#00ff41]"
                  >
                    <Github className="h-4 w-4" />
                    Conectar GitHub
                  </a>
                </div>
              )}
              <p className="text-[11px] leading-relaxed text-emerald-200/60">
                Configura GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GITHUB_CLIENT_ID,
                GITHUB_CLIENT_SECRET y OAUTH_SESSION_SECRET en Secretos. Las credenciales y los
                tokens no se muestran en el navegador; en esta versión, los tokens no se conservan.
              </p>
            </section>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="px-5 py-2 bg-[#00ff41] hover:bg-[#39ff14] text-[#020803] rounded-xl text-xs font-bold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Motor Drawer */}
      {isMotorDrawerOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="matrix-panel rounded-2xl p-6 w-full max-w-lg space-y-5">
            <div className="flex items-center justify-between border-b border-[#00ff41]/25 pb-3">
              <h3 className="font-bold text-base text-[#00ff41] font-display">Parámetros del Motor XAIbot</h3>
              <button onClick={() => setIsMotorDrawerOpen(false)} className="text-emerald-200 hover:text-white">
                ✕
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-emerald-200/80 block mb-1.5">Temperatura ({temperature})</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full accent-[#00ff41]"
                />
                <div className="flex justify-between text-[10px] text-emerald-300/60 mt-1">
                  <span>Preciso (0.0)</span>
                  <span>Creativo (1.0)</span>
                </div>
              </div>
              <div>
                <label className="text-xs text-emerald-200/80 block mb-1.5">Tokens Máximos de Salida</label>
                <select
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                  className="w-full bg-[#06180a] border border-[#00ff41]/30 rounded-xl px-4 py-2.5 text-xs text-white"
                >
                  <option value={4096}>4,096 tokens</option>
                  <option value={8192}>8,192 tokens (Recomendado)</option>
                  <option value={16384}>16,384 tokens (Apps grandes)</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-emerald-200/80 block mb-1.5">Instrucciones de XAIbot</label>
                <textarea
                  rows={3}
                  value={systemInstruction}
                  onChange={(e) => setSystemInstruction(e.target.value)}
                  className="w-full bg-[#06180a] border border-[#00ff41]/30 rounded-xl p-3 text-xs text-emerald-50 focus:outline-none focus:border-[#00ff41] resize-none font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => {
                  setIsMotorDrawerOpen(false);
                  addToast('Parámetros de XAIbot actualizados');
                }}
                className="px-5 py-2 bg-[#00ff41] hover:bg-[#39ff14] text-[#020803] rounded-xl text-xs font-bold"
              >
                Aplicar Parámetros
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
