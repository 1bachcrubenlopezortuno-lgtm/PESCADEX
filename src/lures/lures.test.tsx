import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import * as api from '../data/api';
import type { Lure } from '../data/types';
import { asMember, backend, makeCatch, makeOuting, resetBackend } from '../test/mockBackend';
import { renderApp } from '../test/renderApp';

vi.mock('../data/supabase', async () => {
  const { authMock } = await import('../test/mockBackend');
  return { supabase: { auth: authMock }, supabaseConfigured: true };
});
vi.mock('../data/api', async () => (await import('../test/mockBackend')).apiMock());
vi.mock('../data/photo', () => ({ preparePhoto: vi.fn(async () => new Blob(['x'], { type: 'image/jpeg' })) }));
vi.mock('../catches/useGeolocation', () => ({ useGeolocation: () => ({ request: async () => null }) }));

const lure = (id: string, name: string, createdBy = 'u1'): Lure => ({ id, name, createdBy, kind: 'vinilo', photoPath: `${createdBy}/lures/${id}.jpg`, photoUrl: `https://foto/${id}.jpg` });
const photo = () => new File(['img'], 'v.jpg', { type: 'image/jpeg' });

beforeEach(() => {
  resetBackend();
  vi.clearAllMocks();
  asMember();
  backend.profiles = [backend.profile!, { id: 'u2', displayName: 'Pepe', avatarPath: null }];
  backend.outings = [makeOuting({ id: 'o-active' })];
});

describe('con qué ha picado', () => {
  test('sugiere señuelos del grupo y cebos, y guarda el elegido', async () => {
    backend.lures = [lure('l1', 'Vinilo rosa')];
    renderApp('/registrar?especie=lubina');
    const box = await screen.findByRole('group', { name: 'Con qué ha picado' });
    expect(within(box).getByRole('button', { name: 'Gusana' })).toBeInTheDocument();
    await userEvent.click(await within(box).findByRole('button', { name: /Vinilo rosa/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar captura' }));
    await waitFor(() => expect(api.createCatch).toHaveBeenCalled());
    expect(vi.mocked(api.createCatch).mock.calls[0][0]).toMatchObject({ lureId: 'l1', bait: 'Vinilo rosa' });
  });
  test('se puede escribir un cebo que no está en la lista', async () => {
    renderApp('/registrar?especie=lubina');
    await userEvent.type(await screen.findByLabelText('Cebo o señuelo'), 'Tripa de pollo');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar captura' }));
    await waitFor(() => expect(api.createCatch).toHaveBeenCalled());
    expect(vi.mocked(api.createCatch).mock.calls[0][0]).toMatchObject({ lureId: null, bait: 'Tripa de pollo' });
  });
  test('se crea un señuelo con foto sin salir del registro', async () => {
    renderApp('/registrar?especie=lubina');
    await userEvent.click(await screen.findByRole('button', { name: 'Subir un señuelo nuevo' }));
    const form = screen.getByRole('group', { name: 'Señuelo nuevo' });
    await userEvent.type(within(form).getByLabelText('Nombre del señuelo'), 'Shad verde');
    await userEvent.click(within(form).getByRole('button', { name: 'Guardar señuelo' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('foto');
    await userEvent.upload(within(form).getByLabelText('Foto del señuelo'), photo());
    await userEvent.click(within(form).getByRole('button', { name: 'Guardar señuelo' }));
    await waitFor(() => expect(api.createLure).toHaveBeenCalledWith(expect.objectContaining({ name: 'Shad verde', kind: 'vinilo' })));
    expect(await screen.findByRole('button', { name: 'Cambiar cebo o señuelo' })).toHaveFocus();
  });
});

describe('salón de la fama', () => {
  test('ordena por capturas válidas y enseña la mejor pieza', async () => {
    backend.lures = [lure('l1', 'Vinilo rosa'), lure('l2', 'Shad verde', 'u2'), lure('l3', 'Sin estrenar')];
    backend.catches = [
      makeCatch({ lureId: 'l1', speciesId: 'lubina', weightG: 900 }),
      makeCatch({ lureId: 'l2', speciesId: 'lubina', weightG: 2500, userId: 'u2' }),
      makeCatch({ lureId: 'l2', speciesId: 'baila', userId: 'u1' }),
      makeCatch({ lureId: 'l1', speciesId: 'baila', photoUrls: [] }),
    ];
    renderApp('/salon');
    const cards = await screen.findAllByTestId('lure');
    expect(cards[0]).toHaveTextContent('Shad verde');
    expect(cards[0]).toHaveTextContent('2 capturas');
    expect(cards[0]).toHaveTextContent('2,5 kg');
    expect(cards[0]).toHaveTextContent('Pepe');
    expect(cards[1]).toHaveTextContent('Vinilo rosa');
    expect(cards[1]).toHaveTextContent('1 captura');
    expect(cards[2]).toHaveTextContent('Por estrenar');
  });
  test('se llega desde el Ranking y solo se borran los propios', async () => {
    backend.lures = [lure('l2', 'Shad verde', 'u2')];
    renderApp('/ranking');
    await userEvent.click(await screen.findByRole('link', { name: /Salón de la fama/ }));
    await screen.findByText('Shad verde');
    expect(screen.queryByRole('button', { name: /Eliminar/ })).toBeNull();
  });
});

describe('la jornada', () => {
  test('se empieza con el día y el sitio elegidos de las opciones', async () => {
    backend.outings = [makeOuting({ id: 'o-old', endedAt: new Date().toISOString(), placeName: 'Playa de la Fontanilla' })];
    renderApp('/cuaderno');
    await userEvent.click(await screen.findByRole('button', { name: 'Empezar jornada' }));
    await userEvent.click(screen.getByRole('button', { name: 'Playa de la Fontanilla' }));
    await userEvent.click(screen.getByRole('button', { name: 'Soleado' }));
    await userEvent.click(screen.getByRole('button', { name: 'Levante' }));
    await userEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    await waitFor(() => expect(api.createOuting).toHaveBeenCalled());
    expect(vi.mocked(api.createOuting).mock.calls[0][0]).toMatchObject({ placeName: 'Playa de la Fontanilla', conditions: { sky: 'sol', wind: 'levante' } });
  });
  test('al abrirla se ve el resumen: día, gente, mejor pieza y con qué se pescó', async () => {
    backend.lures = [lure('l1', 'Vinilo rosa')];
    backend.outings = [makeOuting({ id: 'o-r', placeName: 'Conil', companionIds: ['u2'], conditions: { sky: 'sol', wind: 'levante' }, endedAt: new Date().toISOString() })];
    backend.catches = [makeCatch({ outingId: 'o-r', speciesId: 'lubina', weightG: 2500, lureId: 'l1', bait: 'Vinilo rosa' }), makeCatch({ outingId: 'o-r', speciesId: 'sargo', weightG: 400, bait: 'Gusana' })];
    renderApp('/jornada/o-r');
    expect(await screen.findByRole('heading', { name: 'Conil', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Soleado')).toBeInTheDocument();
    expect(screen.getByText('Viento de levante')).toBeInTheDocument();
    expect(screen.getByTestId('best')).toHaveTextContent(/Lubina.*2,5 kg/);
    const used = await screen.findByRole('list', { name: 'Con qué se pescó' });
    expect(used).toHaveTextContent('Vinilo rosa');
    expect(used).toHaveTextContent('Gusana');
  });
});

test('una captura propia se puede corregir', async () => {
  backend.catches = [makeCatch({ id: 'c-e', speciesId: 'dorada', weightG: 1200, gear: 'Surf' })];
  renderApp('/captura/c-e');
  await userEvent.click(await screen.findByRole('button', { name: 'Editar captura' }));
  const w = screen.getByLabelText('Peso (kg)');
  expect(w).toHaveValue('1,2');
  await userEvent.clear(w);
  await userEvent.type(w, '1,4');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
  await waitFor(() => expect(api.updateCatch).toHaveBeenCalledWith('c-e', expect.objectContaining({ weightG: 1400, speciesId: 'dorada', gear: 'Surf' })));
});
