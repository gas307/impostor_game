const express = require('express');
const app = express();
const state = require('./gameState');
const db = require('./db');
const logic = require('./logic');

app.use(express.json({ limit: '1mb' }));
app.use(express.static('public'));

// POBIERANIE KATEGORII
app.get('/get-categories', async (req, res) => {
    try {
        const words = await db.getAllWords();
        const cats = [...new Set(words.map(w => w.category))];
        res.json(cats);
    } catch (err) { 
        res.status(500).json({ error: err.message }); 
    }
});

// START GRY (Z logiką Stop & Ask oraz obsługą własnych haseł)
app.post('/start-game', async (req, res) => {
    let { 
        playerCount, 
        impostorCount, 
        useCat, 
        useHint, 
        playerNames, 
        randomImpostors, 
        allowedCategories, 
        customWords,
        forceDatabase // Flaga przesyłana z frontendu po zatwierdzeniu przejścia na bazę
    } = req.body;
    
    // BONUS: Jeśli użytkownik wkleił nowy tekst, ustawiamy go jako główną pulę i czyścimy historię
    if (customWords && customWords.length > 0) {
        state.sessionWords = customWords;
        state.usedWordIds = []; 
        console.log("Wgrano nową pulę haseł użytkownika.");
    }

    // Jeśli gracz potwierdził przejście na bazę danych, czyścimy sessionWords
    if (forceDatabase) {
        state.sessionWords = null;
        console.log("Wymuszono przejście na bazę danych DynamoDB.");
    }

    const pCount = parseInt(playerCount);
    let iCount = randomImpostors ? (Math.floor(Math.random() * (pCount - 2)) + 1) : parseInt(impostorCount);
    state.skipVotes = 0;

    try {
        let pool = [];

        // Logika wyboru puli haseł
        if (state.sessionWords && state.sessionWords.length > 0) {
            // Sprawdzamy, czy w Twoim tekście są jeszcze jakieś nieużyte słowa
            let availableInSession = state.sessionWords.filter(w => !state.usedWordIds.includes(w.word));
            
            if (availableInSession.length === 0) {
                // STOP & ASK: Twoje hasła się skończyły, wysyłamy info do frontendu
                return res.status(409).json({ 
                    error: "Pula Twoich haseł została wyczerpana!",
                    type: "SESSION_EXHAUSTED" 
                });
            }
            pool = state.sessionWords;
        } else {
            // Standardowa pula z bazy danych przefiltrowana po kategoriach
            const allWords = await db.getAllWords();
            pool = allWords.filter(w => allowedCategories.includes(w.category));
        }

        if (pool.length === 0) {
            return res.status(400).json({ error: "Brak dostępnych haseł w wybranej puli!" });
        }

        // Filtrowanie haseł, których jeszcze nie było w tej sesji
        let available = pool.filter(w => !state.usedWordIds.includes(w.word));
        
        // Jeśli cała wybrana pula (np. kategoria) została zużyta - resetujemy pamięć dla tej puli
        if (available.length === 0) { 
            state.usedWordIds = []; 
            available = pool; 
            console.log("Pula wyczerpana - resetowanie historii haseł.");
        }

        const selected = available[Math.floor(Math.random() * available.length)];
        state.usedWordIds.push(selected.word);

        state.players = logic.preparePlayers(pCount, iCount, selected, playerNames, useCat, useHint);
        res.json({ message: "OK" });

    } catch (err) { 
        console.error("Błąd startu gry:", err.message);
        res.status(500).json({ error: err.message }); 
    }
});

// GŁOSOWANIE SKIP
app.post('/vote-skip', (req, res) => {
    state.skipVotes++;
    const threshold = Math.ceil(state.players.length / 2);
    if (state.skipVotes >= threshold) {
        res.json({ action: "SKIP_REQUIRED" });
    } else {
        res.json({ action: "VOTE_ADDED", votes: state.skipVotes, required: threshold });
    }
});

// DANE GRACZA
app.get('/player/:id', (req, res) => {
    const player = state.players.find(p => p.id === parseInt(req.params.id));
    if (!player) return res.status(404).json({ error: "Nie znaleziono gracza o tym ID" });
    res.json({ 
        name: player.name, 
        content: player.content, 
        category: player.displayCategory, 
        hint: player.displayHint 
    });
});

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log("-----------------------------------------");
    console.log(`SERWER PRO (MODUŁOWY) ONLINE: ${PORT}`);
    console.log("Tryb Stop & Ask dla haseł sesyjnych: AKTYWNY");
    console.log("-----------------------------------------");
});