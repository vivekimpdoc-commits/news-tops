require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { GoogleGenAI } = require('@google/genai');

const app = express();
const port = process.env.PORT || 3000;

// Initialize Google Gen AI
// Make sure GEMINI_API_KEY is in your .env file
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Setup middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serve frontend files

// Setup Multer for file uploads (memory storage)
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit per file
});

const SYSTEM_PROMPT = `You are an expert Forensic Document Analyzer and Crime Journalist AI. Your task is to analyze the uploaded documents (PDFs) and images to extract ONLY police, law enforcement, and crime-related news or information. Discard any unrelated general news.

Please process the input and generate a highly structured index based on the following instructions:

1. CRITERIA FOR SELECTION:
- Include: Arrests, thefts, cybercrimes, investigation updates, police raids, court hearings, FIR filings, accidents, and law enforcement announcements.
- Exclude: Political debates, sports, entertainment, general economy, or ads unless directly linked to a crime investigation.

2. OUTPUT FORMAT (Strictly Markdown Table):
Create a comprehensive index table with the following columns:
- [S.No.] Sequential number.
- [Category] (e.g., Cybercrime, Theft, Murder, Fraud, Police Update).
- [Headline/Topic] A short, punchy summary of the news item.
- [Key Entities] Names of suspects, victims, police officers, or locations involved.
- [Date & Time] Mentioned occurrence or reporting date.
- [Source Reference] Page number (for PDFs) or Image file name.

3. DETAILED SUMMARY SECTION:
Below the index table, provide a short paragraph (2-3 sentences) detailing each indexed item, covering the "Who, What, Where, When, and Why".

4. TONE AND LANGUAGE:
- Keep the language objective, professional, and clear.
- If the document is in Hindi/regional language, translate the core entities and headlines into English (or keep them bilingual if requested).`;

app.post('/api/analyze', upload.array('documents'), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not set in the server environment.' });
    }

    // Prepare contents for Gemini
    const contents = req.files.map(file => {
      // Convert mime type to expected format by Gemini
      let mimeType = file.mimetype;
      // If it's a PDF, Gemini accepts application/pdf
      // If it's an image, Gemini accepts image/jpeg, image/png, image/webp, image/heic, image/heif
      
      return {
        inlineData: {
          mimeType: mimeType,
          data: file.buffer.toString('base64')
        }
      };
    });
    
    // Append the system prompt as a text part to the content array
    contents.push({ text: SYSTEM_PROMPT });

    // Call the Gemini API
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: contents,
    });

    const markdownResult = response.text;
    res.json({ result: markdownResult });

  } catch (error) {
    console.error('Error analyzing documents:', error);
    res.status(500).json({ error: 'Failed to analyze documents. ' + error.message });
  }
});

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});
