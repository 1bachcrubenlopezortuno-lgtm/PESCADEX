import { screen, waitFor, within } from '@testing-library/react';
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
vi.mock('../data/photo', () => ({ preparePhoto: vi.fn(async () => new Blob(['x'], { type: 'image/jpeg' })) }));
vi.mock('../catches/useGeolocation', () => ({ useGeolocation: () => ({ request: async () => null }) }));

const photo = (name = 'f.jpg') => new File(['img'], name, { type: 'image/jpeg' });

beforeEach(() => {
  resetBackend();
  vi.clearAllMocks();
  window.scrollTo = vi.fn();
  asMember();
  backend.profiles = [backend.profile!, { id: 'u2', displayName: 'Pepe', avatarPath: null }];
});

describe('entrar sin cobertura', () => {
  test('no manda a un miembro a "Únete al grupo": avisa y deja reintentar', async () => {
    vi.mocked(api.getMyProfile).mockRejectedValueOnce(new Error('Failed to fetch'));
    renderApp('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('No hay conexión');
    expect(screen.queryByLabelText('Código de invitación')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { name: 'Pescadex' })).toBeInTheDocument();
  });
});

test('sin cobertura entra con el último perfil aunque la sesión no se pueda renovar', async () => {
  const { authMock } = await import('../test/mockBackend');
  const { rememberProfile } = await import('../data/session');
  rememberProfile(backend.profile);
  authMock.getSession.mockResolvedValueOnce({ data: { session: null }, error: new Error('Failed to fetch') } as never);
  renderApp('/');
  expect(await screen.findByRole('heading', { name: 'Pescadex' })).toBeInTheDocument();
  await new Promise((r) => setTimeout(r, 50));
  expect(screen.queryByLabelText('Contraseña')).toBeNull();
});

describe('navegación', () => {
  test('al cambiar de pantalla cambia el título y el foco pasa al contenido', async () => {
    renderApp('/');
    await waitFor(() => expect(document.title).toBe('Pescadex'));
    await userEvent.click(screen.getByRole('link', { name: 'Grupo' }));
    await waitFor(() => expect(document.title).toBe('Grupo · Pescadex'));
    expect(screen.getByRole('main')).toHaveFocus();
  });
  test('la barra inferior tiene nombre y hay un salto al contenido', async () => {
    renderApp('/');
    expect(await screen.findByRole('navigation', { name: 'Principal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute('href', '#contenido');
  });
});

describe('Pescadex', () => {
  test('se puede buscar una especie sin tildes', async () => {
    renderApp('/');
    await userEvent.type(await screen.findByLabelText('Buscar en la Pescadex'), 'pez limon');
    expect(screen.getByTestId('species-pez-limon')).toBeInTheDocument();
    expect(screen.queryByTestId('species-dorada')).toBeNull();
    expect(screen.getByText('1 especie')).toBeInTheDocument();
  });
  test('sin resultados ofrece quitar los filtros', async () => {
    renderApp('/');
    await userEvent.type(await screen.findByLabelText('Buscar en la Pescadex'), 'zzzz');
    await userEvent.click(screen.getByRole('button', { name: 'Quitar filtros' }));
    expect(screen.getByTestId('species-dorada')).toBeInTheDocument();
  });
  test('"Pendientes" no incluye las protegidas', async () => {
    renderApp('/');
    await userEvent.click(await screen.findByRole('button', { name: 'Pendientes' }));
    expect(screen.getByTestId('species-dorada')).toBeInTheDocument();
    expect(screen.queryByTestId('species-anguila')).toBeNull();
  });
  test('los filtros siguen puestos al volver de una ficha', async () => {
    renderApp('/?q=dorada');
    await userEvent.click(await screen.findByTestId('species-dorada'));
    await userEvent.click(await screen.findByRole('link', { name: 'Volver' }));
    expect(await screen.findByLabelText('Buscar en la Pescadex')).toHaveValue('dorada');
  });
  test('la rareza y el estado se dicen con texto, no solo con color', async () => {
    backend.catches = [makeCatch({ speciesId: 'dorada' })];
    renderApp('/');
    const card = await screen.findByTestId('species-dorada');
    await waitFor(() => expect(card).toHaveTextContent('capturada'));
    expect(card).toHaveTextContent('Poco común');
  });
});

describe('formularios', () => {
  test('se pueden quitar fotos antes de guardar', async () => {
    renderApp('/registrar');
    await userEvent.upload(await screen.findByLabelText('Fotos'), [photo('a.jpg'), photo('b.jpg')]);
    await userEvent.click(screen.getByRole('button', { name: 'Quitar foto 1' }));
    expect(screen.queryByRole('button', { name: 'Quitar foto 2' })).toBeNull();
  });
  test('al elegir especie el foco no se pierde', async () => {
    renderApp('/registrar');
    await userEvent.type(await screen.findByLabelText('Buscar especie'), 'dora');
    await userEvent.click(screen.getByRole('button', { name: /Dorada/ }));
    expect(screen.getByRole('button', { name: 'Cambiar especie' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar especie' }));
    expect(screen.getByLabelText('Buscar especie')).toHaveFocus();
  });
  test('el error de una jornada se anuncia y lleva al campo que falla', async () => {
    renderApp('/cuaderno');
    await userEvent.click(await screen.findByRole('button', { name: 'Apuntar jornada pasada' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar jornada' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Indica el día');
    expect(screen.getByLabelText('Día')).toHaveFocus();
    expect(screen.getByLabelText('Día')).toBeInvalid();
  });
  test('reintentar una jornada pasada que falló a medias no la duplica', async () => {
    vi.mocked(api.createCatch).mockRejectedValueOnce(new Error('network'));
    renderApp('/cuaderno');
    await userEvent.click(await screen.findByRole('button', { name: 'Apuntar jornada pasada' }));
    await userEvent.type(screen.getByLabelText('Día'), '2026-11-15');
    await userEvent.type(screen.getByLabelText('Desde'), '07:00');
    await userEvent.type(screen.getByLabelText('Hasta'), '13:00');
    await userEvent.click(screen.getByRole('button', { name: 'Añadir pez' }));
    const row = screen.getByTestId('past-catch-0');
    await userEvent.type(within(row).getByLabelText('Buscar especie'), 'dora');
    await userEvent.click(within(row).getByRole('button', { name: /Dorada/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar jornada' }));
    await screen.findByText(/No se pudo guardar la jornada/);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar jornada' }));
    await waitFor(() => expect(api.createOuting).toHaveBeenCalledTimes(2));
    const o = vi.mocked(api.createOuting).mock.calls;
    expect(o[0][0].id).toBe(o[1][0].id);
    await waitFor(() => expect(api.createCatch).toHaveBeenCalledTimes(2));
    const c = vi.mocked(api.createCatch).mock.calls;
    expect(c[0][0].id).toBe(c[1][0].id);
  });
  test('si empezar una jornada falla, lo dice', async () => {
    vi.mocked(api.createOuting).mockRejectedValueOnce(new Error('network'));
    renderApp('/cuaderno');
    await userEvent.click(await screen.findByRole('button', { name: 'Empezar jornada' }));
    await userEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo empezar la jornada');
  });
});

test('confirmar un borrado: foco dentro, Escape cancela y el foco vuelve', async () => {
  backend.outings = [makeOuting({ id: 'o-x', endedAt: new Date().toISOString() })];
  renderApp('/jornada/o-x');
  await userEvent.click(await screen.findByRole('button', { name: 'Eliminar jornada' }));
  expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Eliminar jornada' })).toHaveFocus();
  expect(api.deleteOuting).not.toHaveBeenCalled();
});
