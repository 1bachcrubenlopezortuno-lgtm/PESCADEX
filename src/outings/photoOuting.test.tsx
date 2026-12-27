import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import * as api from '../data/api';
import { asMember, backend, makeCatch, makeOuting, resetBackend } from '../test/mockBackend';
import { renderApp } from '../test/renderApp';

const meta = vi.hoisted(() => new Map<string, { takenAt?: Date; at?: { lat: number; lng: number } }>());
vi.mock('../data/photoInfo', () => ({ readPhotoInfo: vi.fn(async (file: File) => ({ file, takenAt: meta.get(file.name)?.takenAt ?? null, at: meta.get(file.name)?.at ?? null })) }));
vi.mock('../data/supabase', async () => {
  const { authMock } = await import('../test/mockBackend');
  return { supabase: { auth: authMock }, supabaseConfigured: true };
});
vi.mock('../data/api', async () => (await import('../test/mockBackend')).apiMock());
vi.mock('../data/photo', () => ({ preparePhoto: vi.fn(async () => new Blob(['x'], { type: 'image/jpeg' })) }));
vi.mock('../catches/useGeolocation', () => ({ useGeolocation: () => ({ request: async () => null }) }));
vi.mock('../ui/MapPicker', () => ({
  MapPicker: ({ value, onChange }: { value: { lat: number } | null; onChange(p: { lat: number; lng: number }): void }) => (
    <button type="button" onClick={() => onChange({ lat: 36.27, lng: -6.09 })}>Punto {value ? value.lat : 'sin marcar'}</button>
  ),
}));

const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m);
function photo(name: string, takenAt?: Date, gps?: { lat: number; lng: number }) {
  meta.set(name, { takenAt, at: gps });
  return new File([name], name, { type: 'image/jpeg' });
}

beforeEach(() => {
  resetBackend();
  meta.clear();
  vi.clearAllMocks();
  asMember();
  backend.profiles = [backend.profile!, { id: 'u2', displayName: 'Pepe', avatarPath: null }];
});

async function open() {
  renderApp('/cuaderno');
  await userEvent.click(await screen.findByRole('button', { name: 'Apuntar jornada pasada' }));
}
const pick = (...files: File[]) => userEvent.upload(screen.getByLabelText('Elegir las fotos del día'), files);
async function species(i: number, text = 'dora', name = /Dorada/) {
  const row = screen.getByTestId(`past-catch-${i}`);
  await userEvent.type(within(row).getByLabelText('Buscar especie'), text);
  await userEvent.click(within(row).getByRole('button', { name }));
}

test('las fotos rellenan día, horas, sitio y un pez con su hora', async () => {
  await open();
  await pick(photo('b.jpg', at(15, 12, 40)), photo('a.jpg', at(15, 9, 12), { lat: 36.5, lng: -6.3 }));
  await screen.findByTestId('past-catch-1');
  expect(screen.getByLabelText('Día')).toHaveValue('2026-11-15');
  expect(screen.getByLabelText('Desde')).toHaveValue('09:12');
  expect(screen.getByLabelText('Hasta')).toHaveValue('12:40');
  await species(0);
  await species(1);
  await userEvent.click(screen.getByRole('button', { name: 'Guardar jornada' }));
  await waitFor(() => expect(api.addCatchPhoto).toHaveBeenCalledTimes(2));
  const [c0, c1] = vi.mocked(api.createCatch).mock.calls.map((c) => c[0]);
  expect(new Date(c0.caughtAt)).toEqual(at(15, 9, 12));
  expect(new Date(c1.caughtAt)).toEqual(at(15, 12, 40));
  expect(c0).toMatchObject({ location: { lat: 36.5, lng: -6.3 }, tideAt: { lat: 36.5, lng: -6.3 } });
});

test('jornada nocturna: termina al día siguiente y cada pez cae en su día', async () => {
  await open();
  await pick(photo('a.jpg', at(15, 21, 5)), photo('b.jpg', at(16, 1, 30)));
  await screen.findByTestId('past-catch-1');
  expect(screen.getByText('Termina al día siguiente, el 16 de noviembre.')).toBeInTheDocument();
  await species(0);
  await species(1);
  await userEvent.click(screen.getByRole('button', { name: 'Guardar jornada' }));
  await waitFor(() => expect(api.createCatch).toHaveBeenCalledTimes(2));
  expect(new Date(vi.mocked(api.createOuting).mock.calls[0][0].endedAt!)).toEqual(at(16, 1, 30));
  expect(new Date(vi.mocked(api.createCatch).mock.calls[1][0].caughtAt)).toEqual(at(16, 1, 30));
});

test('no pisa lo escrito a mano y avisa si el día no cuadra', async () => {
  await open();
  await userEvent.type(screen.getByLabelText('Día'), '2026-11-14');
  await userEvent.type(screen.getByLabelText('Desde'), '08:00');
  await pick(photo('a.jpg', at(15, 9)), photo('b.jpg', at(15, 11)));
  await screen.findByTestId('past-catch-1');
  expect(screen.getByLabelText('Día')).toHaveValue('2026-11-14');
  expect(screen.getByLabelText('Desde')).toHaveValue('08:00');
  expect(screen.getByLabelText('Hasta')).toHaveValue('11:00');
  expect(screen.getByText('Las fotos son del 15 de noviembre, y has puesto otro día.')).toBeInTheDocument();
});

test('foto sin hora y foto de otro día: se dice', async () => {
  await open();
  await pick(photo('w.jpg'), photo('a.jpg', at(15, 9)), photo('b.jpg', at(15, 10)), photo('old.jpg', at(2, 10)));
  await screen.findByTestId('past-catch-2');
  expect(screen.queryByTestId('past-catch-3')).toBeNull();
  expect(within(screen.getByTestId('past-catch-2')).getByLabelText('Hora')).toHaveValue('');
  expect(screen.getByText(/Una foto no dice a qué hora se hizo\. Una foto es de otro día/)).toBeInTheDocument();
});

test('una segunda tanda amplía la jornada sin repetir fotos', async () => {
  await open();
  const first = photo('a.jpg', at(15, 9));
  await pick(first);
  await screen.findByTestId('past-catch-0');
  expect(screen.getByLabelText('Hasta')).toHaveValue('');
  await pick(first, photo('b.jpg', at(15, 8)));
  await screen.findByTestId('past-catch-1');
  expect(screen.queryByTestId('past-catch-2')).toBeNull();
  expect(screen.getByLabelText('Desde')).toHaveValue('08:00');
  expect(screen.getByLabelText('Hasta')).toHaveValue('09:00');
});

test('dos fotos del mismo pez se juntan y manda lo escrito arriba', async () => {
  await open();
  await pick(photo('a.jpg', at(15, 9)), photo('b.jpg', at(15, 9, 3)));
  await screen.findByTestId('past-catch-1');
  await species(1);
  await userEvent.type(within(screen.getByTestId('past-catch-0')).getByLabelText('Peso (g)'), '500');
  await userEvent.type(within(screen.getByTestId('past-catch-1')).getByLabelText('Peso (g)'), '900');
  await userEvent.click(screen.getByRole('button', { name: 'Es el mismo pez que el anterior' }));
  expect(screen.queryByTestId('past-catch-1')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Guardar jornada' }));
  await waitFor(() => expect(api.addCatchPhoto).toHaveBeenCalledTimes(2));
  expect(api.createCatch).toHaveBeenCalledTimes(1);
  expect(vi.mocked(api.createCatch).mock.calls[0][0]).toMatchObject({ speciesId: 'dorada', weightG: 500 });
});

describe('lo de tu última jornada', () => {
  beforeEach(() => {
    const done = (d: number) => ({ startedAt: at(d, 8).toISOString(), endedAt: at(d, 12).toISOString() });
    backend.outings = [
      makeOuting({ ...done(1), mode: 'barco', placeName: 'Conil', exact: { lat: 1, lng: 1 } }),
      makeOuting({ ...done(5), mode: 'spinning', placeName: 'Conil', exact: { lat: 36.28, lng: -6.1 } }),
      makeOuting({ ...done(9), ownerId: 'u2', mode: 'rio', placeName: 'Secreto', exact: { lat: 37, lng: -5 }, shareExact: true }),
    ];
  });

  test('se propone la modalidad en los dos formularios', async () => {
    await open();
    await waitFor(() => expect(screen.getByLabelText('Modalidad')).toHaveValue('spinning'));
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Empezar jornada' }));
    expect(screen.getByLabelText('Modalidad')).toHaveValue('spinning');
  });

  test('un sitio conocido marca tu punto más reciente, nunca el de otro', async () => {
    await open();
    const name = screen.getByLabelText('Nombre del sitio');
    fireEvent.change(name, { target: { value: 'conil' } });
    expect(screen.getByRole('button', { name: 'Punto 36.28' })).toBeInTheDocument();
    fireEvent.change(name, { target: { value: 'Secreto' } });
    expect(screen.getByRole('button', { name: 'Punto sin marcar' })).toBeInTheDocument();
  });

  test('el punto marcado a mano no lo cambia el nombre', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Punto sin marcar' }));
    fireEvent.change(screen.getByLabelText('Nombre del sitio'), { target: { value: 'Conil' } });
    expect(screen.getByRole('button', { name: 'Punto 36.27' })).toBeInTheDocument();
  });
});

test('la captura enseña su marea', async () => {
  backend.catches = [makeCatch({ id: 'c-m', tide: 'subiendo' })];
  renderApp('/captura/c-m');
  expect(await screen.findByText('Marea subiendo')).toBeInTheDocument();
});
