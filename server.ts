import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { createHmac, randomBytes, timingSafeEqual, createHash } from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, Schema } from '@google/genai';
import {
  OAuthProvider,
  OAuthUser,
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthState,
  createOAuthState,
  deleteSession,
  getExpectedOrigin,
  getRedirectUri,
  getSession,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveSession,
} from './server/oauthHelpers.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.set('trust proxy', 1);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || origin === getExpectedOrigin()) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

function getProviderConfig(provider: OAuthProvider) {
  if (provider === 'google') {
    return {
      provider,
      label: 'Google',
      clientId: process.env['GOOGLE_CLIENT_ID'] || '',
      clientSecret: process.env['GOOGLE_CLIENT_SECRET'] || '',
      authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      scope: 'openid email profile',
      envHint: 'GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET',
    };
  }
  return {
    provider,
    label: 'GitHub',
    clientId: process.env['GITHUB_CLIENT_ID'] || '',
    clientSecret: process.env['GITHUB_CLIENT_SECRET'] || '',
    authorizeUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scope: 'read:user user:email',
    envHint: 'GITHUB_CLIENT_ID y GITHUB_CLIENT_SECRET',
  };
}

async function fetchProviderUser(provider: OAuthProvider, accessToken: string): Promise<OAuthUser | undefined> {
  try {
    if (provider === 'google') {
      const resp = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!resp.ok) return undefined;
      const data = (await resp.json()) as { name?: string; email?: string; picture?: string };
      return {
        name: data.name || data.email || 'Usuario de Google',
        email: data.email,
        avatar: data.picture,
      };
    }

    const resp = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
        'User-Agent': 'Xtudio-asistem-AIbot',
      },
    });
    if (!resp.ok) return undefined;
    const data = (await resp.json()) as { login?: string; name?: string; email?: string; avatar_url?: string };
    return {
      name: data.name || data.login || 'Usuario de GitHub',
      email: data.email,
      avatar: data.avatar_url,
    };
  } catch {
    return undefined;
  }
}

const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({ apiKey: apiKey });

type OAuthProvider = 'google' | 'github';

interface OAuthUser {
  provider: OAuthProvider;
  id: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
}

interface OAuthState {
  provider: OAuthProvider;
  state: string;
  verifier: string;
  issuedAt: number;
}

const isOAuthProvider = (value: string): value is OAuthProvider =>
  value === 'google' || value === 'github';

function getAppOrigin(): string {
  const configuredUrl =
    process.env.APP_URL ||
    (process.env.NODE_ENV === 'production' ? '' : `http://localhost:${process.env.PORT || 3000}`);
  if (!configuredUrl) {
    throw new Error('APP_URL debe configurarse antes de habilitar OAuth.');
  }

  const url = new URL(configuredUrl);
  if (
    (url.protocol !== 'https:' && url.hostname !== 'localhost') ||
    (url.pathname !== '/' && url.pathname !== '') ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  ) {
    throw new Error('APP_URL debe ser el origen HTTPS de esta aplicación.');
  }

  return url.origin;
}

function getOAuthCredentials(provider: OAuthProvider) {
  const credentials =
    provider === 'google'
      ? {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        }
      : {
          clientId: process.env.GITHUB_CLIENT_ID,
          clientSecret: process.env.GITHUB_CLIENT_SECRET,
        };

  const { clientId, clientSecret } = credentials;
  if (typeof clientId !== 'string' || typeof clientSecret !== 'string') {
    throw new Error(`Faltan las credenciales de OAuth para ${provider}.`);
  }
  return { clientId, clientSecret };
}

function getOAuthSessionSecret(): string {
  const secret = process.env.OAUTH_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('OAUTH_SESSION_SECRET debe tener al menos 32 bytes.');
  }
  return secret;
}

function cookieValue(req: express.Request, name: string): string | undefined {
  const cookie = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  if (!cookie) return undefined;
  try {
    return decodeURIComponent(cookie.slice(name.length + 1));
  } catch {
    return undefined;
  }
}

function cookieOptions(maxAge: number): string {
  const secure = getAppOrigin().startsWith('https://');
  return `Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=${secure ? 'None; Secure' : 'Lax'}`;
}

function sessionCookieName(): string {
  return getAppOrigin().startsWith('https://') ? '__Host-xai_session' : 'xai_session';
}

function stateCookie(state: OAuthState): string {
  const encoded = Buffer.from(JSON.stringify(state)).toString('base64url');
  return `xai_oauth_state=${encodeURIComponent(encoded)}; ${cookieOptions(600)}`;
}

function clearStateCookie(): string {
  return `xai_oauth_state=; ${cookieOptions(0)}`;
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function createSessionCookie(user: OAuthUser): string {
  const payload = Buffer.from(
    JSON.stringify({ user, expiresAt: Date.now() + 8 * 60 * 60 * 1000 })
  ).toString('base64url');
  const signature = createHmac('sha256', getOAuthSessionSecret()).update(payload).digest('base64url');
  return `${sessionCookieName()}=${payload}.${signature}; ${cookieOptions(8 * 60 * 60)}`;
}

function readSessionCookie(req: express.Request): OAuthUser | null {
  const value = cookieValue(req, sessionCookieName());
  if (!value) return null;

  const separator = value.lastIndexOf('.');
  if (separator <= 0) return null;
  const payload = value.slice(0, separator);
  const signature = value.slice(separator + 1);
  const expected = createHmac('sha256', getOAuthSessionSecret()).update(payload).digest('base64url');
  if (!safeEqual(signature, expected)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (
      typeof session.expiresAt !== 'number' ||
      session.expiresAt <= Date.now() ||
      !session.user ||
      !isOAuthProvider(session.user.provider) ||
      typeof session.user.id !== 'string'
    ) {
      return null;
    }
    return session.user as OAuthUser;
  } catch {
    return null;
  }
}

async function exchangeOAuthCode(
  provider: OAuthProvider,
  code: string,
  verifier: string,
  redirectUri: string
): Promise<OAuthUser> {
  const { clientId, clientSecret } = getOAuthCredentials(provider);
  const tokenUrl =
    provider === 'google'
      ? 'https://oauth2.googleapis.com/token'
      : 'https://github.com/login/oauth/access_token';
  const tokenResponse = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
      code_verifier: verifier,
      ...(provider === 'google' ? { grant_type: 'authorization_code' } : {}),
    }),
  });
  if (!tokenResponse.ok) {
    throw new Error(`El proveedor ${provider} rechazó el intercambio OAuth.`);
  }

  const tokenData = (await tokenResponse.json()) as { access_token?: string; error?: string };
  if (!tokenData.access_token) {
    throw new Error(`El proveedor ${provider} no devolvió un token de acceso.`);
  }

  const profileResponse = await fetch(
    provider === 'google'
      ? 'https://openidconnect.googleapis.com/v1/userinfo'
      : 'https://api.github.com/user',
    {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/json',
        ...(provider === 'github' ? { 'User-Agent': 'XAI-Studio-OAuth' } : {}),
      },
    }
  );
  if (!profileResponse.ok) {
    throw new Error(`No se pudo obtener el perfil de ${provider}.`);
  }

  if (provider === 'google') {
    const profile = (await profileResponse.json()) as {
      sub?: string;
      name?: string;
      email?: string;
      picture?: string;
    };
    if (!profile.sub) throw new Error('Google no devolvió un identificador de usuario.');
    return {
      provider,
      id: profile.sub,
      name: profile.name || profile.email || 'Cuenta de Google',
      email: profile.email || null,
      avatarUrl: profile.picture || null,
    };
  }

  const profile = (await profileResponse.json()) as {
    id?: number;
    login?: string;
    name?: string | null;
    email?: string | null;
    avatar_url?: string;
  };
  if (typeof profile.id !== 'number') throw new Error('GitHub no devolvió un identificador de usuario.');

  let email = profile.email || null;
  if (!email) {
    const emailsResponse = await fetch('https://api.github.com/user/emails', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'XAI-Studio-OAuth',
      },
    });
    if (emailsResponse.ok) {
      const emails = (await emailsResponse.json()) as Array<{
        email: string;
        primary: boolean;
        verified: boolean;
      }>;
      email = emails.find((item) => item.primary && item.verified)?.email || null;
    }
  }

  return {
    provider,
    id: String(profile.id),
    name: profile.name || profile.login || 'Cuenta de GitHub',
    email,
    avatarUrl: profile.avatar_url || null,
  };
}

app.get('/auth/session', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const user = readSessionCookie(req);
    return res.json({ authenticated: Boolean(user), user });
  } catch (error) {
    console.error('Error al leer la sesión OAuth:', error);
    return res.status(503).json({ error: 'La sesión OAuth no está configurada.' });
  }
});

app.get('/auth/:provider', (req, res) => {
  const provider = String(req.params.provider);
  if (!isOAuthProvider(provider)) {
    return res.status(404).send('Proveedor OAuth no compatible.');
  }

  try {
    const { clientId } = getOAuthCredentials(provider);
    const redirectUri = `${getAppOrigin()}/auth/callback`;
    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(32).toString('base64url');
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    const url = new URL(
      provider === 'google'
        ? 'https://accounts.google.com/o/oauth2/v2/auth'
        : 'https://github.com/login/oauth/authorize'
    );
    url.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope:
        provider === 'google'
          ? 'openid email profile'
          : 'read:user user:email',
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      ...(provider === 'google' ? { access_type: 'online' } : {}),
    }).toString();

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader(
      'Set-Cookie',
      stateCookie({ provider, state, verifier, issuedAt: Date.now() })
    );
    return res.redirect(url.toString());
  } catch (error) {
    console.error(`Error al iniciar OAuth con ${provider}:`, error);
    return res.status(503).send('OAuth no está configurado en el servidor.');
  }
});

app.get('/auth/callback', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  try {
    res.setHeader('Set-Cookie', clearStateCookie());
    const encodedState = cookieValue(req, 'xai_oauth_state');
    const returnedState = typeof req.query.state === 'string' ? req.query.state : '';
    if (!encodedState || !returnedState) {
      return res.redirect(`${getAppOrigin()}/?oauth_error=invalid_state`);
    }

    const storedState = JSON.parse(Buffer.from(encodedState, 'base64url').toString('utf8')) as OAuthState;
    if (
      !isOAuthProvider(storedState.provider) ||
      !storedState.state ||
      !storedState.verifier ||
      typeof storedState.issuedAt !== 'number' ||
      storedState.issuedAt > Date.now() ||
      Date.now() - storedState.issuedAt > 10 * 60 * 1000 ||
      !safeEqual(storedState.state, returnedState)
    ) {
      return res.redirect(`${getAppOrigin()}/?oauth_error=invalid_state`);
    }
    if (typeof req.query.error === 'string') {
      return res.redirect(`${getAppOrigin()}/?oauth_error=cancelled`);
    }
    if (typeof req.query.code !== 'string') {
      return res.redirect(`${getAppOrigin()}/?oauth_error=callback_failed`);
    }

    const user = await exchangeOAuthCode(
      storedState.provider,
      req.query.code,
      storedState.verifier,
      `${getAppOrigin()}/auth/callback`
    );
    res.append('Set-Cookie', createSessionCookie(user));
    return res.redirect(`${getAppOrigin()}/?oauth=connected`);
  } catch (error) {
    console.error('Error en callback OAuth:', error);
    try {
      return res.redirect(`${getAppOrigin()}/?oauth_error=callback_failed`);
    } catch {
      return res.status(500).send('No se pudo completar OAuth.');
    }
  }
});

app.post('/auth/logout', (req, res) => {
  try {
    if (req.get('origin') !== getAppOrigin()) {
      return res.status(403).json({ error: 'Origen no autorizado.' });
    }
    res.setHeader('Set-Cookie', `${sessionCookieName()}=; ${cookieOptions(0)}`);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(204).end();
  } catch (error) {
    console.error('Error al cerrar sesión OAuth:', error);
    return res.status(503).json({ error: 'No se pudo cerrar la sesión OAuth.' });
  }
});

const appResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    explanation: {
      type: Type.STRING,
      description: 'Breve explicación en español de lo que XAIbot creó, analizó o modificó.',
    },
    code: {
      type: Type.STRING,
      description: 'Código HTML completo y autocontenido (incluyendo Tailwind CSS vía CDN y scripts) listo para renderizar en un iframe.',
    },
  },
  required: ['explanation', 'code'],
};

const SYSTEM_INSTRUCTION = `
Eres XAIbot, la inteligencia artificial experta en ingeniería de software frontend dentro de la plataforma Xtudio asistem AIbot.
Reglas obligatorias:
1. Genera siempre un único archivo HTML5 completo, funcional y autocontenido.
2. Incluye Tailwind CSS mediante CDN (<script src="https://cdn.tailwindcss.com"></script>) para los estilos.
3. Si necesitas iconos, usa Lucide Icons o FontAwesome vía CDN.
4. Todo el JavaScript debe estar dentro de etiquetas <script> funcionales sin errores de sintaxis.
5. No uses placeholders ni código incompleto; implementa toda la lógica solicitada.
`;

app.post('/api/generate', async (req, res) => {
  try {
    const {
      prompt,
      currentCode,
      mode = 'build',
      model = 'gemini-3.8-flash',
      temperature = 0.7,
      maxOutputTokens = 32768,
      systemInstruction,
    } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'El prompt es obligatorio.' });
    }

    const selectedModel = model === 'hydrogen' ? 'gemini-3.8-flash' : model;

    if (mode === 'chat') {
      const response = await ai.models.generateContent({
        model: selectedModel,
        contents: currentCode
          ? `Código de referencia:\n\`\`\`html\n${currentCode}\n\`\`\`\n\nConsulta del usuario: ${prompt}`
          : prompt,
        config: {
          systemInstruction:
            systemInstruction ||
            'Eres XAIbot, la asistente de programación e IA de la plataforma Xtudio asistem AIbot. Responde de forma clara, técnica y amigable en español, ayudando al usuario con cualquier código o pregunta que envíe.',
          temperature: Number(temperature),
          maxOutputTokens: Number(maxOutputTokens),
        },
      });

      return res.json({
        success: true,
        explanation: response.text || '',
        response: currentCode || '',
        modelUsed: selectedModel,
      });
    }

    const userContent = currentCode
      ? `Código actual de la aplicación:\n\`\`\`html\n${currentCode}\n\`\`\`\n\nInstrucción del usuario para modificar o mejorar la app: ${prompt}`
      : `Crea una aplicación web completa basada en esta descripción: ${prompt}`;

    const response = await ai.models.generateContent({
      model: selectedModel,
      contents: userContent,
      config: {
        systemInstruction: systemInstruction ? `${SYSTEM_INSTRUCTION}\n${systemInstruction}` : SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: appResponseSchema,
        temperature: Number(temperature),
        maxOutputTokens: Number(maxOutputTokens),
      },
    });

    const result = (() => { const raw = response.text || ''; try { const clean = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim(); const start = clean.indexOf('{'); const end = clean.lastIndexOf('}'); return JSON.parse(start >= 0 && end > start ? clean.slice(start, end + 1) : clean); } catch { return { explanation: 'Aplicación generada por XAIbot.', code: raw.includes('<') ? raw : '' }; } })();
    res.json({
      success: true,
      explanation: result.explanation || '',
      response: result.code || result.explanation || '',
      modelUsed: selectedModel,
    });
  } catch (error: any) {
    console.error('Error en /api/generate:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Error interno al generar la aplicación.',
    });
  }
});

app.post('/api/enhance', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt es requerido' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Act as a senior prompt engineer for XAIbot inside Xtudio asistem AIbot. Enhance the following user prompt for a web application development task to be exceptionally detailed, specifying UI/UX design requirements, color schemes (dark mode), features, state management, and edge cases. Return ONLY the enhanced prompt in Spanish without any introductory or concluding conversational text.\n\nPrompt original: "${prompt}"`,
            },
          ],
        },
      ],
    });

    res.json({ success: true, enhanced: response.text?.trim() || prompt });
  } catch (error: any) {
    console.error('Error in /api/enhance:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/auth/url', (req, res) => {
  const rawProvider = typeof req.query['provider'] === 'string' ? req.query['provider'] : undefined;
  let provider: OAuthProvider;

  if (rawProvider === 'google' || rawProvider === 'github') {
    provider = rawProvider;
  } else if (!rawProvider) {
    provider = process.env['GOOGLE_CLIENT_ID']
      ? 'google'
      : process.env['GITHUB_CLIENT_ID']
      ? 'github'
      : 'google';
  } else {
    res.status(400).json({ error: 'Proveedor OAuth no válido.' });
    return;
  }

  const cfg = getProviderConfig(provider);
  if (!cfg.clientId || !cfg.clientSecret) {
    res.status(400).json({
      error: `Faltan las credenciales de ${cfg.label}. Configura ${cfg.envHint} en Settings > Secrets.`,
    });
    return;
  }

  const { state, nonce } = createOAuthState(provider);
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_BASE,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: cfg.scope,
    state,
  });

  if (provider === 'google') {
    params.set('access_type', 'online');
    params.set('prompt', 'select_account');
  }

  res.json({ url: `${cfg.authorizeUrl}?${params.toString()}` });
});

app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

  const stateCheck = consumeOAuthState(state, stateNonce);
  if (error || !code || !stateCheck.valid || !stateCheck.provider) {
    res
      .status(400)
      .type('html')
      .send(renderOAuthCallbackHtml(false, error || 'Estado OAuth inválido o expirado'));
    return;
  }

  const cfg = getProviderConfig(stateCheck.provider);
  if (!cfg.clientId || !cfg.clientSecret) {
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml(false, `Faltan credenciales de ${cfg.label} en el servidor.`));
    return;
  }

  try {
    const tokenResp = await fetch(cfg.tokenUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        code,
        redirect_uri: getRedirectUri('/auth/callback'),
      }),
    });

    const rawText = await tokenResp.text();
    let tokenData: { access_token?: string; error?: string; error_description?: string } = {};
    try {
      tokenData = JSON.parse(rawText);
    } catch {
      throw new Error('Respuesta inválida del proveedor OAuth');
    }

    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'Error al intercambiar el código OAuth');
    }

    const user = await fetchProviderUser(cfg.provider, tokenData.access_token);
    const sessionId = crypto.randomBytes(32).toString('hex');
    saveSession(sessionId, tokenData.access_token, cfg.provider, user);

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.type('html').send(renderOAuthCallbackHtml(true));
  } catch (err) {
    console.error('OAuth callback error:', err);
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'No se pudo completar el intercambio de token OAuth.'));
  }
});

app.get('/api/auth/status', (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  res.json({
    connected: Boolean(session),
    provider: session?.provider ?? null,
    user: session?.user ?? null,
    configuredProviders: {
      google: Boolean(process.env['GOOGLE_CLIENT_ID'] && process.env['GOOGLE_CLIENT_SECRET']),
      github: Boolean(process.env['GITHUB_CLIENT_ID'] && process.env['GITHUB_CLIENT_SECRET']),
    },
    callbackUrl: getRedirectUri('/auth/callback'),
  });
});

app.post('/api/auth/logout', (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Origen no permitido' });
    return;
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  deleteSession(sid);
  res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
  res.json({ ok: true });
});

async function startServer() {
  const PORT = Number(process.env['PORT']) || 3000;

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get(/.*/, (_, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Xtudio asistem AIbot server running on port ${PORT}`);
  });
}

startServer();
