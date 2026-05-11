let isAnyCardOpen = false;

// --- 1. ZAPIS I ODCZYT USTAWIEŃ ---

function saveSettings() {
    const pCount = document.getElementById('pCount').value;
    const names = [];
    for (let i = 1; i <= pCount; i++) {
        const input = document.getElementById(`name${i}`);
        if (input) names.push(input.value);
    }
    
    const settings = {
        playerCount: pCount,
        playerNames: names,
        selectedCategories: Array.from(document.querySelectorAll('.cat-check:checked')).map(c => c.value),
        impostorCount: document.getElementById('iCount').value,
        randomImp: document.getElementById('randImp').checked,
        showCat: document.getElementById('showCat').checked,
        showHint: document.getElementById('showHint').checked
    };
    localStorage.setItem('impostor_settings', JSON.stringify(settings));
}

function loadSettings() {
    const saved = localStorage.getItem('impostor_settings');
    if (!saved) return;
    const s = JSON.parse(saved);
    
    document.getElementById('pCount').value = s.playerCount || 4;
    document.getElementById('iCount').value = s.impostorCount || 1;
    document.getElementById('randImp').checked = s.randomImp || false;
    document.getElementById('showCat').checked = s.showCat !== false;
    document.getElementById('showHint').checked = s.showHint !== false;
    
    toggleImpSelect();
    window.savedCategories = s.selectedCategories;
}

// --- 2. LOGIKA INTERFEJSU ---

function generateNameInputs() {
    const count = parseInt(document.getElementById('pCount').value);
    const container = document.getElementById('namesList');
    const currentValues = Array.from(document.querySelectorAll('.name-input')).map(i => i.value);
    
    let savedNames = [];
    const saved = localStorage.getItem('impostor_settings');
    if (saved) savedNames = JSON.parse(saved).playerNames || [];

    container.innerHTML = '';
    for(let i = 1; i <= count; i++) {
        const val = currentValues[i-1] || savedNames[i-1] || "";
        container.innerHTML += `<input type="text" class="name-input" placeholder="Imię gracza ${i}" id="name${i}" value="${val}">`;
    }
}

async function loadCategories() {
    try {
        const res = await fetch('/get-categories');
        const cats = await res.json();
        const container = document.getElementById('catList');
        container.innerHTML = cats.map(c => {
            const isChecked = window.savedCategories ? window.savedCategories.includes(c) : true;
            return `<label class="check-group"><input type="checkbox" class="cat-check" value="${c}" ${isChecked ? 'checked' : ''}> ${c}</label>`;
        }).join('');
    } catch(e) { console.error("Błąd kategorii"); }
}

function toggleAdvanced(show) {
    document.getElementById('advancedMenu').style.display = show ? 'block' : 'none';
    document.getElementById('advOpen').style.display = show ? 'none' : 'block';
}

function toggleImpSelect() {
    document.getElementById('iCount').disabled = document.getElementById('randImp').checked;
}

// --- 3. START I MECHANIKA GRY ---

async function initGame(forceDb = false) {
    saveSettings();
    const customText = document.getElementById('customText').value.trim();
    let customWords = null;
    
    if (customText) {
        customWords = customText.split('\n').map(row => {
            const p = row.split(',');
            return p.length >= 2 ? { category: p[0].trim(), word: p[1].trim(), hint: p[2]?.trim() || "" } : null;
        }).filter(x => x);
    }

    const cats = Array.from(document.querySelectorAll('.cat-check:checked')).map(c => c.value);
    const pCount = document.getElementById('pCount').value;
    const names = Array.from({length: pCount}, (_, i) => document.getElementById(`name${i+1}`).value || `Gracz ${i+1}`);

    const res = await fetch('/start-game', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ 
            playerCount: pCount,
            impostorCount: document.getElementById('iCount').value,
            randomImpostors: document.getElementById('randImp').checked,
            useCat: document.getElementById('showCat').checked,
            useHint: document.getElementById('showHint').checked,
            playerNames: names,
            allowedCategories: cats,
            customWords: customWords,
            forceDatabase: forceDb
        })
    });

    if (res.status === 409) {
        const data = await res.json();
        if (confirm(data.error + "\n\nPrzejść do bazy głównej?")) initGame(true);
        return;
    }

    if (res.ok) {
        // ... (czyszczenie pola tekstowego itp.) ...

        document.getElementById('setup').style.display = 'none';
        
        // Pokazujemy cały kontener sterowania
        document.getElementById('controls').style.display = 'flex';
        
        // Resetujemy stan przycisku skip
        const skipBtn = document.getElementById('skipBtn');
        skipBtn.disabled = false;
        skipBtn.style.opacity = "1";
        skipBtn.innerText = "💩 SŁABE HASŁO (0)";
        
        renderGrid(names);
    }
}

function renderGrid(names) {
    const grid = document.getElementById('gameGrid');
    grid.innerHTML = '';
    isAnyCardOpen = false; // Reset blokady
    
    names.forEach((name, idx) => {
        const id = idx + 1;
        const card = document.createElement('div');
        card.className = 'card';
        card.id = `card-${id}`;
        card.innerHTML = `<b>${name.toUpperCase()}</b>`;
        card.onclick = () => handleCardClick(id); // Przypisanie funkcji
        grid.appendChild(card);
    });
}

async function handleCardClick(id) {
    const card = document.getElementById(`card-${id}`);

    // ZAMYKANIE KARTY (Drugie kliknięcie)
    // Fragment wewnątrz handleCardClick:
    if (card.classList.contains('revealed')) {
        card.classList.remove('revealed');
        card.classList.add('hidden');
        isAnyCardOpen = false;
        
        // Po prostu odblokowujemy inne karty, nie dotykamy skipBtn
        document.querySelectorAll('.card:not(.hidden)').forEach(c => c.classList.remove('locked'));
        return;
    }

    // BLOKADA OTWIERANIA (Jeśli inna jest otwarta)
    if (isAnyCardOpen || card.classList.contains('hidden')) return;

    isAnyCardOpen = true;
    document.querySelectorAll('.card:not(#card-'+id+')').forEach(c => c.classList.add('locked'));

    try {
        const res = await fetch(`/player/${id}`);
        const d = await res.json();
        
        card.classList.add('revealed');
        card.innerHTML = `
            ${d.category ? `<div class="cat-tag">${d.category}</div>` : ''}
            <div class="main-word">${d.content}</div>
            ${d.hint ? `<div class="hint-text">💡 ${d.hint}</div>` : ''}
            <div class="tap-info">Kliknij ponownie, by zamknąć</div>
        `;
    } catch (e) {
        console.error("Błąd pobierania danych gracza");
        isAnyCardOpen = false;
    }
}

async function voteSkip() {
    const skipBtn = document.getElementById('skipBtn');
    
    // 1. Natychmiastowa blokada (anty-spam)
    skipBtn.disabled = true;
    skipBtn.style.opacity = "0.5";

    try {
        const res = await fetch('/vote-skip', { method: 'POST' });
        const data = await res.json();
        
        if (data.action === "SKIP_REQUIRED") {
            alert("Hasło odrzucone przez większość! Losuję nowe...");
            isAnyCardOpen = false;
            initGame(); 
        } else {
            // 2. Aktualizacja licznika
            skipBtn.innerText = `ZAGŁOSOWANO (${data.votes}/${data.required})`;
            
            // 3. Mechanizm COOLDOWN - odliczanie 3 sekundy
            let timeLeft = 3;
            const originalText = skipBtn.innerText;
            
            const timer = setInterval(() => {
                timeLeft--;
                if (timeLeft <= 0) {
                    clearInterval(timer);
                    // 4. Odblokowanie przycisku dla następnego gracza
                    skipBtn.disabled = false;
                    skipBtn.style.opacity = "1";
                    skipBtn.innerText = originalText; 
                } else {
                    skipBtn.innerText = `CZEKAJ... (${timeLeft}s)`;
                }
            }, 1000);
        }
    } catch (e) {
        console.error("Błąd głosowania:", e);
        skipBtn.disabled = false;
        skipBtn.style.opacity = "1";
    }
}

// --- 4. START DOM ---

document.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    generateNameInputs();
    loadCategories();
});