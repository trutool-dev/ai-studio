import { SYSTEMS } from './data/systems.ts';

// Shell provisional (FE-1): las pantallas reales llegan en FE-8
export default function App() {
  return (
    <main style={{ fontFamily: 'Barlow, system-ui, sans-serif', padding: 16 }}>
      <h1 style={{ fontFamily: '"Titillium Web", system-ui, sans-serif' }}>Scalextric</h1>
      <p>Generador de circuitos de slot. Sistemas disponibles: {SYSTEMS.length}.</p>
    </main>
  );
}
