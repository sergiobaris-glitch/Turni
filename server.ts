import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '50mb' }));

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // Endpoint per l'estrazione dati da immagini/PDF
  app.post('/api/extract', async (req, res) => {
    try {
      const { fileData, mimeType, prompt } = req.body;

      if (!fileData) {
        return res.status(400).json({ error: 'Nessun dato file fornito' });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-flash-latest',
        contents: [
          {
            parts: [
              { text: prompt || "Estrai i nomi dei dipendenti e i loro turni da questo documento in formato JSON. Struttura: { employees: [{name, email, role}], shifts: [{employeeName, date, startTime, endTime}] }" },
              { inlineData: { data: fileData, mimeType } }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json"
        }
      });

      res.json(JSON.parse(response.text || '{}'));
    } catch (error) {
      console.error('Errore durante l\'estrazione:', error);
      res.status(500).json({ error: 'Errore durante l\'elaborazione del documento' });
    }
  });

  // Endpoint per la generazione automatica dei turni
  app.post('/api/generate-shifts', async (req, res) => {
    try {
      const { employees, startDate, endDate, rules } = req.body;

      const prompt = `Sei un esperto gestore di turni. Genera un piano di turni ottimale per il periodo dal ${startDate} al ${endDate}.

DATI TEAM:
${JSON.stringify(employees, null, 2)}

REGOLE E VINCOLI:
- ${rules || "Distribuzione equa, copertura minima garantita."}
- Rispetta i "preferredDaysNames" di ogni dipendente quando possibile.
- Assicura che ogni turno abbia i ruoli necessari (se specificati).
- Massimo un turno al giorno per dipendente.

FORMATO RISPOSTA:
Restituisci un array JSON di oggetti turno:
[{ "employeeId": "...", "date": "YYYY-MM-DD", "startTime": "HH:MM", "endTime": "HH:MM", "type": "Standard" }]`;

      const response = await ai.models.generateContent({
        model: 'gemini-flash-latest',
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      res.json(JSON.parse(response.text || '[]'));
    } catch (error) {
      console.error('Errore generazione turni:', error);
      res.status(500).json({ error: 'Errore durante la generazione dei turni' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
