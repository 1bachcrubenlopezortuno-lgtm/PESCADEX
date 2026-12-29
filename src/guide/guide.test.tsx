import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { Species } from '../catalog/types';
import { asMember, backend, resetBackend } from '../test/mockBackend';
import { renderApp } from '../test/renderApp';

vi.mock('../data/supabase', async () => {
  const { authMock } = await import('../test/mockBackend');
  return { supabase: { auth: authMock }, supabaseConfigured: true };
});
vi.mock('../data/api', async () => (await import('../test/mockBackend')).apiMock());

beforeEach(() => {
  resetBackend();
  asMember();
  backend.profiles = [backend.profile!];
});

const search = () => screen.findByRole('searchbox', { name: 'Buscar en la guía' });

test('de la Pescadex a un nudo: portada, sección y artículo con sus pasos', async () => {
  renderApp('/');
  await userEvent.click(await screen.findByRole('link', { name: /Guía de pesca/ }));
  await userEvent.click(await screen.findByRole('link', { name: /^Nudos/ }));
  await userEvent.click(await screen.findByRole('link', { name: /^Nudo Palomar/ }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Nudo Palomar' })).toBeInTheDocument();
  expect(screen.getByText(/Pasa el anzuelo entero por dentro del lazo/)).toBeInTheDocument();
});

test('busca sin tildes y con espacios de más; encuentra artículos y peces', async () => {
  renderApp('/guia');
  await userEvent.type(await search(), '  tecnicas ');
  expect(screen.getByRole('link', { name: /^Surfcasting/ })).toBeInTheDocument();
  await userEvent.clear(await search());
  await userEvent.type(await search(), 'DENTON');
  expect(screen.getByRole('link', { name: /^Dentón/ })).toHaveAttribute('href', '/especie/denton');
});

test('buscar un cebo encuentra los peces que pican con él', async () => {
  renderApp('/guia?q=navaja');
  expect(await screen.findByRole('link', { name: /^Dorada/ })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /^Lucio/ })).toBeNull();
});

test('sin resultados lo dice y deja volver a la guía', async () => {
  renderApp('/guia?q=submarino%20nuclear');
  expect(await screen.findByText(/No hay nada en la guía con «submarino nuclear»/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Ver toda la guía' }));
  expect(screen.getByRole('link', { name: /^Montajes/ })).toBeInTheDocument();
});

test('al volver de un artículo la búsqueda sigue puesta', async () => {
  renderApp('/guia');
  await userEvent.type(await search(), 'albright');
  await userEvent.click(screen.getByRole('link', { name: /^Nudo Albright/ }));
  await userEvent.click(await screen.findByRole('link', { name: 'Volver' }));
  expect(await search()).toHaveValue('albright');
});

test.each(['no-existe', 'constructor'])('una dirección que no existe (%s) lleva a la guía', async (id) => {
  renderApp(`/guia/${id}`);
  expect(await screen.findByRole('heading', { name: 'Esto no está en la guía' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Ir a la guía' })).toHaveAttribute('href', '/guia');
});

test('la ficha enseña cómo pescarlo aunque no se haya capturado, y enlaza al montaje', async () => {
  renderApp('/especie/dorada');
  expect(await screen.findByRole('heading', { name: 'Cómo pescarlo' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: 'Plomo corrido' }));
  expect(await screen.findByRole('heading', { level: 1, name: 'Plomo corrido' })).toBeInTheDocument();
  expect(within(screen.getAllByRole('list')[0]).getByText('Giratorio')).toBeInTheDocument();
});

test('una protegida solo explica cómo reconocerla y soltarla', async () => {
  renderApp('/especie/anguila');
  expect(await screen.findByRole('heading', { name: 'Si la pescas sin querer' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Cómo pescarlo' })).toBeNull();
  expect(screen.queryByText('Cebo')).toBeNull();
});

test('un pez añadido por el grupo se abre sin ese apartado', async () => {
  const custom: Species = { id: 'pez-del-grupo', commonName: 'Pez del grupo', scientificName: '', habitats: ['mar'], group: 'Otros', rarity: 'comun', legal: 'libre', description: 'Uno raro.', bestMonths: [6], zones: 'Cádiz', createdBy: 'u1' };
  backend.customSpecies = [custom];
  renderApp('/especie/pez-del-grupo');
  expect(await screen.findByRole('heading', { name: 'Pez del grupo' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Cómo pescarlo' })).toBeNull();
});

test('la ficha muestra la talla de cada zona y de dónde sale', async () => {
  renderApp('/especie/dorada');
  expect(await screen.findByRole('heading', { name: 'Normativa' })).toBeInTheDocument();
  expect(screen.getByText('Talla, Golfo de Cádiz').nextSibling).toHaveTextContent('19 cm');
  expect(screen.getByText('Talla, Mediterráneo').nextSibling).toHaveTextContent('20 cm');
  expect(screen.getByRole('link', { name: 'Tallas mínimas 2026, Junta de Andalucía' })).toHaveAttribute('href', expect.stringContaining('juntadeandalucia.es'));
});

test('el pulpo no se puede pescar, pero sí apuntarlo si cae sin querer', async () => {
  renderApp('/especie/pulpo');
  expect(await screen.findByText('No se puede pescar')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'La he pescado' })).toBeNull();
  expect(await screen.findByRole('link', { name: 'Me ha caído sin querer' })).toHaveAttribute('href', '/registrar?especie=pulpo');
  expect(screen.queryByRole('heading', { name: 'Cómo pescarlo' })).toBeNull();
});

test('de una invasora se dice que no se suelte', async () => {
  renderApp('/especie/siluro');
  expect(await screen.findByText('No lo sueltes')).toBeInTheDocument();
  expect(screen.queryByText('Suéltala')).toBeNull();
  expect(screen.queryByText('Mejor época')).toBeNull();
});
