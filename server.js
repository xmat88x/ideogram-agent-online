// =================================================================
//      AGENT PER IDEOGRAM v7 - VERSIONE CLOUD-READY
// =================================================================
const express = require('express');
const { chromium } = require('playwright'); 
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const os = require('os');

const app = express();
// Il server online ci darà la porta tramite una variabile d'ambiente
const PORT = process.env.PORT || 3000; 

// --- CONFIGURAZIONE ---
// Sui server, la cartella delle immagini è temporanea
const imagesPath = path.join(os.tmpdir(), 'ideogram-images');

// --- SETUP SERVER ---
app.use(cors());
app.use(express.json());
app.use('/images', express.static(imagesPath));

if (!fs.existsSync(imagesPath)) {
    fs.mkdirSync(imagesPath, { recursive: true });
}

// --- ENDPOINTS API (rimangono uguali) ---
app.get('/test', (req, res) => {
    res.json({ message: '🚀 Agent online funzionante!', timestamp: new Date() });
});

app.post('/generate-image', async (req, res) => {
    const { prompt } = req.body;
    console.log(`\n🚀 Richiesta ricevuta con prompt: "${prompt}"`);
    if (!prompt) return res.status(400).json({ error: 'Prompt vuoto' });

    try {
        const imageUrl = await generateIdeogramImage(prompt);
        res.json({ success: true, image_url: imageUrl });
    } catch (error) {
        console.error(`❌ ERRORE GRAVE: ${error.message}`);
        res.status(500).json({ success: false, error: error.message });
    }
});

// --- FUNZIONE DI AUTOMAZIONE IDEOGRAM ---
async function generateIdeogramImage(prompt) {
    console.log('🌐 Avvio del browser sul server...');
    const browser = await chromium.launch({
        // SUI SERVER, IL BROWSER DEVE ESSERE SEMPRE 'HEADLESS' (invisibile)
        headless: true, 
        args: ['--no-sandbox'] // Argomento necessario per molti ambienti cloud
    });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        // Qui dovrai inserire la logica di login con email e password,
        // perché il metodo del profilo persistente non funziona online.
        // Per ora, lo lasciamo semplice assumendo che non serva sempre il login.
        console.log('📂 Navigazione su ideogram.ai...');
        await page.goto('https://ideogram.ai/');

        // Dato che non usiamo il profilo, reinseriamo il login con le credenziali
        const GOOGLE_ACCOUNT_EMAIL = 'gdpr.itsrls@gmail.com'; // Il tuo email
        // NOTA: Il login con Google potrebbe essere bloccato sui server.
        // Il login con email/password è più affidabile. Se Ideogram lo supporta, è meglio.

        console.log('✏️ Inserisco il prompt...');
        await page.waitForSelector('textarea[placeholder*="Describe"]', { timeout: 20000 });
        const promptInput = page.locator('textarea[placeholder*="Describe"]').first();
        await promptInput.fill(prompt);

        await page.waitForTimeout(1000);
        console.log('🎨 Clicco sul pulsante "Generate"...');
        await page.locator('button:has-text("Generate")').first().click();

        console.log('⏳ Attendo la generazione...');
        const resultImage = page.locator('img[src*="ideogram.ai/api/images/direct"]').first();
        await resultImage.waitFor({ state: 'visible', timeout: 90000 });

        const imageSrc = await resultImage.getAttribute('src');
        const imageResponse = await page.request.get(imageSrc);
        const imageBuffer = await imageResponse.body();
        const filename = `ideogram_${Date.now()}.jpg`;
        const localFilePath = path.join(imagesPath, filename);
        fs.writeFileSync(localFilePath, imageBuffer);

        // L'URL pubblico sarà quello del nostro server su Render
        // Questo verrà gestito automaticamente da Express
        const publicUrl = `/images/${filename}`;
        console.log(`🎉 Immagine generata e pronta all'URL: ${publicUrl}`);

        return publicUrl;

    } finally {
        await browser.close();
    }
}

// --- AVVIO SERVER ---
app.listen(PORT, () => {
    console.log(`\n🚀 Agent online e in ascolto sulla porta ${PORT}`);
});