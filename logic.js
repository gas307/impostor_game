function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function preparePlayers(pCount, iCount, selectedWord, playerNames, useCat, useHint) {
    let roles = new Array(pCount).fill('PLAYER');
    for(let i=0; i<iCount; i++) roles[i] = 'IMPOSTOR';
    
    roles = shuffle(roles);

    return roles.map((role, i) => {
        const isImp = (role === 'IMPOSTOR');
        return {
            id: i + 1,
            name: playerNames[i] || `Gracz ${i+1}`,
            role: role,
            content: isImp ? 'JESTEŚ IMPOSTOREM' : selectedWord.word,
            displayCategory: (isImp && useCat) ? selectedWord.category : null,
            displayHint: (isImp && useHint) ? selectedWord.hint : null
        };
    });
}

module.exports = { shuffle, preparePlayers };