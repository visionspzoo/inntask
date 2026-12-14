# Project memory

## Product intent & audience

- Projekt: aplikacja webowa (React + Vite) z panelem administracyjnym; zawiera dane typu wizytówka/kontakty (m.in. dane osoby zarządzającej firmą Vision Art).
- Panel admina wymaga logowania (email + hasło); poświadczenia weryfikowane są względem bazy danych.

## Brand personality & voice

- Kontekst firmy/klienta: Vision Art (branża kreatywna/artystyczna); interfejs panelu po polsku.

## Visual design & UX direction

- Stack: JSX, Tailwind CSS, React hooks, ikony z lucide-react (zgodnie z `.bolt/prompt`).
- Kierunek estetyczny: unikać „cookie cutter", dążyć do dopracowanych, produkcyjnych interfejsów.

## Decisions, constraints & rationale

- Autoryzacja: hasła przechowywane wyłącznie jako hashe (nieodwracalne) w bazie — nie wolno zapisywać żadnych haseł/tokenów w pamięci ani w kodzie demo.
- Istnieje strona pomocnicza do tworzenia konta administratora; domyślne hasło ustawiane przez nią zostało zmienione.
- Reset hasła do istniejącego konta admina jest możliwy przez modyfikację bazy.

## Open questions & assumptions

- Założenie: użytkownik jest właścicielem konta admina; reset hasła wykonać tylko na jego wyraźne żądanie.
- Nieznany: docelowa lista funkcji panelu admina (zarządzanie treścią? użytkownikami?).
- Do wyjaśnienia: czy strona pomocnicza do tworzenia admina powinna pozostać w produkcji (ryzyko bezpieczeństwa).