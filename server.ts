import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, Schema } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({ apiKey: apiKey });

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

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Xtudio asistem AIbot server running on port ${PORT}`);
  });
}

startServer();
