(function() {
  const data = {
    "mp-palaces": [
      {
        "id": "palace-1",
        "name": "Casa mia",
        "rooms": [
          { "id": "room-1", "name": "Porta d'ingresso", "concept": "Stack (LIFO)", "story": "Entri e trovi mille cappelli impilati fino al soffitto — puoi prendere solo quello in cima.", "color": "#8b5cf6", "position": { "x": 60, "y": 80 }, "sessions": [{"timestamp":"2026-03-25T10:00:00Z","remembered":true},{"timestamp":"2026-03-26T09:00:00Z","remembered":true},{"timestamp":"2026-03-27T08:00:00Z","remembered":true}] },
          { "id": "room-2", "name": "Cucina", "concept": "Loop while", "story": "Una pentola che ribolle all'infinito — si ferma solo quando l'acqua finisce.", "color": "#ef4444", "position": { "x": 280, "y": 80 }, "sessions": [{"timestamp":"2026-03-25T10:01:00Z","remembered":false},{"timestamp":"2026-03-26T09:01:00Z","remembered":true},{"timestamp":"2026-03-27T08:01:00Z","remembered":false}] },
          { "id": "room-3", "name": "Divano", "concept": "Ricorsione", "story": "Sei seduto sul divano a guardare te stesso seduto sul divano — all'infinito, fino al caso base.", "color": "#3b82f6", "position": { "x": 60, "y": 240 }, "sessions": [{"timestamp":"2026-03-26T09:02:00Z","remembered":true},{"timestamp":"2026-03-27T08:02:00Z","remembered":true}] },
          { "id": "room-4", "name": "Bagno", "concept": "Garbage Collector", "story": "Il bagno pulisce da solo tutto quello che non usi più — oggetti dimenticati spariscono.", "color": "#22c55e", "position": { "x": 280, "y": 240 }, "sessions": [{"timestamp":"2026-03-25T10:03:00Z","remembered":false},{"timestamp":"2026-03-26T09:03:00Z","remembered":false},{"timestamp":"2026-03-27T08:03:00Z","remembered":false}] },
          { "id": "room-5", "name": "Camera da letto", "concept": "Thread e sleep()", "story": "Il thread si addormenta nel letto — si sveglia solo quando il timer suona.", "color": "#eab308", "position": { "x": 500, "y": 80 }, "sessions": [{"timestamp":"2026-03-27T08:04:00Z","remembered":true}] },
          { "id": "room-6", "name": "Finestra", "concept": "API REST", "story": "Dalla finestra mandi una richiesta al vicino (GET) — lui risponde con un pacco JSON.", "color": "#f97316", "position": { "x": 500, "y": 240 }, "sessions": [] }
        ]
      },
      {
        "id": "palace-2",
        "name": "EgoVoid",
        "rooms": [
          { "id": "room-7", "name": "Server room", "concept": "FastAPI + Uvicorn", "story": "Server veloci come unicorni — rispondono a qualsiasi richiesta HTTP.", "color": "#8b5cf6", "position": { "x": 80, "y": 100 }, "sessions": [{"timestamp":"2026-03-27T10:00:00Z","remembered":true},{"timestamp":"2026-03-28T08:00:00Z","remembered":true}] },
          { "id": "room-8", "name": "Database", "concept": "Supabase + PostgreSQL", "story": "Archivio con scaffali infiniti — ogni riga è un file perfettamente etichettato.", "color": "#22c55e", "position": { "x": 300, "y": 100 }, "sessions": [{"timestamp":"2026-03-27T10:01:00Z","remembered":true}] },
          { "id": "room-9", "name": "Cassa", "concept": "Stripe Payments", "story": "La cassa ha strisce colorate ovunque — ogni pagamento lascia una striscia nel registro.", "color": "#3b82f6", "position": { "x": 80, "y": 260 }, "sessions": [{"timestamp":"2026-03-28T08:01:00Z","remembered":false}] }
        ]
      },
      { "id": "palace-3", "name": "Simulazione", "rooms": [] }
    ],
    "mp-active": "palace-1",
    "mp-dark": true
  };
  Object.entries(data).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
  if (!window.__seeded) { window.__seeded = true; location.reload(); }
})();
