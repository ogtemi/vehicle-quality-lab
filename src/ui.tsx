import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

export function SurveyForm() {
  const attempt = useRef<{ body: string; key: string } | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const body = JSON.stringify({ vehicle: fields.get('vehicle'), score: Number(fields.get('score')) });
    if (attempt.current?.body !== body) attempt.current = { body, key: crypto.randomUUID() };
    setBusy(true);
    try {
      const response = await fetch('/api/surveys', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'idempotency-key': attempt.current.key },
        body,
      });
      const payload = await response.json();
      setMessage(response.ok ? 'Survey received.' : payload.error);
      if (response.ok) {
        form.reset();
        attempt.current = undefined;
      }
    } catch {
      setMessage('Connection interrupted. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="vehicle">Vehicle</label>
      <select id="vehicle" name="vehicle" required>
        <option value="">Select a vehicle</option>
        <option>2019 Toyota Corolla</option>
        <option>2022 Honda Civic</option>
        <option>2024 Ford Mustang Mach-E</option>
      </select>
      <label htmlFor="score">Quality score</label>
      <input id="score" name="score" type="number" min="1" max="5" step="1" required />
      <button type="submit" disabled={busy}>Submit survey</button>
      <p id="result" role="status">{message}</p>
    </form>
  );
}

const root = document.querySelector('#survey');
if (root) createRoot(root).render(<SurveyForm />);
