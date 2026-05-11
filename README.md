# IMPOSTOR CLOUD PRO

Mobilna gra towarzyska typu Impostor (Agent), stworzona w Node.js. Gracze musza odkryc, kto nie zna tajnego hasla, zanim impostor domysli sie, o czym mowa.

## Funkcje
- Inteligentny Setup: Zapisywanie imion graczy i ustawien w pamieci przegladarki (localStorage) – brak koniecznosci ponownego wpisywania danych po odswiezeniu strony.
- Dynamiczne Kategorie: Integracja z baza AWS DynamoDB lub wlasnymi haslami wklejanymi recznie.
- System Glosowania: Mozliwosc odrzucenia slabego hasla przez wiekszosc graczy z wbudowanym systemem cooldown.
- Tryb Nastepnej Rundy: Szybkie przejscie do kolejnej partii bez resetowania imion i ustawien.
- Responsive Design: Interfejs zoptymalizowany pod urzadzenia mobilne.

## Instalacja i Uruchomienie

### Wymagania
- Node.js (v14+)
- npm

### Kroki
1. Sklonuj repozytorium:
   git clone https://github.com/gas307/impostor_game.git
2. Zainstaluj zaleznosci:
   npm install
3. Skonfiguruj zmienne srodowiskowe dla AWS (DynamoDB) w pliku .env.
4. Uruchom serwer:
   node server.js

## Technologia
- Backend: Node.js, Express.js
- Frontend: HTML5, CSS3 (czcionki Rajdhani i Orbitron), Pure JavaScript
- Baza danych: AWS DynamoDB
- Zarzadzanie procesami: PM2

## Jak grac
1. Ustaw liczbe graczy i wpisz ich imiona.
2. Wybierz kategorie hasel.
3. Kliknij GENERUJ RUNDE.
4. Kazdy gracz po kolei klika w swoja karte, zapamietuje haslo (lub informacje o byciu impostorem) i zamyka karte.
5. Po sprawdzeniu wszystkich kart zaczyna sie dyskusja.