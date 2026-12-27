import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import * as api from '../data/api';
import { asMember, backend, makeCatch, makeOuting, resetBackend } from '../test/mockBackend';
import { renderApp } from '../test/renderApp';

vi.mock('../data/supabase', async () => {
  const { authMock } = await import('../test/mockBackend');
  return { supabase: { auth: authMock }, supabaseConfigured: true };
});
vi.mock('../data/api', async () => (await import('../test/mockBackend')).apiMock());
vi.mock('./useGeolocation', () => ({ useGeolocation: () => ({ request: async () => ({ lat: 37, lng: -7 }) }) }));
vi.mock('../ui/MapPicker', () => ({
  MapPicker: ({ hint, onChange }: { hint?: string; onChange(p: { lat: number; lng: number }): void }) => <button type="button" onClick={() => onChange({ lat: 37.17, lng: -7.4 })}>{hint ? 'marcar pez' : 'marcar jornada'}</button>,
}));
vi.mock('../map/MapView', () => ({ MapView: ({ pins }: { pins: { id: string; label: string }[] }) => <ul aria-label="pins">{pins.map((p) => <li key={p.id}>{p.label}</li>)}</ul> }));

const A = { lat: 37.1, lng: -6.8 };
const open = (scope = screen as Pick<typeof screen, 'getByText'>) => {
  const d = scope.getByText('Marcar dónde salió').closest('details')!;
  d.open = true;
  fireEvent(d, new Event('toggle'));
};

beforeEach(() => {
  resetBackend();
  vi.clearAllMocks();
  asMember();
  backend.profiles = [backend.profile!, { id: 'u2', displayName: 'Pepe', avatarPath: null }];
});

test('en una jornada pasada cada pez puede llevar su punto, y si no el de la jornada', async () => {
  backend.outings = [makeOuting({ id: 'o1', exact: A, endedAt: new Date().toISOString() })];
  renderApp('/registrar?jornada=o1&especie=dorada');
  await screen.findByText(/Se añadirá a la jornada del/);
  open();
  expect(screen.getByText('Si no lo marcas, se usa el sitio de la jornada.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'marcar pez' }));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar captura' }));
  await waitFor(() => expect(api.createCatch).toHaveBeenCalledWith(expect.objectContaining({ location: { lat: 37.17, lng: -7.4 } })));
});

test('quitar el punto vuelve al sitio de la jornada', async () => {
  backend.outings = [makeOuting({ id: 'o1', exact: A, endedAt: new Date().toISOString() })];
  renderApp('/registrar?jornada=o1&especie=dorada');
  await screen.findByText(/Se añadirá a la jornada del/);
  open();
  await userEvent.click(screen.getByRole('button', { name: 'marcar pez' }));
  await userEvent.click(screen.getByRole('button', { name: 'Quitar el punto' }));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar captura' }));
  await waitFor(() => expect(api.createCatch).toHaveBeenCalledWith(expect.objectContaining({ location: A })));
});

test('al editar solo se guarda el punto si cambia', async () => {
  backend.catches = [makeCatch({ id: 'c1', exact: A })];
  renderApp('/captura/c1?editar');
  await userEvent.click(await screen.findByRole('button', { name: 'Guardar cambios' }));
  await waitFor(() => expect(api.updateCatch).toHaveBeenCalledWith('c1', expect.objectContaining({ location: undefined })));
});

test('el mapa de la jornada enseña solo los peces con punto propio', async () => {
  backend.outings = [makeOuting({ id: 'o1', exact: A, placeName: 'Espigón', endedAt: new Date().toISOString() })];
  backend.catches = [
    makeCatch({ outingId: 'o1', speciesId: 'dorada', exact: { lat: 37.11, lng: -6.81 } }),
    makeCatch({ outingId: 'o1', speciesId: 'sargo', exact: A }),
  ];
  renderApp('/jornada/o1');
  const pins = within(await screen.findByRole('list', { name: 'pins' })).getAllByRole('listitem').map((l) => l.textContent);
  expect(pins).toEqual(['Espigón', 'Dorada']);
});

test('al mover la jornada se mueven los peces sin punto propio y no los demás', async () => {
  backend.outings = [makeOuting({ id: 'o1', exact: A, startedAt: '2026-01-01T08:00:00Z', endedAt: '2026-01-01T12:00:00Z' })];
  backend.catches = [
    makeCatch({ id: 'hereda', outingId: 'o1', exact: A }),
    makeCatch({ id: 'propio', outingId: 'o1', exact: { lat: 37.11, lng: -6.81 } }),
  ];
  renderApp('/jornada/o1');
  await userEvent.click(await screen.findByRole('button', { name: 'Editar jornada' }));
  await userEvent.click(screen.getByRole('button', { name: 'marcar jornada' }));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
  await waitFor(() => expect(api.setCatchLocation).toHaveBeenCalledTimes(1));
  expect(api.setCatchLocation).toHaveBeenCalledWith('hereda', { lat: 37.17, lng: -7.4 });
});
