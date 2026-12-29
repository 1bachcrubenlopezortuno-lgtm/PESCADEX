import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { SPECIES } from '../catalog/catalog';
import { asMember, backend, makeCatch, resetBackend } from '../test/mockBackend';
import { renderApp } from '../test/renderApp';

vi.mock('../data/supabase', async () => {
  const { authMock } = await import('../test/mockBackend');
  return { supabase: { auth: authMock }, supabaseConfigured: true };
});
vi.mock('../data/api', async () => (await import('../test/mockBackend')).apiMock());

const total = SPECIES.filter((s) => s.legal !== 'protegida').length;
/** El recuento va partido en dos elementos (número grande + texto). */
const progress = (n: number) => (_: string, el: Element | null) => el?.className === 'progress-count' && el.textContent === `${n} de ${total} especies`;
const card = (id: string) => screen.getByTestId(`species-${id}`);

beforeEach(() => {
  resetBackend();
  asMember();
  backend.profiles = [backend.profile!];
});

test('sin capturas: nombre visible con interrogación, protegidas con candado y 0%', async () => {
  renderApp('/');
  expect(await screen.findByText(progress(0))).toBeInTheDocument();
  expect(within(card('dorada')).getByText('Dorada')).toBeInTheDocument();
  expect(within(card('dorada')).getByTestId('art-unknown')).toBeInTheDocument();
  expect(within(card('anguila')).getByText('Anguila')).toBeInTheDocument();
  expect(within(card('anguila')).getByText('Prohibida')).toBeInTheDocument();
});

test('una dorada con foto la desbloquea', async () => {
  backend.catches = [makeCatch({ speciesId: 'dorada' })];
  renderApp('/');
  expect(await screen.findByText(progress(1))).toBeInTheDocument();
  expect(within(card('dorada')).getByTestId('art-revealed')).toBeInTheDocument();
});

test('una dorada sin foto no la desbloquea', async () => {
  backend.catches = [makeCatch({ speciesId: 'dorada', photoUrls: [] })];
  renderApp('/');
  expect(await screen.findByText(progress(0))).toBeInTheDocument();
  expect(within(card('dorada')).getByTestId('art-unknown')).toBeInTheDocument();
});

test('filtro de agua dulce', async () => {
  renderApp('/');
  await screen.findByText(progress(0));
  await userEvent.click(screen.getByRole('button', { name: /Filtros/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Agua dulce' }));
  expect(screen.queryByTestId('species-dorada')).toBeNull();
  expect(screen.getByTestId('species-barbo-gitano')).toBeInTheDocument();
});

test('ficha de especie regulada muestra aviso y normativa', async () => {
  backend.catches = [makeCatch({ speciesId: 'mero' })];
  renderApp('/especie/mero');
  expect(await screen.findByRole('heading', { name: /Mero/ })).toBeInTheDocument();
  expect(screen.getByText('Especie regulada')).toBeInTheDocument();
  expect(screen.getByText(/Mínimo 45 cm en el Mediterráneo/)).toBeInTheDocument();
});

test('ficha sin capturar muestra el nombre y la interrogación', async () => {
  renderApp('/especie/urta');
  expect(await screen.findByRole('heading', { name: 'Urta' })).toBeInTheDocument();
  expect(screen.getByTestId('art-unknown')).toBeInTheDocument();
});

test('la ficha muestra las fotos del grupo de esa especie', async () => {
  backend.profiles = [backend.profile!, { id: 'u2', displayName: 'Pepe', avatarPath: null }];
  backend.catches = [
    makeCatch({ speciesId: 'dorada', userId: 'u2', photoUrls: ['https://foto/pepe.jpg'] }),
    makeCatch({ speciesId: 'dorada', userId: 'u1', photoUrls: ['https://foto/ana.jpg'] }),
    makeCatch({ speciesId: 'sargo', userId: 'u2', photoUrls: ['https://foto/sargo.jpg'] }),
  ];
  renderApp('/especie/dorada');
  expect(await screen.findByRole('heading', { name: /Fotos del grupo/ })).toBeInTheDocument();
  expect(await screen.findByAltText('Dorada de Pepe')).toHaveAttribute('src', 'https://foto/pepe.jpg');
  expect(screen.queryByAltText(/Sargo/)).toBeNull();
});

test('la tarjeta de una especie capturada usa tu foto', async () => {
  backend.catches = [makeCatch({ speciesId: 'dorada', photoUrls: ['https://foto/mia.jpg'] })];
  renderApp('/');
  const art = await within(await screen.findByTestId('species-dorada')).findByTestId('art-revealed');
  expect(art.querySelector('img')).toHaveAttribute('src', 'https://foto/mia.jpg');
});
